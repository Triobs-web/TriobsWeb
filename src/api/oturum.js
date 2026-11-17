// Yaka kartı API'sinin oturumu (spec §10): giriş, şifre değiştirme, jeton yenileme, çıkış ve
// sunucuya giden her isteğin yetki başlığı. Sunucuyla konuşan katmanlar (client.js, http.js)
// fetch yerine yetkiliFetch kullanır; ekranlar bu dosyayı yalnız giriş/çıkış için çağırır.
//
// - VITE_API_KOK tanımsızsa (eski pano.py / mock yolu) hiçbir şey değişmez: başlık yok,
//   yenileme yok, istek bugünkü argümanlarla gider.
// - Erişim jetonu (15 dk) yalnız bellekte. Yenileme jetonu (30 gün) localStorage['yk.oturum']'da
//   ve HER kullanımda döner (eskisi iptal). Aynı depoyu paylaşan sekmeler (Pano + Sunum) birbirinin
//   döndürdüğü jetonu görsün diye yenileme jetonu önbellekten değil, her seferinde depodan okunur.
// - Yenileme 429 alırsa (çok deneme) oturum bitmiş sayılmaz: Retry-After dolana kadar istekler
//   geçici hata atar (ağ hatası gibi), kullanıcı giriş ekranına düşmez.

const OTURUM_ANAHTARI = 'yk.oturum'
const ETKINLIK_ANAHTARI = 'yk.etkinlik'
const ERKEN_YENILE_MS = 30000 // erişim jetonunun bitmesine bundan az kaldıysa istekten önce yenile
const AUTH_ZAMAN_ASIMI_MS = 10000 // giriş/yenileme/çıkış isteği asılı kalmasın (yenileme sekmeler arası kilidi tutar)

export class OturumHatasi extends Error {
  constructor(mesaj = 'oturum gerekli') { super(mesaj); this.name = 'OturumHatasi' }
}
export class YetkiHatasi extends Error {
  constructor(mesaj = 'bu işlem için yetkiniz yok') { super(mesaj); this.name = 'YetkiHatasi' }
}

let kokOrtusu // yalnız testler: undefined = ortamdan oku
let erisim = null
let erisimBitis = 0 // unix saniye (sunucunun verdiği gibi)
let bellekOturum = null // depo kullanılamazsa (gizli sekme vb.) yedek
let durum = null // 'acik' | 'bitti' | null (hiç oturum yok)
let bekleyenYenileme = null
let yenilemeBeklemeBitis = 0 // 429 Retry-After: bu ana kadar sunucuya yenileme gitmez
let sonBekleSn = null
let zamanAsimiMs = AUTH_ZAMAN_ASIMI_MS
let nesil = 0 // oturum her bittiğinde artar: o sırada uçuştaki yenilemenin sonucu atılır
const dinleyiciler = new Set()

/**
 * VITE_API_KOK değerini API kökü yapar (istekler `${kok}/v1/...`). Tanımsız → null (eski yol).
 * Boş ('') → '' = aynı kaynak (üretim: Caddy arkası). Sondaki '/' ve '/v1' atılır, böylece
 * '/v1', 'https://api.ornek.com/v1' gibi değerler de tek /v1'e gider (/v1/v1 olmaz).
 */
export function kokNormalle(ham) {
  if (ham === undefined || ham === null) return null
  return String(ham).trim().replace(/\/+$/, '').replace(/\/v1$/, '').replace(/\/+$/, '')
}

/** API'nin kök adresi (ör. https://api.ornek.com, aynı kaynakta '') ya da null (eski pano.py/mock yolu). */
export function apiKoku() {
  return kokNormalle(kokOrtusu !== undefined ? kokOrtusu : import.meta.env?.VITE_API_KOK)
}

export const apiModuMu = () => apiKoku() !== null

// --- depo -------------------------------------------------------------------------------------

function depoOku(anahtar) {
  const ham = globalThis.localStorage.getItem(anahtar)
  return ham === null ? null : JSON.parse(ham)
}

/** Depodaki oturum ({yenileme, kullanici}); depo kullanılamıyorsa bellekteki kopya. */
function oturumOku() {
  try {
    const o = depoOku(OTURUM_ANAHTARI)
    return o?.yenileme ? o : null
  } catch {
    return bellekOturum
  }
}

function oturumYaz(o) {
  bellekOturum = o
  try { globalThis.localStorage.setItem(OTURUM_ANAHTARI, JSON.stringify(o)) } catch { /* depo yok */ }
}

function depodanSil(anahtar) {
  try { globalThis.localStorage.removeItem(anahtar) } catch { /* depo yok */ }
}

// --- durum ve dinleyiciler --------------------------------------------------------------------

function durumAyarla(yeni) {
  const eski = durum
  durum = yeni
  if (yeni === 'acik' ? eski !== 'acik' : eski === 'acik') {
    for (const cb of [...dinleyiciler]) cb(yeni)
  }
}

/** Oturum açıldı ('acik') / bitti ('bitti') bildirimleri; çağırınca aboneliği bırakan işlevi döndürür. */
export function oturumDinle(cb) {
  dinleyiciler.add(cb)
  return () => dinleyiciler.delete(cb)
}

export const kullanici = () => oturumOku()?.kullanici ?? null

export const yetkiBasligi = () => (erisim ? { Authorization: `Bearer ${erisim}` } : {})

function oturumBitti() {
  nesil++
  erisim = null
  erisimBitis = 0
  bellekOturum = null
  depodanSil(OTURUM_ANAHTARI)
  depodanSil(ETKINLIK_ANAHTARI)
  durumAyarla('bitti')
}

function jetonlariAl(cevap, kullaniciBilgisi) {
  erisim = cevap.erisim
  erisimBitis = cevap.erisimBitis
  yenilemeBeklemeBitis = 0
  oturumYaz({ yenileme: cevap.yenileme, kullanici: kullaniciBilgisi })
  durumAyarla('acik')
}

/** Başka sekme depoyu değiştirdi: çıkış yaptıysa burada da biter; başka hesapla girdiyse ona geçilir. */
function depoOlayi(olay) {
  if (olay.key !== null && olay.key !== OTURUM_ANAHTARI) return
  const o = oturumOku()
  if (!o) {
    nesil++
    erisim = null; erisimBitis = 0; bellekOturum = null
    durumAyarla('bitti')
    return
  }
  // Erişim jetonu başka hesabınsa kullanılmaz (sonraki istek yeni jetonla yenilenir).
  if (bellekOturum?.kullanici?.id !== o.kullanici?.id) { erisim = null; erisimBitis = 0 }
  bellekOturum = o
  durumAyarla('acik')
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', depoOlayi)

// --- sunucu çağrıları -------------------------------------------------------------------------

/** Auth uçlarının hata gövdesi {"hata":{"kod","mesaj"}}; panel uçlarınınki {"ok":false,"hata":"…"}. */
async function hataYap(yanit, varsayilan) {
  let govde = null
  try { govde = await yanit.json() } catch { /* gövde JSON değil */ }
  const h = govde?.hata
  const hata = new Error((typeof h === 'string' ? h : h?.mesaj) || `${varsayilan} (sunucu ${yanit.status})`)
  hata.durum = yanit.status
  hata.kod = typeof h === 'object' ? h?.kod : undefined
  const bekle = Number(yanit.headers.get('Retry-After'))
  if (bekle > 0) hata.bekleSn = bekle
  return hata
}

const jsonGonder = (govde, basliklar = {}) => ({
  method: 'POST', headers: { 'Content-Type': 'application/json', ...basliklar }, body: JSON.stringify(govde),
})
/** Auth uçları için: zaman aşımlı POST (asılı kalırsa AbortSignal.timeout ile kesilir). */
const authGonder = (govde) => ({ ...jsonGonder(govde), signal: AbortSignal.timeout(zamanAsimiMs) })

/** Giriş. Başarıda erişim jetonu bellekte, yenileme jetonu ve kullanıcı depoda; 'acik' bildirilir. */
export async function girisYap({ eposta, sifre }) {
  const yanit = await fetch(`${apiKoku()}/v1/auth/login`, authGonder({ eposta, sifre }))
  if (!yanit.ok) throw await hataYap(yanit, 'giriş yapılamadı')
  const cevap = await yanit.json()
  jetonlariAl(cevap, cevap.kullanici)
  return { sifreDegistirmeli: cevap.sifreDegistirmeli, kullanici: cevap.kullanici }
}

/** Şifre değiştirir. Sunucu kullanıcının bütün oturumlarını kapatıp yeni jetonlar döndürür. */
export async function sifreDegistir(eski, yeni) {
  const yanit = await yetkiliFetch(`${apiKoku()}/v1/auth/sifre-degistir`, jsonGonder({ eski, yeni }))
  if (!yanit.ok) throw await hataYap(yanit, 'şifre değiştirilemedi')
  jetonlariAl(await yanit.json(), kullanici())
}

/** Çıkış: sunucuda oturumu kapatmayı dener (olmasa da), sonra yerelde her şeyi siler; 'bitti' bildirilir. */
export async function cikisYap() {
  // Uçuştaki yenileme bitmeden jeton okunursa yenileme döndüğünde oturumu geri yazardı
  // (kullanıcı yeniden girmiş olurdu) ve sunucuda yeni jetonun oturumu açık kalırdı.
  await bekleyenYenileme?.catch(() => {})
  const jeton = oturumOku()?.yenileme
  oturumBitti()
  if (apiModuMu() && jeton) await sunucudaKapat(jeton)
}

async function sunucudaKapat(jeton) {
  try { await fetch(`${apiKoku()}/v1/auth/logout`, authGonder({ yenileme: jeton })) } catch { /* yerelde yine çıkıldı */ }
}

/** Tek yenileme isteği: { ok } | { durum: 401 } | { gecici: true } */
async function yenilemeIstegi(jeton) {
  const baslangicNesli = nesil
  let yanit, cevap
  try {
    // Zaman aşımı (asılı bağlantı) da ağ hatası gibi geçicidir: oturum bitmez.
    yanit = await fetch(`${apiKoku()}/v1/auth/refresh`, authGonder({ yenileme: jeton }))
    if (yanit.ok) cevap = await yanit.json()
  } catch {
    return { gecici: true }
  }
  if (yanit.ok) {
    // Bu arada çıkış yapıldı (bu ya da başka sekmede): sonuç yazılmaz, yeni jetonun oturumu kapatılır.
    if (nesil !== baslangicNesli || !oturumOku()) {
      sunucudaKapat(cevap.yenileme)
      return { durum: 401 }
    }
    // Kullanıcı bilgisi depodakinden (başka sekme yazmış olabilir), yoksa bellekten.
    jetonlariAl(cevap, oturumOku()?.kullanici ?? bellekOturum?.kullanici ?? null)
    return { ok: true }
  }
  if (yanit.status === 401) return { durum: 401 }
  if (yanit.status === 429) {
    const sn = Number(yanit.headers.get('Retry-After')) || 5
    yenilemeBeklemeBitis = Date.now() + sn * 1000
    sonBekleSn = sn
  }
  return { gecici: true }
}

async function yenileIcerik() {
  if (Date.now() < yenilemeBeklemeBitis) return false
  sonBekleSn = null
  const jeton = oturumOku()?.yenileme
  if (!jeton) { oturumBitti(); return false }
  let sonuc = await yenilemeIstegi(jeton)
  if (sonuc.durum === 401) {
    // Başka sekme jetonu bu arada döndürüp depoya yazmış olabilir: onunla bir kez daha.
    const guncel = oturumOku()?.yenileme
    if (guncel && guncel !== jeton) sonuc = await yenilemeIstegi(guncel)
  }
  if (sonuc.ok) return true
  if (sonuc.durum === 401) oturumBitti()
  return false
}

/** Erişim jetonunu yeniler. Aynı anda tek yenileme (sekme içinde ortak söz, sekmeler arası Web Locks). */
export function yenile() {
  if (!apiModuMu()) return Promise.resolve(false)
  if (!bekleyenYenileme) {
    const kilitler = globalThis.navigator?.locks
    const is = kilitler?.request ? kilitler.request('yk-yenile', yenileIcerik) : yenileIcerik()
    bekleyenYenileme = is.finally(() => { bekleyenYenileme = null })
  }
  return bekleyenYenileme
}

function geciciHata() {
  const hata = new Error('oturum şu an yenilenemiyor; biraz sonra yeniden denenecek')
  hata.gecici = true
  if (sonBekleSn) hata.bekleSn = sonBekleSn
  return hata
}

function baslikli(secenek = {}) {
  const basliklar = secenek.headers instanceof Headers ? Object.fromEntries(secenek.headers) : secenek.headers
  return { ...secenek, headers: { ...basliklar, ...yetkiBasligi() } }
}

/**
 * fetch + yetki başlığı. Başlık her çağrıda güncel jetondan; erişim jetonu bitmek üzereyse önce yenilenir;
 * 401'de bir kez yenileyip yeniden dener, yine 401 ise oturum biter ve 401 cevabı döner.
 * Oturum yokken (ya da API modu kapalıyken) istek bugünkü argümanlarıyla, olduğu gibi gider.
 * Yenileme geçici olarak yapılamıyorsa (429, ağ) ağ hatası gibi istisna atar (`gecici: true`).
 */
export async function yetkiliFetch(url, secenek, fetchFn = fetch) {
  const duz = () => (secenek === undefined ? fetchFn(url) : fetchFn(url, secenek))
  if (!apiModuMu() || !oturumOku()) return duz()

  if (!erisim || erisimBitis * 1000 - Date.now() < ERKEN_YENILE_MS) {
    if (!(await yenile()) && !erisim) {
      if (!oturumOku()) return duz()
      throw geciciHata()
    }
  }
  const kullanilan = erisim
  const yanit = await fetchFn(url, baslikli(secenek))
  if (yanit.status !== 401) return yanit

  // Bu arada başka bir istek jetonu yenilediyse yeniden yenilemeye gerek yok.
  if (erisim === kullanilan && !(await yenile())) {
    if (!oturumOku()) return yanit
    throw geciciHata()
  }
  const ikinci = await fetchFn(url, baslikli(secenek))
  if (ikinci.status === 401) oturumBitti()
  return ikinci
}

function sifirla() {
  kokOrtusu = undefined
  erisim = null
  erisimBitis = 0
  bekleyenYenileme = null
  yenilemeBeklemeBitis = 0
  sonBekleSn = null
  zamanAsimiMs = AUTH_ZAMAN_ASIMI_MS
  dinleyiciler.clear()
  bellekOturum = null
  bellekOturum = oturumOku()
  durum = bellekOturum ? 'acik' : null
}
sifirla()

/** Yalnız testler için: modül durumunu baştan kurar, API kökünü elle verir, storage olayını taklit eder. */
export const _testIcin = {
  sifirla,
  kokAyarla: (kok) => { kokOrtusu = kok },
  zamanAsimiAyarla: (ms) => { zamanAsimiMs = ms },
  depoOlayi,
}

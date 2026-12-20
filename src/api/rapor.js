// Etkinlik raporu ve kişi zaman çizelgesi hesapları (brief §4.4, §7, §9-6). Saf fonksiyonlar.
// Kaynak: kayıt defteri (/api/people — ayrılanlar dahil) + görüşme kayıtları (/api/sessions).
// Oturum: { a, b, start, end } — a/b kişi kimliği (kisiId ya da kayıtsız "kart:N"),
// start/end etkinlik saniyesi, sürmekte olanda end = null (API modunda ayrıca liveEnd: o anki etkin bitiş).
// Rapor rolden bağımsızdır (Şevval kararı, 14.12.2026: "herkes görüşmüş olabilir"): yatırımcı–girişimci
// ayrımıyla hesap yapılmaz; her kişi, görüştüğü herkesle birlikte sayılır.

import { tamAd, kisaAd } from './ad.js'

// Görüşmenin (o ana kadarki) bitişi: kapalıysa end; sürüyorsa sunucunun liveEnd'i (API modu: Pano'yla aynı süre
// formülü, alıcı filigranına kadar), o yoksa (eski pano.py/mock yolu) simdi.
export const oturumBitisSn = (o, simdi) => o.end ?? o.liveEnd ?? simdi
export const oturumSuresiSn = (o, simdi) => Math.max(0, oturumBitisSn(o, simdi) - o.start)

// Kayıtsız kart için yer tutucu kişi ("kart:14" → "Kart 14 (kayıtsız)").
export function kimlikKisisi(kimlik) {
  const no = kimlik.startsWith('kart:') ? kimlik.slice(5) : kimlik
  return { kisiId: kimlik, ad: `Kart ${no} (kayıtsız)`, rol: null, kurum: '', renk: null, atananKart: null, ayrildi: false }
}

// Görünen ad kuralı tek yerde (api/ad.js); rapor tarafındaki adlar korunur.
export const raporAdi = tamAd
export { kisaAd }

export function kisiDurumYazisi(k) {
  if (k.atananKart) return `Kart ${k.atananKart}`
  return k.ayrildi ? 'ayrıldı' : 'kart almadı'
}

// "HH:MM:SS" (/state.clock) + elapsed → etkinlik saniyesi sn'nin saati "HH:MM".
export function etkinlikSaati(sn, saat, elapsed) {
  const [h, m, s] = saat.split(':').map(Number)
  const gun = (((h * 3600 + m * 60 + (s || 0) - elapsed + sn) % 86400) + 86400) % 86400
  const iki = (n) => String(Math.floor(n)).padStart(2, '0')
  return `${iki(gun / 3600)}:${iki((gun % 3600) / 60)}`
}

// Bir kişinin görüşmeleri, başlangıca göre (zaman çizelgesi).
export function kisiOturumlari(kisiId, oturumlar, kisiler, simdi) {
  const harita = new Map(kisiler.map((k) => [k.kisiId, k]))
  return oturumlar
    .filter((o) => o.a === kisiId || o.b === kisiId)
    .map((o) => {
      const diger = o.a === kisiId ? o.b : o.a
      return { ...o, karsi: harita.get(diger) ?? kimlikKisisi(diger), sureSn: oturumSuresiSn(o, simdi), suruyor: o.end === null }
    })
    .sort((p, q) => p.start - q.start)
}

export function raporHesapla(kisiler, oturumlar, simdi, { enUzunAdet = 10 } = {}) {
  const harita = new Map(kisiler.map((k) => [k.kisiId, k]))
  const kisiBul = (id) => {
    if (!harita.has(id)) harita.set(id, kimlikKisisi(id))
    return harita.get(id)
  }

  const kisiTop = new Map()   // kisiId → { toplamSn, adet, esSn: Map(kisiId → birlikte sn) }
  const ciftTop = new Map()   // "a|b" → { a, b, toplamSn, adet }
  const kayit = (id) => {
    if (!kisiTop.has(id)) kisiTop.set(id, { toplamSn: 0, adet: 0, esSn: new Map() })
    return kisiTop.get(id)
  }
  const enUzunAday = []

  for (const o of oturumlar) {
    const sure = oturumSuresiSn(o, simdi)
    const [ka, kb] = [kisiBul(o.a), kisiBul(o.b)]
    for (const [ben, es] of [[o.a, o.b], [o.b, o.a]]) {
      const t = kayit(ben)
      t.toplamSn += sure; t.adet++
      t.esSn.set(es, (t.esSn.get(es) ?? 0) + sure)
    }
    const [x, y] = o.a < o.b ? [o.a, o.b] : [o.b, o.a]
    const anahtar = `${x}|${y}`
    const c = ciftTop.get(anahtar) ?? { a: kisiBul(x), b: kisiBul(y), toplamSn: 0, adet: 0 }
    c.toplamSn += sure; c.adet++
    ciftTop.set(anahtar, c)
    enUzunAday.push({ a: ka, b: kb, start: o.start, end: o.end, sureSn: sure, suruyor: o.end === null })
  }

  const bos = { toplamSn: 0, adet: 0, esSn: new Map() }
  const adSirasi = (p, q) => raporAdi(p).localeCompare(raporAdi(q), 'tr')
  // Katılımcı satırları yalnız kayıtlı kişiler (özetteki sayıyla aynı); kayıtsız kartın görüşmeleri çift ve
  // "en uzun" tablolarında kalır. esler: kişinin görüştüğü herkes (kayıtsız kart dahil), birlikte süreye göre.
  const kisiSatirlari = kisiler
    .map((k) => {
      const t = kisiTop.get(k.kisiId) ?? bos
      const esler = [...t.esSn.entries()]
        .map(([id, sn]) => ({ kisi: harita.get(id), toplamSn: sn }))
        .sort((p, q) => q.toplamSn - p.toplamSn || adSirasi(p.kisi, q.kisi))
      return { kisi: k, toplamSn: t.toplamSn, gorusmeSayisi: t.adet, kisiSayisi: esler.length, esler }
    })
    .sort((p, q) => q.toplamSn - p.toplamSn || adSirasi(p.kisi, q.kisi))

  // Etkinliğe katılan: kart almış ya da ayrılmış (ya da görüşmesi olan) kayıtlı kişi; görüşen: en az bir görüşmesi olan.
  const gorustu = (k) => (kisiTop.get(k.kisiId)?.adet ?? 0) > 0
  const toplamSureSn = oturumlar.reduce((t, o) => t + oturumSuresiSn(o, simdi), 0)

  return {
    ozet: {
      gorusme: oturumlar.length,
      suren: oturumlar.filter((o) => o.end === null).length,
      toplamSn: toplamSureSn,
      gelen: kisiler.filter((k) => geldi(k) || gorustu(k)).length,
      gorusen: kisiler.filter(gorustu).length,
      kisi: kisiler.length,
      ayrilan: kisiler.filter((k) => k.ayrildi && !k.atananKart).length,
      ortalamaSn: oturumlar.length ? Math.round(toplamSureSn / oturumlar.length) : 0,
    },
    kisiSatirlari,
    ciftler: [...ciftTop.values()].sort((p, q) => q.toplamSn - p.toplamSn),
    enUzun: enUzunAday.sort((p, q) => q.sureSn - p.sureSn).slice(0, enUzunAdet),
  }
}

// Zaman çizelgesi ekseni: ilk görüşmenin başı → şimdi. Konum yüzdesi [0, 100].
export function cizelgeAraligi(oturumlar, simdi) {
  const bas = oturumlar.length ? Math.min(...oturumlar.map((o) => o.start)) : 0
  return { bas, son: Math.max(simdi, bas + 60) } // en az 1 dk genişlik: tek kısa görüşme ezilmesin
}
export const cizelgeYuzde = (sn, aralik) => ((sn - aralik.bas) / (aralik.son - aralik.bas)) * 100

// Gün boyu özeti matrisi (kişi × kişi, iki yönde aynı değer): satır ve sütunlarda en az bir kayıtlı kişiyle görüşmüş
// kayıtlı kişiler, gün boyu toplam süresi en uzun olan önde; hücre "a|b" → birlikte geçen sn. Kayıtsız kart yok.
export function kisiMatrisi(r) {
  const hucre = new Map()
  let enCok = 0
  for (const c of r.ciftler) {
    if (!c.a.rol || !c.b.rol) continue
    hucre.set(`${c.a.kisiId}|${c.b.kisiId}`, c.toplamSn)
    hucre.set(`${c.b.kisiId}|${c.a.kisiId}`, c.toplamSn)
    enCok = Math.max(enCok, c.toplamSn)
  }
  const kisiler = r.kisiSatirlari.filter((s) => s.esler.some((e) => e.kisi.rol)).map((s) => s.kisi)
  return { kisiler, hucre, enCok }
}

// Etkinliğe gelmiş sayılır: kart almış (ya da kartını iade edip ayrılmış). Kart almayan gelmemiştir.
export const geldiMi = (k) => Boolean(k.atananKart) || Boolean(k.ayrildi)
const geldi = geldiMi

/** Kişiye özel rapor verilecekler: etkinliğe gelmiş kayıtlı kişiler, ad sırasıyla. */
export const raporKisileri = (kisiler) => kisiler.filter(geldi).sort((p, q) => raporAdi(p).localeCompare(raporAdi(q), 'tr'))

// İki kişinin sektör / ilgi alanı listelerinde (virgül ya da noktalı virgülle) ortak bir alan var mı
// (büyük-küçük ve Türkçe harf farkı gözetilmez). Boş liste hiçbir şeyle örtüşmez.
const katla = (s) => s.trim().toLocaleLowerCase('tr')
const alanlar = (s) => new Set((s ?? '').split(/[,;]/).map(katla).filter(Boolean))
export function ortakAlanVar(a, b) {
  const x = alanlar(a)
  return [...alanlar(b)].some((alan) => x.has(alan))
}

// Kişiye özel rapor (katılımcıya verilecek tek sayfa): yalnız o kişinin kendi görüşmeleri, rolden bağımsız.
// tanistiklari: görüştüğü kayıtlı kişiler, toplam süreye göre (kayıtsız kart gösterilmez: kim olduğu bilinmiyor);
// kacirilan: etkinliğe gelmiş, hiç yan yana gelinmemiş ve sektörü / ilgi alanı örtüşen kişiler (alan girilmemişse boş).
// Anlaşma işareti sunucunun "deal" bildirimlerinden (alerts[].kisiler; yoksa işaret yok).
export function kisiRaporu(kisiId, kisiler, oturumlar, simdi, { saat = null, elapsed = 0, alerts = [] } = {}) {
  const kisi = kisiler.find((k) => k.kisiId === kisiId) ?? kimlikKisisi(kisiId)
  const esler = new Map() // kisiId → { kisi, toplamSn, adet, ilkSn }
  for (const o of kisiOturumlari(kisiId, oturumlar, kisiler, simdi)) {
    if (!o.karsi.rol) continue // kayıtsız kart: kim olduğu bilinmiyor, katılımcıya gösterilmez
    const e = esler.get(o.karsi.kisiId) ?? { kisi: o.karsi, toplamSn: 0, adet: 0, ilkSn: o.start }
    e.toplamSn += o.sureSn; e.adet++; e.ilkSn = Math.min(e.ilkSn, o.start)
    esler.set(o.karsi.kisiId, e)
  }
  const anlasanlar = new Set(alerts
    .filter((a) => a.kind === 'deal' && a.kisiler?.includes(kisiId))
    .flatMap((a) => a.kisiler).filter((id) => id !== kisiId))
  const adSirasi = (p, q) => raporAdi(p).localeCompare(raporAdi(q), 'tr')
  const satirlar = [...esler.values()]
    .map((e) => ({ kisi: e.kisi, toplamSn: e.toplamSn, adet: e.adet, anlasma: anlasanlar.has(e.kisi.kisiId),
      ilkSaat: saat ? etkinlikSaati(e.ilkSn, saat, elapsed) : null }))
    .sort((p, q) => q.toplamSn - p.toplamSn || adSirasi(p.kisi, q.kisi))
  const kacirilan = kisiler
    .filter((k) => k.kisiId !== kisiId && geldi(k) && !esler.has(k.kisiId) && ortakAlanVar(kisi.sektor, k.sektor))
    .sort(adSirasi)
  return {
    kisi, tanistiklari: satirlar, kacirilan,
    ozet: {
      kisiSayisi: satirlar.length,
      toplamSn: satirlar.reduce((t, x) => t + x.toplamSn, 0),
      anlasma: satirlar.filter((x) => x.anlasma).length,
    },
  }
}

// --- Organizatör raporu ekleri (Şevval 07.10.2026: "en işimize yarayan" rapor) ---

// Yoğunluk grafiğinde en çok bu kadar dilim (çubuk) olur; etkinlik ne kadar uzarsa dilim o kadar büyür.
export const YOGUNLUK_EN_COK_DILIM = 24
const BUYUK_DILIMLER = [3600, 7200, 10800, 21600, 43200, 86400] // 1, 2, 3, 6, 12 sa, 1 gün

// Aralığa göre dilim boyu: ≤1 sa: 5 dk, ≤3 sa: 10 dk, ≤6 sa: 15 dk, ≤12 sa: 30 dk; daha uzunda dilim sayısı
// YOGUNLUK_EN_COK_DILIM'i geçmeyecek en küçük "yuvarlak" boy (1 sa … 1 gün, sonra günün katları).
export function yogunlukDilimSn(aralik) {
  if (aralik <= 3600) return 300
  if (aralik <= 3 * 3600) return 600
  if (aralik <= 6 * 3600) return 900
  if (aralik <= 12 * 3600) return 1800
  const uygun = BUYUK_DILIMLER.find((d) => aralik / d <= YOGUNLUK_EN_COK_DILIM)
  return uygun ?? 86400 * Math.ceil(aralik / (86400 * YOGUNLUK_EN_COK_DILIM))
}

// Gün içi yoğunluk: ilk görüşmenin başından son görüşmenin bitişine kadarki süre dilimlere bölünür, her dilimde
// süren (dilimle örtüşen) görüşme sayılır. Bitiş "şimdi" değil son görüşmedir: etkinlik sistemde açık kalsa da
// (ör. ertesi güne sarkmış) grafik boş saatlerle uzamaz; süren görüşme varsa bitiş zaten şimdidir.
// saat/elapsed verilirse dilim sınırları saatin katlarına hizalanır (14:10, 14:20 …); okuması kolay olsun.
export function gunIciYogunluk(oturumlar, simdi, { saat = null, elapsed = 0 } = {}) {
  if (!oturumlar.length) return { dilimSn: 300, dilimler: [], enYogun: null }
  const bas = Math.min(...oturumlar.map((o) => o.start))
  const sonGorusme = Math.max(...oturumlar.map((o) => Math.max(oturumBitisSn(o, simdi), o.start + 1)))
  const son = Math.max(sonGorusme, bas + 60) // en az 1 dk: tek kısa görüşme ezilmesin
  const dilimSn = yogunlukDilimSn(son - bas)
  let ilk = bas
  if (saat) {
    const [h, m, sn] = saat.split(':').map(Number)
    const fark = h * 3600 + m * 60 + (sn || 0) - elapsed // etkinlik 0. saniyesinin gün içi saniyesi
    ilk = Math.floor((bas + fark) / dilimSn) * dilimSn - fark
  }
  return aralikYogunlugu(oturumlar, simdi, { bas: ilk, son, dilimSn })
}

/**
 * [bas, son) aralığının dilimSn'lik dilimlerinde süren görüşme sayısı (etkinlik saniyesi; mobildeki
 * aralikYogunlugu ile aynı). En az bir dilim döner; sıfır süreli görüşme de en az 1 sn yer kaplar.
 */
export function aralikYogunlugu(oturumlar, simdi, { bas, son, dilimSn }) {
  const dilimler = []
  for (let b = bas; b < son || dilimler.length === 0; b += dilimSn) {
    const d = { bas: b, son: b + dilimSn, adet: 0 }
    // Tam şimdi başlamış (sıfır süreli) görüşme de en az 1 sn yer kaplar; yoksa hiçbir dilime düşmez.
    for (const o of oturumlar) if (o.start < d.son && Math.max(oturumBitisSn(o, simdi), o.start + 1) > d.bas) d.adet++
    dilimler.push(d)
  }
  const enYogun = dilimler.reduce((en, d) => (d.adet > en.adet ? d : en), dilimler[0])
  return { dilimSn, dilimler, enYogun: enYogun.adet ? { ...enYogun } : null }
}

/**
 * Yoğunluk etiketleri: bir güne sığan grafikte yalnız saat ("14:30"); günlere yayılmışta gün numarasıyla
 * ("2. gün 14:30"); dilim bir gün ya da daha uzunsa yalnız gün ("3. gün"). Gün, grafiğin ilk günü 1 sayılarak.
 * → { an(t), aralik(bas, son) } (t: etkinlik saniyesi; gunBasi: gunBasiSn).
 */
export function yogunlukYazici(yogunluk, gunBasi, saatYaz) {
  const d = yogunluk.dilimler
  if (!d.length || d.at(-1).son - d[0].bas <= 86400) return { an: saatYaz, aralik: (b, s) => `${saatYaz(b)}–${saatYaz(s)}` }
  const ilkGun = Math.floor((d[0].bas + gunBasi) / 86400)
  const gun = (t) => Math.floor((t + gunBasi) / 86400) - ilkGun + 1
  if (yogunluk.dilimSn >= 86400) {
    return { an: (t) => `${gun(t)}. gün`, aralik: (b, s) => (gun(s - 1) > gun(b) ? `${gun(b)}–${gun(s - 1)}. gün` : `${gun(b)}. gün`) }
  }
  const an = (t) => `${gun(t)}. gün ${saatYaz(t)}`
  return { an, aralik: (b, s) => `${an(b)}–${saatYaz(s)}` }
}

/** Etkinliğin 0. saniyesinin gün içindeki saniyesi ("HH:MM:SS" saat ve o andaki etkinlik saniyesinden); saat yoksa 0. */
export function gunBasiSn(saat, elapsed = 0) {
  if (!saat) return 0
  const [h, m, sn] = saat.split(':').map(Number)
  return h * 3600 + m * 60 + (sn || 0) - elapsed
}

/**
 * Yoğunluğun kapsadığı saatlerin başları (etkinlik saniyesi; saatin tam başına hizalı). Saat çipleri için:
 * bir saatten kısa yoğunlukta tek saat döner.
 */
export function yogunlukSaatleri(yogunluk, gunBasi = 0) {
  if (!yogunluk.dilimler.length) return []
  const ilk = Math.floor((yogunluk.dilimler[0].bas + gunBasi) / 3600) * 3600 - gunBasi
  const son = yogunluk.dilimler.at(-1).son
  const saatler = []
  for (let h = ilk; h < son; h += 3600) saatler.push(h)
  return saatler
}

// En güçlü eşleşmeler (takip edilecek çiftler): kayıtlı iki kişinin gün boyu birlikte kaldığı toplam süreye göre,
// ilk n; rolden bağımsız. Anlaşma işareti sunucunun "deal" bildirimlerinden.
export function gucluEslesmeler(r, alerts = [], n = 8) {
  const anlasma = new Set(alerts.filter((a) => a.kind === 'deal' && a.kisiler?.length >= 2)
    .map((a) => [...a.kisiler].sort().join('|')))
  return r.ciftler
    .filter((c) => c.a.rol && c.b.rol)
    .slice(0, n)
    .map((c) => ({ a: c.a, b: c.b, toplamSn: c.toplamSn, adet: c.adet,
      anlasma: anlasma.has([c.a.kisiId, c.b.kisiId].sort().join('|')) }))
}

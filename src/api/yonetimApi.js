// Yönetim sayfasının API istemcisi (spec §8, §10-8): etkinlikler, etkinlik kartları, görevliler;
// yalnız admin: organizasyonlar, organizatör hesapları, kart envanteri. Her çağrı yetkiliFetch ile
// (jeton, 401'de yenileme). Bu uçların hata gövdesi {"hata":{"kod","mesaj"}}: Error + .kod, .mesaj, .durum.
//
// Geçici şifre (gorevliAc / organizatorAc / sifreSifirla cevabı) yalnız çağırana döner: burada hiçbir yere
// yazılmaz, log'a gitmez; ekran onu bileşen state'inde tutar.
import { apiKoku, yetkiliFetch } from './oturum.js'

const yol = (parca) => encodeURIComponent(parca)

export class YonetimApi {
  constructor({ kok = apiKoku() } = {}) {
    this.kok = kok
  }

  async _istek(yontem, adres, govde) {
    const secenek = govde === undefined
      ? { method: yontem }
      : { method: yontem, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) }
    const yanit = await yetkiliFetch(`${this.kok}${adres}`, secenek)
    if (!yanit.ok) throw await hataYap(yanit)
    if (yanit.status === 204) return null
    return yanit.json()
  }

  // --- etkinlikler ---
  etkinlikler() { return this._istek('GET', '/v1/etkinlikler') }
  /** v: {ad, mekan?, baslangic, bitis (ISO), orgId? (yalnız admin)} */
  etkinlikAc(v) { return this._istek('POST', '/v1/etkinlikler', v) }
  etkinlikDegistir(id, v) { return this._istek('PATCH', `/v1/etkinlikler/${yol(id)}`, v) }
  etkinlikBitir(id) { return this._istek('POST', `/v1/etkinlikler/${yol(id)}/bitir`) }

  // --- etkinliğin kartları ---
  /** [{kart, sonGorulme, durum}] */
  kartlar(id) { return this._istek('GET', `/v1/etkinlikler/${yol(id)}/kartlar`) }
  /** Ya hepsi ya hiçbiri (en çok 200); cevap etkinliğin güncel kart listesi. */
  kartAyir(id, kartlar) { return this._istek('POST', `/v1/etkinlikler/${yol(id)}/kartlar`, { kartlar }) }
  kartCikar(id, no) { return this._istek('DELETE', `/v1/etkinlikler/${yol(id)}/kartlar/${yol(no)}`) }

  // --- hesaplar ---
  async _kullanicilar(orgId, rol) {
    const sorgu = orgId ? `?orgId=${encodeURIComponent(orgId)}` : ''
    return (await this._istek('GET', `/v1/kullanicilar${sorgu}`)).filter((u) => u.rol === rol)
  }
  /** Organizatör: kendi organizasyonunun görevlileri. Admin: orgId'nin görevlileri. */
  gorevliler(orgId) { return this._kullanicilar(orgId, 'gorevli') }
  /** v: {ad, eposta, orgId? (yalnız admin)} → {kullanici, geciciSifre} */
  gorevliAc(v) { return this._istek('POST', '/v1/kullanicilar', { ...v, rol: 'gorevli' }) }
  /** → {geciciSifre} */
  sifreSifirla(id) { return this._istek('POST', `/v1/kullanicilar/${yol(id)}/sifre-sifirla`) }
  askiya(id, askida) { return this._istek('PATCH', `/v1/kullanicilar/${yol(id)}`, { askida }) }
  kullaniciSil(id) { return this._istek('DELETE', `/v1/kullanicilar/${yol(id)}`) }

  // --- yalnız admin ---
  organizasyonlar() { return this._istek('GET', '/v1/organizasyonlar') }
  organizasyonAc(ad) { return this._istek('POST', '/v1/organizasyonlar', { ad }) }
  organizatorler(orgId) { return this._kullanicilar(orgId, 'organizator') }
  /** v: {ad, eposta, orgId} → {kullanici, geciciSifre} */
  organizatorAc(v) { return this._istek('POST', '/v1/kullanicilar', { ...v, rol: 'organizator' }) }
  /** [{no, wifiMac, yazilim, sonGorulme, durum, kalibrasyonDb, notlar}] */
  envanter() { return this._istek('GET', '/v1/kartlar') }
  /** v: {durum?: 'aktif'|'iptal', kalibrasyonDb?: number (−30…30), notlar?} */
  kartGuncelle(no, v) { return this._istek('PATCH', `/v1/kartlar/${yol(no)}`, v) }
}

async function hataYap(yanit) {
  let govde = null
  try { govde = await yanit.json() } catch { /* gövde JSON değil */ }
  const h = govde?.hata
  const mesaj = (typeof h === 'object' ? h?.mesaj : h) || ''
  const hata = new Error(mesaj || `sunucu ${yanit.status}`)
  hata.durum = yanit.status
  hata.kod = typeof h === 'object' && h ? h.kod : undefined
  hata.mesaj = mesaj
  return hata
}

// --- hata metinleri -----------------------------------------------------------------------------

const nokta = (m) => (m && !/[.!?]$/.test(m) ? `${m}.` : m)
const BULUNAMADI = 'Kayıt bulunamadı (silinmiş olabilir). Listeyi yenileyin.'

const METINLER = {
  // Sunucu mesajı kart numarasını söyler; ayırma ya hep ya hiç olduğundan hiçbir şey değişmedi.
  kart_baska_etkinlikte: (m, baglam) => (baglam === 'etkinlik'
    ? 'Yeni saatlerde bazı kartlar başka bir etkinlikte; saatleri değiştirin ya da kartları çıkarın.'
    : `${nokta(m || 'Kart aynı saatlerde başka bir etkinlikte')} Hiçbir değişiklik yapılmadı; kartı o etkinlikten çıkarın ya da başka kart seçin.`),
  kart_yok: (m, baglam) => (baglam === 'ayir'
    ? `${nokta(m || 'Kart envanterde yok')} Hiçbir kart ayrılmadı.`
    : nokta(m || 'Kart bulunamadı')),
  kart_gecmisi_var: (m) => nokta(m || 'Kart bu etkinlikte birine verilmiş; çıkarılamaz'),
  kart_etkinlikte_degil: (m) => nokta(m || 'Kart bu etkinlikte değil'),
  eposta_kullaniliyor: () => 'Bu e-posta başka bir hesapta kullanılıyor.',
  yetki_yok: () => 'Bu işlem için yetkiniz yok.',
  gecersiz_zaman: () => 'Bitiş, başlangıçtan sonra olmalı.',
  etkinlik_baslamadi: () => 'Etkinlik henüz başlamadı; başlamamış etkinlik bitirilemez.',
  etkinlik_yok: () => BULUNAMADI,
  kullanici_yok: () => BULUNAMADI,
  organizasyon_yok: () => BULUNAMADI,
  cok_istek: () => 'Çok fazla istek. Biraz sonra yeniden deneyin.',
  cok_fazla_istek: () => 'Çok fazla istek. Biraz sonra yeniden deneyin.',
}

/**
 * Kullanıcıya gösterilecek Türkçe metin (bilinen kodlar sabit/sunucu mesajlı; bilinmeyende sunucunun mesajı).
 * baglam: 'ayir' (etkinliğe kart ayırma), 'etkinlik' (etkinlik açma/değiştirme) ya da yok.
 */
export function hataMetni(hata, baglam) {
  const metin = hata?.kod && METINLER[hata.kod]
  if (metin) return metin(hata.mesaj, baglam)
  if (hata?.mesaj) return hata.mesaj
  if (hata?.durum) return `Sunucu isteği reddetti (${hata.durum}).`
  return 'Sunucuya bağlanılamıyor. Bağlantıyı kontrol edip yeniden deneyin.'
}

// --- zaman ------------------------------------------------------------------------------------

export const VARSAYILAN_SAAT_DILIMI = 'Europe/Istanbul'

/** Saat dilimi adı girişlerin etiketi için: "İstanbul saati" ya da IANA adı. */
export const saatDilimiEtiketi = (tz) => (tz === VARSAYILAN_SAAT_DILIMI ? 'İstanbul saati' : `${tz} saati`)

// Bir anın tz'deki duvar saati parçaları (h23: gece yarısı 00, 24 değil).
function duvarParcalari(ms, tz) {
  const parcalar = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(ms))
  const p = Object.fromEntries(parcalar.map((x) => [x.type, x.value]))
  return p
}

// tz'nin ms anındaki UTC farkı (ms): duvar saati UTC sayılırsa ile gerçek an arasındaki fark.
function dilimFarki(ms, tz) {
  const p = duvarParcalari(ms, tz)
  const duvar = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
  return duvar - Math.floor(ms / 1000) * 1000
}

/** ISO an → tz'deki duvar saati, <input type="datetime-local"> değeri ("YYYY-MM-DDTHH:mm"); yoksa ''. */
export function isoDenDuvar(iso, tz = VARSAYILAN_SAAT_DILIMI) {
  const ms = iso ? Date.parse(iso) : NaN
  if (Number.isNaN(ms)) return ''
  const p = duvarParcalari(ms, tz)
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/**
 * tz'deki duvar saati ("YYYY-MM-DDTHH:mm") → ISO (UTC); geçersizse null. Tarayıcının saat dilimi kullanılmaz.
 * Tahmin: duvar saati UTC sayılır, o andaki dilim farkı çıkarılır; yaz saati geçişine denk gelirse fark yeni
 * tahminde bir kez daha hesaplanır. Var olmayan saat (ileri geçişteki boşluk) geçişten sonraki ana kayar.
 */
export function duvardanIso(yerel, tz = VARSAYILAN_SAAT_DILIMI) {
  if (!yerel || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(yerel)) return null
  const tahmin = Date.parse(`${yerel}:00Z`)
  if (Number.isNaN(tahmin)) return null
  let an = tahmin - dilimFarki(tahmin, tz)
  an = tahmin - dilimFarki(an, tz)
  return new Date(an).toISOString()
}

/**
 * Etkinlik formu → istek gövdesi. form: {ad, mekan, baslangic, bitis (tz duvar saati)}; ilk: düzenlemede formun
 * açıldığı değerler (yoksa yeni etkinlik: tüm alanlar). Düzenlemede yalnız değişen alanlar gider; dokunulmayan
 * saat gönderilmez (dakikaya yuvarlanmış değer saniyeli kaydı ezmesin).
 */
export function etkinlikGovdesi(form, tz, ilk = null) {
  const deger = {
    ad: form.ad.trim(),
    mekan: form.mekan.trim() || null,
    baslangic: duvardanIso(form.baslangic, tz),
    bitis: duvardanIso(form.bitis, tz),
  }
  if (!ilk) return { ...deger, saatDilimi: tz }
  const govde = {}
  if (deger.ad !== ilk.ad.trim()) govde.ad = deger.ad
  if (deger.mekan !== (ilk.mekan.trim() || null)) govde.mekan = deger.mekan
  if (form.baslangic !== ilk.baslangic) govde.baslangic = deger.baslangic
  if (form.bitis !== ilk.bitis) govde.bitis = deger.bitis
  return govde
}

/** "20 Kasım 09:30 – 18:00" gibi; etkinliğin saat diliminde. */
export function zamanAraligi(e) {
  const secenek = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }
  try {
    const bicim = new Intl.DateTimeFormat('tr-TR', e.saatDilimi ? { ...secenek, timeZone: e.saatDilimi } : secenek)
    return `${bicim.format(new Date(e.baslangic))} – ${bicim.format(new Date(e.bitis))}`
  } catch {
    return ''
  }
}

/** Son görülme: "şimdi", "5 dk önce", "3 sa önce", "2 gün önce"; hiç görülmediyse "hiç görülmedi". */
export function sonGorulmeMetni(iso, simdi = Date.now()) {
  if (!iso) return 'hiç görülmedi'
  const sn = Math.max(0, Math.round((simdi - Date.parse(iso)) / 1000))
  if (sn < 60) return 'şimdi'
  if (sn < 3600) return `${Math.floor(sn / 60)} dk önce`
  if (sn < 86400) return `${Math.floor(sn / 3600)} sa önce`
  return `${Math.floor(sn / 86400)} gün önce`
}

/** Kalibrasyon girişi: "+2,5" / "-3" / "0" → sayı (−30…30 dB, sunucunun sınırı); boş, bozuk ya da aralık dışı → null. */
export function kalibrasyonCoz(metin) {
  const t = String(metin ?? '').trim().replace(',', '.').replace('−', '-')
  if (!/^[+-]?\d+(\.\d+)?$/.test(t)) return null
  const n = Number(t)
  return n >= -30 && n <= 30 ? n : null
}

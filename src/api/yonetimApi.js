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
  kart_baska_etkinlikte: (m) => `${nokta(m || 'Kart aynı saatlerde başka bir etkinlikte')} Hiçbir değişiklik yapılmadı; kartı o etkinlikten çıkarın ya da başka kart seçin.`,
  kart_yok: (m) => `${nokta(m || 'Kart envanterde yok')} Hiçbir kart ayrılmadı.`,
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

/** Kullanıcıya gösterilecek Türkçe metin (bilinen kodlar sabit/sunucu mesajlı; bilinmeyende sunucunun mesajı). */
export function hataMetni(hata) {
  const metin = hata?.kod && METINLER[hata.kod]
  if (metin) return metin(hata.mesaj)
  if (hata?.mesaj) return hata.mesaj
  if (hata?.durum) return `Sunucu isteği reddetti (${hata.durum}).`
  return 'Sunucuya bağlanılamıyor. Bağlantıyı kontrol edip yeniden deneyin.'
}

// --- zaman ------------------------------------------------------------------------------------

const iki = (n) => String(n).padStart(2, '0')

/** ISO zaman → <input type="datetime-local"> değeri (tarayıcının saat diliminde); yoksa ''. */
export function yerelGirdi(iso) {
  const t = iso ? new Date(iso) : null
  if (!t || Number.isNaN(t.getTime())) return ''
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}T${iki(t.getHours())}:${iki(t.getMinutes())}`
}

/** datetime-local değeri (tarayıcının saat diliminde) → ISO (UTC, saat dilimli); geçersizse null. */
export function isoYap(yerel) {
  if (!yerel) return null
  const t = new Date(yerel)
  return Number.isNaN(t.getTime()) ? null : t.toISOString()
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

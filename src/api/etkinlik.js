// Etkinliğin ekranda yazılışı (tek yer): seçici, Pano'daki etkinlik kartı, sayfa başlıklarındaki etkinlik rozeti.
// Etkinlik GET /v1/etkinlikler biçimindedir: {ad, baslangic, bitis, saatDilimi, mekan, durum}.

import { sureYazisi } from './format.js'

const SECENEK = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }

const YALNIZ_GUN = { day: 'numeric', month: 'long' }
const YALNIZ_SAAT = { hour: '2-digit', minute: '2-digit' }

/** "16 Kasım 21:49 – 15 Ocak 21:49" (etkinliğin kendi saat diliminde); aynı gün başlayıp bitiyorsa gün bir kez:
 *  "6 Aralık 14:11 – 20:11". Tarih yoksa ''. */
export function tarihAraligi(e) {
  if (!e?.baslangic || !e?.bitis) return ''
  try {
    const tz = e.saatDilimi ? { timeZone: e.saatDilimi } : {}
    const bicim = (secenek) => new Intl.DateTimeFormat('tr-TR', { ...secenek, ...tz })
    const bas = new Date(e.baslangic)
    const son = new Date(e.bitis)
    const tam = bicim(SECENEK)
    const gun = bicim(YALNIZ_GUN)
    if (gun.format(bas) === gun.format(son)) return `${tam.format(bas)} – ${bicim(YALNIZ_SAAT).format(son)}`
    return `${tam.format(bas)} – ${tam.format(son)}`
  } catch {
    return ''
  }
}

const GUN = { day: '2-digit', month: '2-digit', year: 'numeric' }

/** Raporun başlığındaki gün: "16.11.2026"; birden çok güne yayılıyorsa "16.11.2026 – 17.11.2026"
 *  (etkinliğin kendi saat diliminde). Tarih yoksa ya da bozuksa ''. */
export function etkinlikGunu(e) {
  if (!e?.baslangic) return ''
  try {
    const bicim = new Intl.DateTimeFormat('tr-TR', e.saatDilimi ? { ...GUN, timeZone: e.saatDilimi } : GUN)
    const bas = bicim.format(new Date(e.baslangic))
    const son = e.bitis ? bicim.format(new Date(e.bitis)) : bas
    return son === bas ? bas : `${bas} – ${son}`
  } catch {
    return ''
  }
}

const GUN_MS = 86400000

/** Seçicideki satırın tarih bloğu: { gun: '16', ay: 'KAS' } (başlangıç, etkinliğin saat diliminde). Yoksa null. */
export function tarihBlogu(e) {
  const t = Date.parse(e?.baslangic)
  if (!Number.isFinite(t)) return null
  try {
    const tz = e.saatDilimi ? { timeZone: e.saatDilimi } : {}
    const gun = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', ...tz }).format(t)
    const ay = new Intl.DateTimeFormat('tr-TR', { month: 'short', ...tz }).format(t).replace('.', '').toLocaleUpperCase('tr')
    return { gun, ay }
  } catch {
    return null
  }
}

// 40 dk · 3 saat · 2 gün (yuvarlanmış; en az 1 dk)
function sureKisa(ms) {
  const dk = Math.round(ms / 60000)
  if (dk < 60) return `${Math.max(1, dk)} dk`
  const sa = Math.round(ms / 3600000)
  if (sa < 24) return `${sa} saat`
  return `${Math.round(ms / GUN_MS)} gün`
}

/** Göreli zaman: yaklaşan "3 gün sonra" / "5 saat sonra" / "40 dk sonra"; geçmiş "9 gün önce"; süren "şu an".
 *  Tarih yoksa ''. */
export function goreliZaman(e, simdi = Date.now()) {
  if (e?.durum === 'suruyor') return 'şu an'
  if (e?.durum === 'gelecek') {
    const ms = Date.parse(e.baslangic) - simdi
    if (!Number.isFinite(ms)) return ''
    return ms <= 0 ? 'başlamak üzere' : `${sureKisa(ms)} sonra`
  }
  if (e?.durum === 'bitti') {
    const ms = simdi - Date.parse(e.bitis)
    return Number.isFinite(ms) ? `${sureKisa(Math.max(0, ms))} önce` : ''
  }
  return ''
}

/** Süren etkinliğin ilerlemesi: { oran (0–1), gecen, kalan }. İki günden uzunsa gün gün ("60 günün 27. günü",
 *  "33 gün kaldı"; son gün "son gün"), kısaysa süreyle ("1 sa 5 dk geçti", "4 sa 55 dk kaldı"). Tarih yoksa null. */
export function etkinlikIlerlemesi(e, simdi = Date.now()) {
  const bas = Date.parse(e?.baslangic)
  const son = Date.parse(e?.bitis)
  if (!Number.isFinite(bas) || !Number.isFinite(son) || son <= bas) return null
  const an = Math.min(Math.max(simdi, bas), son)
  const oran = (an - bas) / (son - bas)
  if (son - bas >= 2 * GUN_MS) {
    const toplam = Math.ceil((son - bas) / GUN_MS)
    const gun = Math.min(toplam, Math.floor((an - bas) / GUN_MS) + 1)
    return { oran, gecen: `${toplam} günün ${gun}. günü`, kalan: gun < toplam ? `${toplam - gun} gün kaldı` : 'son gün' }
  }
  const dk = (ms) => sureYazisi(Math.round(ms / 60000))
  return { oran, gecen: `${dk(an - bas)} geçti`, kalan: `${dk(son - an)} kaldı` }
}

/** Durum rozeti: süren "Canlı", gelecek "Yaklaşan", biten "Bitti". */
export const DURUM_ROZETI = { suruyor: 'Canlı', gelecek: 'Yaklaşan', bitti: 'Bitti' }

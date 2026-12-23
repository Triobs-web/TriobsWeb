// Kart Ver'in Excel listesi (Şevval, 23.12.2026; mobil uygulamada lib/mantik/kart_listesi.dart ile aynı): "o anda kime
// hangi kart verildi". Kartı şu an elinde olan herkes bir satır, kart numarasına göre sıralı. Sütunlar: Kart · Ad soyad ·
// Meslek · Kurum · Verildiği saat. Veriliş saati atama geçmişinden (GET /api/assignments) gelir; geçmiş okunamazsa ya
// da o atama geçmişte yoksa boş kalır. Saat etkinliğin saat diliminde yazılır (yoksa Türkiye saati). Dosya her rolde
// indirilebilir.
import { xlsxOlustur } from './xlsx.js'

export const KART_LISTESI_BASLIKLARI = ['Kart', 'Ad soyad', 'Meslek', 'Kurum', 'Verildiği saat']
export const KART_LISTESI_GENISLIKLERI = [8, 30, 24, 28, 18]
const VARSAYILAN_SAAT_DILIMI = 'Europe/Istanbul'

/** Kişi + kart → o kartın o kişiye en son verildiği an (unix sn). */
export function verilisZamanlari(atamalar) {
  const son = new Map()
  for (const o of Array.isArray(atamalar) ? atamalar : []) {
    if (o?.islem !== 'ata' || !o.kisiId || o.kart == null || !Number.isFinite(o.t)) continue
    const anahtar = `${o.kisiId}|${o.kart}`
    if (!son.has(anahtar) || son.get(anahtar) < o.t) son.set(anahtar, o.t)
  }
  return son
}

function saatBicimi(saatDilimi) {
  const secenek = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }
  try {
    return new Intl.DateTimeFormat('tr-TR', { ...secenek, timeZone: saatDilimi || VARSAYILAN_SAAT_DILIMI })
  } catch {
    return new Intl.DateTimeFormat('tr-TR', { ...secenek, timeZone: VARSAYILAN_SAAT_DILIMI })
  }
}

/** "23.12.2026 14:30" (etkinliğin saat dilimi). */
export function verilisSaati(tSn, saatDilimi) {
  return saatBicimi(saatDilimi).format(new Date(tSn * 1000)).replace(',', '')
}

const kartSayisi = (k) => {
  const n = Number(k)
  return Number.isFinite(n) ? n : null
}

/** Excel satırları: kartı şu an elinde olan kişiler, kart numarasına göre. */
export function kartListesiSatirlari(kisiler, atamalar, saatDilimi) {
  const zamanlar = verilisZamanlari(atamalar)
  return (Array.isArray(kisiler) ? kisiler : [])
    .filter((k) => k?.atananKart != null && k.atananKart !== '')
    .map((k) => ({ k, no: kartSayisi(k.atananKart) }))
    .sort((a, b) => (a.no ?? Infinity) - (b.no ?? Infinity) || String(a.k.atananKart).localeCompare(String(b.k.atananKart)))
    .map(({ k, no }) => {
      const t = zamanlar.get(`${k.kisiId}|${k.atananKart}`)
      return [no ?? String(k.atananKart), k.ad ?? '', k.meslek ?? '', k.kurum ?? '', t == null ? '' : verilisSaati(t, saatDilimi)]
    })
}

const TR_ASCII = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' }

/** Dosya adına uygun kısa ad: "SaaS Bridge İstanbul" → "SaaS-Bridge-Istanbul". */
export function dosyaAdiParcasi(metin) {
  return String(metin ?? '').replace(/[çğıöşüÇĞİÖŞÜ]/g, (h) => TR_ASCII[h])
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')
}

/** "SaaS-Bridge-kartlar-2026-12-23-14-30.xlsx" (saat etkinliğin saat diliminde). */
export function kartListesiDosyaAdi(etkinlikAdi, simdi, saatDilimi) {
  const parcalar = Object.fromEntries(saatBicimi(saatDilimi).formatToParts(simdi).map((p) => [p.type, p.value]))
  const zaman = `${parcalar.year}-${parcalar.month}-${parcalar.day}-${parcalar.hour}-${parcalar.minute}`
  return `${dosyaAdiParcasi(etkinlikAdi) || 'etkinlik'}-kartlar-${zaman}.xlsx`
}

/** Kart listesinin .xlsx dosyası: { dosyaAdi, bayt, satirSayisi }. */
export function kartListesiXlsx({ kisiler, atamalar, etkinlikAdi, saatDilimi, simdi = new Date() }) {
  const satirlar = kartListesiSatirlari(kisiler, atamalar, saatDilimi)
  return {
    dosyaAdi: kartListesiDosyaAdi(etkinlikAdi, simdi, saatDilimi),
    satirSayisi: satirlar.length,
    bayt: xlsxOlustur({
      sayfaAdi: 'Kartlar', basliklar: KART_LISTESI_BASLIKLARI, satirlar, genislikler: KART_LISTESI_GENISLIKLERI, zaman: simdi,
    }),
  }
}

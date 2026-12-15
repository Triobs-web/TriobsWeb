// Takip listesi (Pano, tasarım tuvali): organizatörün adını yazıp eklediği kişiler; her biri için şu an kiminle
// olduğu ve ne kadar süredir birlikte oldukları. Saf işlevler; ekran yalnız seçimi (takip edilen kart no'ları) tutar.
// Kişiler canlı verinin kart no'suyla (people[].id) tutulur. "Kiminle": sunucunun şu an birlikte saydığı çiftler
// (live); süre: kişinin şu anki görüşmesinin süresi (people[].live, DAKİKA).
import { rozetHarfleri } from './ad.js'
import { atanmamisKartMi } from './durum.js'

// Türkçe harfleri sadeleştirip küçült: "Şükrü" ve "sukru" aynı aramada bulunsun.
const SADE = { ş: 's', ğ: 'g', ı: 'i', ö: 'o', ü: 'u', ç: 'c', â: 'a', î: 'i', û: 'u' }
export const sadelestir = (s) => String(s ?? '').toLocaleLowerCase('tr').replace(/[şğıöüçâîû]/g, (c) => SADE[c])

export const ONERI_EN_COK = 6

const uyar = (k, sorgu) => sadelestir(k.name).includes(sorgu) || sadelestir(k.org).includes(sorgu)

/**
 * Yazılan metne uyan kişiler (ad ya da kurum). oneriler: henüz takipte olmayanlar (en çok 6);
 * zatenTakipte: uyanların hepsi zaten listedeyse true (boş öneri yerine "zaten listenizde" yazılsın).
 */
export function takipOnerileri(people, takip, metin) {
  const sorgu = sadelestir(metin.trim())
  if (!sorgu) return { oneriler: [], zatenTakipte: false }
  const takipte = new Set(takip)
  const uyanlar = people.filter((k) => uyar(k, sorgu))
  const oneriler = uyanlar.filter((k) => !takipte.has(k.id)).slice(0, ONERI_EN_COK)
  return { oneriler, zatenTakipte: oneriler.length === 0 && uyanlar.length > 0 }
}

/** Yeni eklenen en üstte; aynı kişi iki kez eklenmez. */
export const takibeEkle = (takip, id) => [id, ...takip.filter((x) => x !== id)]
export const takiptenCikar = (takip, id) => takip.filter((x) => x !== id)

/**
 * Tablo satırları, takip sırasıyla: { kisi, durum: 'grup' | 'bosta' | 'yok', kiminle: [kisi], saniye }.
 * Kartı artık canlı veride olmayan kişi (kart iade edildi) atlanır. Boştaki ve görünmeyenin süresi null.
 */
export function takipSatirlari(people, live = [], takip = []) {
  const kisi = new Map(people.map((k) => [k.id, k]))
  const es = new Map()
  for (const { a, b } of live) {
    if (a === b || !kisi.has(a) || !kisi.has(b)) continue
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!es.has(x)) es.set(x, new Set())
      es.get(x).add(y)
    }
  }
  return takip.filter((id) => kisi.has(id)).map((id) => {
    const k = kisi.get(id)
    const kiminle = [...(es.get(id) ?? [])].sort((x, y) => Number(x) - Number(y)).map((x) => kisi.get(x))
    const durum = kiminle.length ? 'grup' : k.status === 'away' ? 'yok' : 'bosta'
    return { kisi: k, durum, kiminle, saniye: kiminle.length ? Math.round((k.live ?? 0) * 60) : null }
  })
}

export const ORNEK_TAKIP_ADET = 8

/**
 * Deneme sunucusunda boş listeyi dolduracak örnek kişiler (kart no'ları). Önce şu an grupta olanlar — her gruptan
 * bir kişi, en uzun süren görüşme önde — sonra en çok iki boşta kişi; yer kalırsa geri kalanlardan.
 * Böylece tablo ilk açılışta grupta / boşta durumlarını ve farklı süre renklerini birlikte gösterir.
 * Atanmamış kartlar ("Kart N") ve görünmeyenler seçilmez.
 */
export function ornekTakip(people, live = [], adet = ORNEK_TAKIP_ADET) {
  const adaylar = people.filter((k) => k.name && !atanmamisKartMi(k) && k.status !== 'away').map((k) => k.id)
  const satirlar = takipSatirlari(people, live, adaylar)
  const secilen = []
  const yakin = new Set() // seçilenlerin grup arkadaşları: aynı gruptan ikinci kişi alınmaz
  const gruptakiler = satirlar.filter((s) => s.durum === 'grup').sort((x, y) => y.saniye - x.saniye)
  for (const s of gruptakiler) {
    if (secilen.length >= adet - 2) break
    if (yakin.has(s.kisi.id)) continue
    secilen.push(s.kisi.id)
    yakin.add(s.kisi.id)
    s.kiminle.forEach((k) => yakin.add(k.id))
  }
  for (const s of satirlar.filter((x) => x.durum === 'bosta').slice(0, 2)) {
    if (secilen.length < adet) secilen.push(s.kisi.id)
  }
  for (const s of satirlar) {
    if (secilen.length >= adet) break
    if (!secilen.includes(s.kisi.id)) secilen.push(s.kisi.id)
  }
  return secilen
}

/** Özet satırı: kaç kişi takipte, kaçı grupta, kaçı boşta (görünmeyenler boşta sayılmaz). */
export function takipOzeti(satirlar) {
  const grupta = satirlar.filter((s) => s.durum === 'grup').length
  const bosta = satirlar.filter((s) => s.durum === 'bosta').length
  return { toplam: satirlar.length, grupta, bosta }
}

export const DURUM_ADI = { grup: 'Grupta', bosta: 'Boşta', yok: 'Görünmüyor' }

/** "41 sn" / "12 dk" / "1 sa 4 dk"; süre yoksa "—". */
export function takipSuresi(saniye) {
  if (saniye == null) return '—'
  if (saniye < 60) return `${saniye} sn`
  const dk = Math.floor(saniye / 60)
  if (dk < 60) return `${dk} dk`
  return dk % 60 ? `${Math.floor(dk / 60)} sa ${dk % 60} dk` : `${Math.floor(dk / 60)} sa`
}

/** Süre hapının basamağı (renk): yok 0 · <5 dk 1 · 5–10 dk 2 · 10–20 dk 3 · 20 dk+ 4 (salon figürleriyle aynı eşikler). */
export function sureBasamagi(saniye) {
  if (saniye == null) return 0
  return saniye < 300 ? 1 : saniye < 600 ? 2 : saniye < 1200 ? 3 : 4
}

/** Satırda kişinin adı, ikinci satırı (kurum ya da "Şirket bilgisi yok") ve baş harfleri (addan; kurumdan değil). */
export const satirAdi = (k) => k.name
export const satirKurumu = (k) => (k.org ? k.org : 'Şirket bilgisi yok')
export const satirHarfleri = (k) => rozetHarfleri({ ad: k.name })

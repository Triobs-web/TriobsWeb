// Takip listesi (Pano, tasarım tuvali): organizatörün isim ya da şirketle arayıp / seçip eklediği kişiler; her biri
// için şu an kiminle olduğu ve ne kadar süredir birlikte oldukları. Saf işlevler; ekran yalnız seçimi (takip edilen
// kart no'ları) tutar. Kişiler canlı verinin kart no'suyla (people[].id) tutulur. "Kiminle": sunucunun şu an birlikte
// saydığı çiftler (live); süre: kişinin şu anki görüşmesinin süresi (people[].live, DAKİKA).
// Figür sahnesi (Şevval, 16.12.2026): takip edilen biriyle bir araya gelince grubu figürlerle çizilir — takip edilen
// ortada ve kırmızı, diğerleri gri. Pano'da yalnız takip edilenlerin grupları, Büyük görünümde (tam ekran) bütün
// salon. Süre renkle söylenmez; 5 dk'yı geçen görüşmede yalnız yazılı uyarı çıkar.
import { rozetHarfleri } from './ad.js'
import { atanmamisKartMi } from './durum.js'

// Türkçe harfleri sadeleştirip küçült: "Şükrü" ve "sukru" aynı aramada bulunsun.
const SADE = { ş: 's', ğ: 'g', ı: 'i', ö: 'o', ü: 'u', ç: 'c', â: 'a', î: 'i', û: 'u' }
export const sadelestir = (s) => String(s ?? '').toLocaleLowerCase('tr').replace(/[şğıöüçâîû]/g, (c) => SADE[c])

/** Takip listesinin tarayıcıdaki anahtarı (etkinlik başına). Pano ve Büyük görünüm aynı listeyi okur. */
export const takipAnahtari = (etkinlikId) => `pano.takip.${etkinlikId ?? 'yerel'}`

const uyar = (k, sorgu) => sadelestir(k.name).includes(sorgu) || sadelestir(k.org).includes(sorgu)
const kurumu = (k) => (k.org ?? '').trim()
// Listede ad sırası (Türkçe); kişiye verilmemiş kartlar ("Kart N") sonda, kart no sırasıyla.
function adSirasi(a, b) {
  const [ka, kb] = [atanmamisKartMi(a), atanmamisKartMi(b)]
  if (ka !== kb) return Number(ka) - Number(kb)
  return ka ? Number(a.id) - Number(b.id) : String(a.name ?? '').localeCompare(String(b.name ?? ''), 'tr')
}

/**
 * Kişi ekleme listesi (yalnız isim ve şirket; Şevval 16.12.2026): yazılan metne (ad ya da şirket adında geçer) ve
 * seçilen şirkete uyan kişiler. İkisi de boşsa herkes listelenir: yazmadan, listeden seçilebilsin.
 * oneriler: henüz takipte olmayanlar, ad sırasıyla (liste kaydırılır; kırpılmaz).
 * zatenTakipte: uyan var ama hepsi zaten listede (boş liste yerine "zaten listenizde" yazılsın).
 */
export function takipOnerileri(people, takip, metin = '', kurum = '') {
  const sorgu = sadelestir(metin.trim())
  const takipte = new Set(takip)
  const uyanlar = people.filter((k) => (!kurum || kurumu(k) === kurum) && (!sorgu || uyar(k, sorgu)))
  const oneriler = uyanlar.filter((k) => !takipte.has(k.id)).sort(adSirasi)
  return { oneriler, zatenTakipte: oneriler.length === 0 && uyanlar.length > 0 }
}

/** Öneri listesi boşken yazılan cümle (neden boş: zaten listede / bulunamadı / kimse yok). */
export function oneriYokYazisi({ metin = '', kurum = '', zatenTakipte = false } = {}) {
  const yazili = metin.trim()
  if (zatenTakipte) {
    if (yazili) return `“${yazili}” zaten takip listenizde.`
    return kurum ? `${kurum} şirketinden herkes takip listenizde.` : 'Herkes takip listenizde.'
  }
  if (yazili) {
    return kurum ? `“${yazili}”, ${kurum} şirketinde bulunamadı.` : `“${yazili}” adında bir katılımcı bulunamadı. Yazımı kontrol edin.`
  }
  return kurum ? `${kurum} şirketinden katılımcı yok.` : 'Henüz katılımcı yok.'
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
 * Böylece ilk açılışta hem sahnede gruplar hem tabloda grupta / boşta durumları birlikte görünür.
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

/** Uzun görüşme uyarısı: süre renkle söylenmez, eşiği (DAKİKA) geçen görüşmede yalnız bu yazı çıkar. */
export const UZUN_GORUSME_DK = 5
export const UZUN_GORUSME_YAZISI = `${UZUN_GORUSME_DK} dk üzeri görüşme`
export const uzunGorusmeMi = (dakika) => (dakika ?? 0) >= UZUN_GORUSME_DK

// Gruba `takipte` (o gruptaki takip edilenlerin id kümesi) eklenir. `dakika`: grupta takip edilen varsa onların
// süresi (tablodaki "Süre" ile aynı sayı), yoksa grubun kendi süresi.
function isaretle(g, izlenen) {
  const bizimkiler = g.uyeler.filter((u) => izlenen.has(u.id))
  return {
    ...g,
    takipte: new Set(bizimkiler.map((u) => u.id)),
    dakika: bizimkiler.length ? Math.max(...bizimkiler.map((u) => u.live ?? 0)) : g.dakika,
  }
}

/**
 * Pano'daki sahnenin grupları (api/gruplar.js canliGruplar çıktısından): içinde en az bir takip edilen olanlar.
 * Yalnız kalan takip kişisi (boşta ya da görünmüyor) hiçbir grupta olmadığı için sahnede yer almaz; o yalnız
 * tabloda görünür.
 */
export function takipGruplari(gruplar, takip = []) {
  const izlenen = new Set(takip)
  return gruplar.map((g) => isaretle(g, izlenen)).filter((g) => g.takipte.size > 0)
}

/** Büyük görünümün (tam ekran, bütün salon) grupları: hepsi; takip edilenler yine işaretli (`takipte` boş olabilir). */
export function salonGruplari(gruplar, takip = []) {
  const izlenen = new Set(takip)
  return gruplar.map((g) => isaretle(g, izlenen))
}

/**
 * Grubun sahnedeki sırası (soldan sağa): takip edilenler ortada, yanındakiler iki yanda.
 * En çok `enCok` kişi çizilir; yer yetmezse önce yanındakiler kırpılır (takip edilen dışarıda kalmasın).
 */
export function sahneSirasi(uyeler, takipte, enCok = Infinity) {
  const sigan = [...uyeler.filter((u) => takipte.has(u.id)), ...uyeler.filter((u) => !takipte.has(u.id))].slice(0, enCok)
  const orta = sigan.filter((u) => takipte.has(u.id))
  const yan = sigan.filter((u) => !takipte.has(u.id))
  const sol = Math.ceil(yan.length / 2)
  return [...yan.slice(0, sol), ...orta, ...yan.slice(sol)]
}

/**
 * Sahnede figürün yanına yazılan (ekran okuyucu ve ipucu) rol: renk tek başına bilgi olmasın.
 * Grubunda takip edilen olmayan kişi (yalnız Büyük görünümde) için boş: kimsenin "yanında" değil.
 */
export const sahneRolu = (takipte, gruptaTakipVar = true) => (takipte ? 'takip ettiğiniz' : gruptaTakipVar ? 'yanında' : '')

/** Satırda kişinin adı, ikinci satırı (kurum ya da "Şirket bilgisi yok") ve baş harfleri (addan; kurumdan değil). */
export const satirAdi = (k) => k.name
export const satirKurumu = (k) => (k.org ? k.org : 'Şirket bilgisi yok')
export const satirHarfleri = (k) => rozetHarfleri({ ad: k.name })

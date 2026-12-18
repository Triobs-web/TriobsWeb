// Karşılama masası saf yardımcıları. Ekran bileşenleri bunları çağırır.
import { kartNoCoz } from './kartNo.js'
import { sadelestir } from './takip.js'

const tr = (s) => (s ?? '').toLocaleLowerCase('tr')

// Kayıtlı katılımcılarda ad/kurum araması (Türkçe büyük-küçük harf duyarsız).
export function katilimciAra(liste, arama) {
  const q = tr(arama).trim()
  if (!q) return liste
  return liste.filter((k) => tr(`${k.ad} ${k.kurum}`).includes(q))
}

// Kişinin masadaki durumu (brief §6.3): kartı var / "kart bekliyor" / "ayrıldı".
// Kartı kayıpsa (brief §6.3 "Kayıp kart") satırda "Kartı kontrol et" görünür.
export function kisiDurumu(k, kayip = false) {
  if (k.atananKart && kayip) return { tur: 'kayip', etiket: `Kart ${k.atananKart} · Kartı kontrol et` }
  if (k.atananKart) return { tur: 'kartli', etiket: `Kart ${k.atananKart}` }
  if (k.ayrildi) return { tur: 'ayrildi', etiket: 'ayrıldı' }
  return { tur: 'bekliyor', etiket: 'kart bekliyor' }
}
export const kartBekleyenler = (liste) => liste.filter((k) => kisiDurumu(k).tur === 'bekliyor')

// Yeni kişi formu geçerli mi: ad zorunlu. Rol artık formda seçilmez (Şevval, 18.12.2026: herkes aynı "katılımcı");
// sunucu hâlâ rol isterse kisiGonderimi onu tamamlar.
export function formGecerli(form) {
  return Boolean(form?.ad?.trim())
}

// --- Meslek serbest yazılır (Şevval, 17.12.2026: "seçilebilir değil girilebilir"). Hiçbir şeyi açıp kapamaz: yatırımcı /
// girişimci kurgusu kalktı (18.12.2026), yıldız ve rapor bilgileri herkeste aynıdır.
export const MESLEK_EN_COK = 60
const meslekDuzelt = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').slice(0, MESLEK_EN_COK)
/** Kişinin görünen mesleği (düzenleme formunun başlangıcı da bu): yazılmışsa o, yoksa boş. */
export const meslekYazisi = (k) => meslekDuzelt(k?.meslek)

/** Meslek kutusunun önerileri: etkinlikte daha önce yazılmış meslekler (Türkçe sıra; yazımı farklı da olsa aynı
 *  meslek bir kez). Hazır meslek yok. */
export function meslekOnerileri(liste) {
  const gorulen = new Set()
  const meslekler = []
  for (const k of liste ?? []) {
    const meslek = meslekDuzelt(k.meslek)
    const anahtar = sadelestir(meslek)
    if (!meslek || gorulen.has(anahtar)) continue
    gorulen.add(anahtar)
    meslekler.push(meslek)
  }
  return meslekler.sort((a, b) => a.localeCompare(b, 'tr'))
}

// Kişi düzenleme (brief §6): yalnız değişen alanlar gönderilir; renk hiç gönderilmez (değişmez).
// Önem yıldızı (0–5) herkeste. Profil (rapor 2. adım): sektör / ilgi alanı, tanıtım, web, e-posta, paylaşım izni;
// eski kayıtta alan yoksa boş / hayır. Aşama kalktı. Rol formda seçilmez: kişinin rolü olduğu gibi gider, yoksa
// "guest" (sunucu rol istiyor; herkes aynı roldedir).
const ROLLER = ['investor', 'founder', 'guest']
export const PROFIL_METINLERI = ['sektor', 'tanitim', 'web', 'eposta']
export function kisiGonderimi(form) {
  return {
    ...form,
    rol: ROLLER.includes(form.rol) ? form.rol : 'guest',
    meslek: meslekDuzelt(form.meslek),
    yildiz: Math.max(0, Math.min(5, Number(form.yildiz) | 0)),
    ...Object.fromEntries(PROFIL_METINLERI.map((alan) => [alan, (form[alan] ?? '').trim()])),
    paylasim: Boolean(form.paylasim),
  }
}
export function duzenlemeFarki(kisi, form) {
  const g = kisiGonderimi(form)
  const yeni = {
    ad: form.ad.trim(), kurum: form.kurum.trim(), yildiz: g.yildiz, not: form.not,
    ...Object.fromEntries(PROFIL_METINLERI.map((alan) => [alan, g[alan]])), paylasim: g.paylasim,
  }
  // Formda meslek alanı hiç yoksa değişmemiş sayılır.
  const eski = { ...kisi, meslek: meslekYazisi(kisi) }
  if (form.meslek !== undefined) yeni.meslek = g.meslek
  return Object.fromEntries(Object.entries(yeni)
    .filter(([alan, deger]) => deger !== (eski[alan] ?? (typeof deger === 'boolean' ? false : typeof deger === 'number' ? 0 : ''))))
}

// "Açık kart" eşiği (sn): eski yolda kart ~1 sn'de bir duyulur → 8 sn. Yaka kartı API'sinde alıcı
// paketleri 10 sn'lik ritimle gelir → 20 sn (spec §10-6). Varsayılan 8 kalır; API modunda çağıran 20 verir.
export const ACIK_ESIK_SN = 8
export const API_ACIK_ESIK_SN = 20
export const acikEsikSn = (apiModu) => (apiModu ? API_ACIK_ESIK_SN : ACIK_ESIK_SN)

// "Şu an açık" kartlar: yakın zamanda duyulanlar (brief §6.2 "yeşil nokta = açık"), kart numarasına göre
// (kart numarayla verilir; "yaklaştır" yok, 07.10.2026).
export function acikKartlar(kartlar, esikSn = ACIK_ESIK_SN) {
  return kartlar
    .filter((k) => k.seenAgo != null && k.seenAgo <= esikSn)
    .sort((a, b) => Number(a.kart) - Number(b.kart))
}

// Kart iadesi adayları: şu an kartı olan kişiler, kart numarasına göre sıralı.
// Arama ad/kurumda ya da kart numarasında (görevli çoğu zaman karttaki no'yu okur).
export function iadeAdaylari(liste, arama) {
  const q = tr(arama).trim()
  return liste
    .filter((k) => k.atananKart && (!q || tr(`${k.ad} ${k.kurum}`).includes(q) || k.atananKart.startsWith(q)))
    .sort((a, b) => Number(a.atananKart) - Number(b.atananKart))
}

// Brief §6 "Yanlış atama düzeltme": son birkaç dakikadaki atama geri alınabilir.
export const GERI_AL_DK = 5
export function geriAlinabilir(atama, simdi = Date.now(), pencereDk = GERI_AL_DK) {
  return Boolean(atama) && simdi - atama.zaman < pencereDk * 60_000
}

// Kayıp kart: kişiye atanmış ve `lost` bildirimiyle aynı ölçüte göre (brief §5.2:
// 60 sn duyulmuyor) susmuş kartlar. En uzun susan üstte.
export const KAYIP_SN = 60
export function kayipKartlar(kartlar, katilimcilar) {
  const kisi = new Map(katilimcilar.map((k) => [k.kisiId, k]))
  return kartlar
    .filter((k) => k.atanan && kisi.has(k.atanan) && k.seenAgo >= KAYIP_SN)
    .map((k) => ({ kisi: kisi.get(k.atanan), kart: k.kart, seenAgo: k.seenAgo }))
    .sort((a, b) => b.seenAgo - a.seenAgo)
}

// --- Tek sayfalık masa (tasarım tuvali "Kart ver"): solda liste + süzgeç, sağda Kişi ekle / Kart ver paneli ---

// Süzgeç: Tümü · Bekliyor (kartı yok, ayrılmamış) · Verildi (kartı var).
export const MASA_SUZGECLERI = [
  { deger: 'tumu', etiket: 'Tümü' },
  { deger: 'bekliyor', etiket: 'Bekliyor' },
  { deger: 'verildi', etiket: 'Verildi' },
]
const suzgeceUyar = (k, suzgec) => (suzgec === 'bekliyor' ? !k.atananKart && !k.ayrildi
  : suzgec === 'verildi' ? Boolean(k.atananKart) : true)
export const masaSuz = (liste, suzgec) => liste.filter((k) => suzgeceUyar(k, suzgec))
export function masaSayilari(liste) {
  return Object.fromEntries(MASA_SUZGECLERI.map((s) => [s.deger, masaSuz(liste, s.deger).length]))
}

// Masada liste ada göre sıralı (görevli kişiyi adından bulur); Türkçe alfabe.
export const masaSirala = (liste) => [...liste].sort((a, b) => (a.ad ?? '').localeCompare(b.ad ?? '', 'tr'))

/** Liste boş kaldığında yazı (tasarımdaki gibi): süzgece ve aramaya göre. */
export function masaBosMetni(suzgec, arama) {
  const q = String(arama ?? '').trim()
  if (q) return suzgec === 'tumu' ? `“${q}” adında kimse yok.` : `“${q}” bu süzgeçte yok.`
  if (suzgec === 'bekliyor') return 'Kart bekleyen kimse kalmadı.'
  if (suzgec === 'verildi') return 'Henüz kimseye kart verilmedi.'
  return 'Listede kimse yok.'
}

// Hızlı "Kişi ekle" formunun boş hâli: rol herkes için "guest" (sunucu rol ister; arayüzde rol yok); profil alanları
// sonra düzenlenir.
export const BOS_KISI_FORMU = Object.freeze({
  ad: '', meslek: '', rol: 'guest', kurum: '', yildiz: 0, not: '', sektor: '', tanitim: '', web: '', eposta: '', paylasim: false,
})

// Aynı adla kayıtlı kişi (büyük-küçük harf ve fazla boşluk önemsiz): aynı kişi ikinci kez eklenmesin diye uyarılır.
const adAnahtari = (s) => tr(s).trim().replace(/\s+/g, ' ')
export function ayniAdliKisi(liste, ad) {
  const q = adAnahtari(ad)
  return q ? (liste ?? []).find((k) => adAnahtari(k.ad) === q) ?? null : null
}

/** Satırın ikinci yazısı: "Avukat · Kovan Hukuk" (iş yoksa yalnız meslek). */
export const kisiMetasi = (k) => [meslekYazisi(k), k.kurum].filter(Boolean).join(' · ') || 'Meslek ve iş girilmemiş'

/**
 * Panelde yazılan kart numarasının durumu (atamadan önce): {kart, engel, sahip, duyulmuyor}.
 * engel: atamayı durduran sorun (boş / geçersiz / başkasında ve geri alındığı onaylanmadı). sahip: kartın şu anki
 * sahibi (başka biri). duyulmuyor: kart son eşik içinde duyulmadı (uyarı; atamayı durdurmaz).
 */
export function kartDurumu(girdi, { kisiId = null, kartlar = [], katilimcilar = [], geriAlindi = false, esikSn = ACIK_ESIK_SN }) {
  const ham = String(girdi ?? '').trim()
  if (!ham) return { kart: null, engel: 'Kart numarasını yazın.', sahip: null, duyulmuyor: false }
  const kart = kartNoCoz(ham)
  if (!kart) return { kart: null, engel: 'Kart numarası 1–99 arası olmalı (100 ve üstü dinleyici cihazdır).', sahip: null, duyulmuyor: false }
  const kayit = kartlar.find((k) => k.kart === kart)
  const sahip = katilimcilar.find((k) => k.atananKart === kart && k.kisiId !== kisiId) ?? null
  const duyulmuyor = !kayit || kayit.seenAgo == null || kayit.seenAgo > esikSn
  const engel = sahip && !geriAlindi ? `Kart ${kart} şu an ${sahip.ad} adına kayıtlı.` : null
  return { kart, engel, sahip, duyulmuyor }
}

/**
 * Kart alanının altındaki tek satır (tasarımdaki durum satırı) ve atamayı durduran sorun:
 * {tur: 'bilgi'|'tamam'|'uyari'|'hata', metin, engel}. `durum` = kartDurumu(...) sonucu.
 * istegeBagli: Kişi ekle'de kart boş bırakılabilir ("kart bekliyor"). kisi: kart verilecek kişi (kendi kartı yeniden verilmez).
 */
export function kartSatiri(girdi, durum, { istegeBagli = false, kisi = null } = {}) {
  if (!String(girdi ?? '').trim()) {
    return istegeBagli
      ? { tur: 'bilgi', metin: 'Boş bırakırsanız kişi “kart bekliyor” olarak eklenir.', engel: null }
      : { tur: 'bilgi', metin: 'Kartın üstündeki numarayı yazın.', engel: durum.engel }
  }
  if (!durum.kart) return { tur: 'hata', metin: durum.engel, engel: durum.engel }
  if (kisi?.atananKart === durum.kart) {
    const engel = `Kart ${durum.kart} zaten bu kişide.`
    return { tur: 'hata', metin: engel, engel }
  }
  if (durum.sahip) {
    return durum.engel
      ? { tur: 'uyari', metin: durum.engel, engel: durum.engel }
      : { tur: 'uyari', metin: `Kart ${durum.kart} verilince ${durum.sahip.ad} adına olan atama kapanır.`, engel: null }
  }
  if (durum.duyulmuyor) {
    return { tur: 'uyari', metin: `Kart ${durum.kart} şu an duyulmuyor; açık mı bakın. Yine de verilebilir.`, engel: null }
  }
  return { tur: 'tamam', metin: `Kart ${durum.kart} açık ve boşta.`, engel: null }
}

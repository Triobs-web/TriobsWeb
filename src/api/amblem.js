// Giriş ekranındaki amblemin yürüyüşü (mobil uygulamayla aynı zaman çizelgesi; saasBridgeMobil
// lib/mantik/amblem.dart): iki figür kenarlardan yavaşça yürür, yolun yarısında durup yerinde iki kez
// zıplar, sonra yeniden yürüyüp ortada buluşur. Buluşunca birkaç saniye dans eder ve durur. Saf işlevler.

export const AMBLEM = {
  sureMs: 5200, // yürüyüş + zıplama + yürüyüş
  ilkYuruyusSonu: 0.40, // ilk yürüyüşün bittiği an (gösterinin oranı)
  ziplamaSonu: 0.64, // zıplamanın bittiği an
  durak: 0.5, // durulan yer: yolun yarısı
  ilkAdimlar: 4, // yavaş yürüyüş: saniyede ~2 adım
  sonAdimlar: 4,
  ziplamaSayisi: 2,
  dansSureMs: 4000, // buluştuktan sonraki dans
  dansVuruslari: 8, // her vuruşta zıplayıp bir yana salınırlar
}

const sinirla = (v, alt, ust) => Math.max(alt, Math.min(ust, v))

/** Dansın durgun karesi (dans başlamadan ve bitince). */
export const DURGUN = Object.freeze({ sekme: 0, egim: 0, adim: 0, elKalkik: true })

/**
 * Dansın u anındaki karesi (0…1; aralık dışında durgun): {sekme 0…1, egim −1…1, adim −1…1, elKalkik}.
 * Her vuruşta bir kez zıplar ve sırayla sağa, sola salınır; eller vuruş vuruş kalkıp iner (elKalkik:
 * yatırımcının eli havada, girişimcininki tersi). Başta ve sonda hareket yumuşakça açılıp kapanır.
 */
export function dansKaresi(u) {
  if (!(u > 0) || u >= 1) return DURGUN
  const vurus = u * AMBLEM.dansVuruslari
  const dalga = Math.sin(Math.PI * vurus)
  const siddet = sinirla(Math.min(u, 1 - u) / 0.08, 0, 1)
  return { sekme: Math.abs(dalga) * siddet, egim: dalga * siddet, adim: dalga * 0.8 * siddet, elKalkik: Math.floor(vurus) % 2 === 0 }
}

// Yürüyüşün sonuna doğru yavaşlayarak durma (başta sabit hız, sonda yumuşak duruş).
const yumusakDur = (u) => 1 - (1 - u) ** 2

// Bir yürüyüş parçasında bacak salınımı: `adimlar` tam adım; son çeyrekte genlik sıfıra iner.
const adim = (u, adimlar) => Math.sin(u * 2 * Math.PI * adimlar) * sinirla((1 - u) * 4, 0, 1)

/**
 * Gösterinin t anındaki karesi (0…1; aralık dışı sınırlanır): {kalan, adim, ziplama, vardi}.
 * kalan: ortaya kalan yolun oranı (1 = ekranın kenarının dışında, 0 = ortada); adim: bacak salınımı (−1…1);
 * ziplama: yerden yükselme (0…1); vardi: ortaya vardılar.
 */
export function amblemKaresi(t) {
  const z = sinirla(Number.isFinite(t) ? t : 1, 0, 1)
  if (z < AMBLEM.ilkYuruyusSonu) {
    // Kenardan yolun yarısına; durağa yaklaşırken yavaşlar ve adımlar küçülür.
    const u = z / AMBLEM.ilkYuruyusSonu
    return { kalan: 1 - (1 - AMBLEM.durak) * yumusakDur(u), adim: adim(u, AMBLEM.ilkAdimlar), ziplama: 0, vardi: false }
  }
  if (z < AMBLEM.ziplamaSonu) {
    // Yerinde: başta ve sonda kısa bir duruş, arada iki zıplama.
    const u = (z - AMBLEM.ilkYuruyusSonu) / (AMBLEM.ziplamaSonu - AMBLEM.ilkYuruyusSonu)
    const kenar = 0.12
    const ziplama = u <= kenar || u >= 1 - kenar
      ? 0
      : Math.abs(Math.sin(Math.PI * ((((u - kenar) / (1 - 2 * kenar)) * AMBLEM.ziplamaSayisi) % 1)))
    return { kalan: AMBLEM.durak, adim: 0, ziplama, vardi: false }
  }
  // Yarıdan ortaya; varırken yavaşlar ve adımlar küçülür.
  const u = (z - AMBLEM.ziplamaSonu) / (1 - AMBLEM.ziplamaSonu)
  return { kalan: AMBLEM.durak * (1 - u) ** 3, adim: z >= 1 ? 0 : adim(u, AMBLEM.sonAdimlar), ziplama: 0, vardi: z >= 1 }
}

/**
 * Bütün gösterinin (yürüyüş + dans) gecenMs anındaki çizim değerleri: figürlerin ortaya uzaklığı (yolun oranı),
 * yerden yükselme (px), yana eğim (radyan), bacak adımı ve duruşlar. Bittiğinde yatırımcı el kaldırmış durur.
 */
export function amblemCizimi(gecenMs) {
  const kare = amblemKaresi(gecenMs / AMBLEM.sureMs)
  const dans = dansKaresi((gecenMs - AMBLEM.sureMs) / AMBLEM.dansSureMs)
  const dansta = dans !== DURGUN
  return {
    kalan: kare.kalan,
    // Yürürken adım başına hafif sekme; zıplarken ve dansta yerden yükselme.
    sekmePx: Math.abs(kare.adim) * 2 + kare.ziplama * 14 + dans.sekme * 7,
    egimRad: dans.egim * 0.2,
    adim: kare.vardi ? dans.adim : kare.adim,
    yatirimciPoz: kare.vardi && dans.elKalkik ? 1 : 0,
    girisimciPoz: kare.vardi && dansta && !dans.elKalkik ? 1 : 2,
    bitti: gecenMs >= AMBLEM.sureMs + AMBLEM.dansSureMs,
  }
}

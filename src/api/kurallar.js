// Uyarı kuralları (Şevval isteği 2026-10-06): organizatör masada kurar ("[kim] ile [kiminle] [yan yana gelince |
// N dakikadan uzun birlikte kalınca]"), sunucu her tikte bakar, uyarınca panoda açılır pencere çıkar. Saf yardımcılar;
// kural biçimi sunucunun /api/rules sözleşmesi: { kuralId, ad, kim, kiminle, dakika, acik },
// kim / kiminle: { kisiler: [kisiId] } ya da { rol: 'herkes', enAzYildiz: 0–5 }.
// Gruplar rol değil önem yıldızıdır (Şevval, 18.12.2026: yatırımcı / girişimci kurgusu kalktı; yıldız herkeste).
// Eski kurallardaki rol (investor / founder / guest) arayüzde ayrı gösterilmez; yalnız yıldız eşiği okunur.
import { kisaAd } from './ad.js'

export const GRUPLAR = [
  { deger: 'herkes', etiket: 'Herkes', secim: { rol: 'herkes', enAzYildiz: 0 } },
  { deger: 'herkes3', etiket: '★3+ kişiler', secim: { rol: 'herkes', enAzYildiz: 3 } },
  { deger: 'herkes4', etiket: '★4+ kişiler', secim: { rol: 'herkes', enAzYildiz: 4 } },
]
export const grupSecimi = (deger) => ({ ...(GRUPLAR.find((g) => g.deger === deger) ?? GRUPLAR[0]).secim })
/** Sunucudan gelen grup seçimi → seçici değeri ('herkes4' …): yıldız eşiğine göre; eşleşmezse Herkes. */
export const grupDegeri = (secim) =>
  (GRUPLAR.find((g) => g.secim.enAzYildiz === (secim?.enAzYildiz ?? 0)) ?? GRUPLAR[0]).deger

export function secimMetni(secim, kisiler) {
  if (secim?.kisiler) {
    const harita = new Map(kisiler.map((k) => [k.kisiId, k]))
    return secim.kisiler.map((id) => (harita.has(id) ? kisaAd(harita.get(id)) : id)).join(', ')
  }
  return secim?.enAzYildiz ? `★${secim.enAzYildiz}+ kişiler` : 'herkes'
}

export function kuralCumlesi(kural, kisiler) {
  const ne = kural.dakika ? `${kural.dakika} dakikadan uzun birlikte kalınca` : 'yan yana gelince'
  return `${secimMetni(kural.kim, kisiler)} ile ${secimMetni(kural.kiminle, kisiler)} ${ne}`
}

// Sayfa açıldığında eski uyarılar yığılmasın: ilk açılışta yalnız son 2 dakikadakiler açılır pencere olur.
export const ILK_ACILISTA_SN = 120

/** Açılır pencere olacak kural uyarıları: görülmemiş, eskiden yeniye (sırayla gösterilir). `simdi` epoch sn. */
export function acilacakUyarilar(alerts, gorulen, simdi, { ilk = false } = {}) {
  return alerts
    .filter((b) => b.kind === 'kural' && !gorulen.has(b.anahtar) && (!ilk || simdi - b.t <= ILK_ACILISTA_SN))
    .sort((p, q) => p.t - q.t)
}

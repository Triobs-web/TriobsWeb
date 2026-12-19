// Kişinin görünen adı TEK yerde. Herkes aynı biçimde görünür: kendi adıyla (Şevval, 18.12.2026: yatırımcı /
// girişimci kurgusu kalktı; eskiden girişimcide kurum adı öne geçiyordu). Kurum ayrı satırda / sütunda gösterilir.
// İki veri biçimini tanır: sunucu /state kişisi {name, org} ve kayıt defteri {ad, kurum}.
// tamAd  → liste, panel, rapor, masa; kisaAd → dar yerler (ağ etiketi, rozet, zaman çizelgesi, seçiciler).
// İkisi bugün aynı sonucu verir; çağıranlar dar / geniş yeri ayırt etmeye devam eder.
const adAlani = (k) => k.ad ?? k.name ?? ''

export const tamAd = (k) => adAlani(k)
export const kisaAd = (k) => adAlani(k)

// Rozetin içindeki harfler: adın ilk iki sözcüğünün baş harfleri (Türkçe büyük harf: i → İ); kayıtsız kartta
// ("Kart 14") kart numarası.
export function rozetHarfleri(k) {
  const kaynak = kisaAd(k).trim()
  const kart = kaynak.match(/^Kart (\d+)$/)
  if (kart) return kart[1]
  return kaynak.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => [...s][0].toLocaleUpperCase('tr')).join('')
}

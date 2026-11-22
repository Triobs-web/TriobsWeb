// Kişinin görünen adı TEK yerde (brief §3: girişimcide kurum adı kişi adından önce).
// İki veri biçimini tanır: sunucu /state kişisi {name, org, role} ve kayıt defteri {ad, kurum, rol}.
// tamAd  → "Nova Robotik · Can Yılmaz" (liste, panel, rapor, masa)
// kisaAd → "Nova Robotik"              (dar yerler: ağ etiketi, rozet, zaman çizelgesi, seçiciler)
const alanlar = (k) => ({ ad: k.ad ?? k.name ?? '', kurum: k.kurum ?? k.org ?? '', rol: k.rol ?? k.role })

export function tamAd(k) {
  const { ad, kurum, rol } = alanlar(k)
  return rol === 'founder' && kurum ? `${kurum} · ${ad}` : ad
}

export function kisaAd(k) {
  const { ad, kurum, rol } = alanlar(k)
  return rol === 'founder' && kurum ? kurum : ad
}

// Rol rozetinin içindeki harfler (mobildeki katilimciRozeti gibi): girişimcide kurumun, diğerlerinde adın ilk iki
// sözcüğünün baş harfleri (Türkçe büyük harf: i → İ); kayıtsız kartta ("Kart 14") kart numarası.
export function rozetHarfleri(k) {
  const kaynak = kisaAd(k).trim()
  const kart = kaynak.match(/^Kart (\d+)$/)
  if (kart) return kart[1]
  return kaynak.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => [...s][0].toLocaleUpperCase('tr')).join('')
}

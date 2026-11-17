// Kişi listesi arama + filtre mantığı. Ekran yalnız state tutar; süzme burada.

// UI'da gösterilecek filtre düğmeleri, sırasıyla.
export const FILTRELER = [
  { deger: 'tumu', etiket: 'Tümü' },
  { deger: 'investor', etiket: 'Yatırımcı' },
  { deger: 'founder', etiket: 'Girişimci' },
  { deger: 'guest', etiket: 'Misafir' },
  { deger: 'talking', etiket: 'Birlikte' },
  { deger: 'idle', etiket: 'Boşta' },
  { deger: 'away', etiket: 'Görünmüyor' },
  { deger: 'yalniz', etiket: 'Yalnız kaldı' },
  { deger: 'gorusmemis', etiket: 'Hiç görüşmemiş' },
]

const tr = (s) => (s ?? '').toLocaleLowerCase('tr')

function filtreUyar(kisi, filtre) {
  switch (filtre) {
    case 'tumu': return true
    case 'investor':
    case 'founder':
    case 'guest': return kisi.role === filtre
    case 'talking':
    case 'idle':
    case 'away': return kisi.status === filtre
    // Yalnız kaldı (brief §4.2 "kim yalnız kaldı, özellikle önemli yatırımcılar"): şu an boşta olan
    // YATIRIMCI — kartı duyuluyor, kimseyle değil. Ne kadardır boşta olduğu sunucudan gelmiyor (bkz.
    // SUNUCUDAN_ISTENENLER); "Yıldız" sıralamasıyla önemliler üste alınır.
    case 'yalniz': return kisi.role === 'investor' && kisi.status === 'idle'
    // Hiç görüşmemiş: karşı rolle (yatırımcıyla) hiç görüşmemiş GİRİŞİMCİ (brief §7).
    case 'gorusmemis': return kisi.role === 'founder' && kisi.invPeers === 0
    default: return true
  }
}

// Şirket seçicisi için: listede geçen kurumlar, Türkçe alfabe sırasıyla, tekrarsız.
export function kurumlar(people) {
  return [...new Set(people.map((k) => (k.org ?? '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'tr'))
}

// Yıldız seçicisi: 0 = hepsi; N = en az N yıldızlı (yalnız yatırımcılarda yıldız var).
export const YILDIZ_SECENEKLERI = [
  { deger: 0, etiket: 'Hepsi' },
  ...[1, 2, 3, 4, 5].map((n) => ({ deger: n, etiket: n === 5 ? '★★★★★' : `${'★'.repeat(n)} ve üstü` })),
]

// arama: ad, kurum ya da kart no içinde · filtre: rol / durum düğmesi ·
// enAzYildiz: en az yıldız (0 = hepsi) · kurum: tam şirket adı ('' = hepsi).
export function filtreleKisiler(people, { arama = '', filtre = 'tumu', enAzYildiz = 0, kurum = '' } = {}) {
  const q = tr(arama).trim()
  return people.filter((kisi) => {
    if (!filtreUyar(kisi, filtre)) return false
    if (enAzYildiz > 0 && (kisi.tier ?? 0) < enAzYildiz) return false
    if (kurum && (kisi.org ?? '').trim() !== kurum) return false
    if (!q) return true
    return tr(`${kisi.name} ${kisi.org} ${kisi.id}`).includes(q)
  })
}

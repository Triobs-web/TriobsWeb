// Yönetim sayfasında kart numarası girişi (spec §10-8): "1-40", "1-3, 7", "50-52 45".
// Parçalar virgül ya da boşlukla ayrılır; aralık tireyle (- ya da –, çevresinde boşluk olabilir).
// Sonuç sıralı ve tekrarsız; panel kart aralığı 1–98 (global kısıt). İlk hatada durur, kart döndürmez.

const EN_AZ = 1
const EN_COK = 98

export const ARALIK_DISI = `Kart numarası ${EN_AZ}–${EN_COK} arası olmalı`

const SAYI = /^\d+$/
const ARALIK = /^(\d+)-(\d+)$/

/** @returns {{kartlar: number[], hata: string | null}} */
export function kartAraligiCoz(metin) {
  const parcalar = String(metin ?? '')
    .replace(/[–—]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .split(/[\s,;]+/)
    .filter(Boolean)
  if (parcalar.length === 0) return { kartlar: [], hata: 'Kart numarası girin' }

  const kume = new Set()
  for (const p of parcalar) {
    let bas, son
    if (SAYI.test(p)) {
      bas = son = Number(p)
    } else {
      const m = ARALIK.exec(p)
      if (!m) return { kartlar: [], hata: `Anlaşılmadı: ${p}` }
      bas = Number(m[1])
      son = Number(m[2])
      if (son < bas) return { kartlar: [], hata: `Aralık ters: ${bas}-${son}` }
    }
    if (bas < EN_AZ || son > EN_COK) return { kartlar: [], hata: ARALIK_DISI }
    for (let k = bas; k <= son; k++) kume.add(k)
  }
  return { kartlar: [...kume].sort((a, b) => a - b), hata: null }
}

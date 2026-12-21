// Büyük görünümün figür alanında yakınlaştırma (Şevval, 20.12.2026; mobil uygulamayla aynı: 0,5×–4×, büyükken
// kaydırılır, "Sığdır" ilk hâline döndürür). Saf hesaplar; olaylar components/YakinlastirmaAlani.jsx'te.
//
// Model: alan (kaydırılan kutu) içinde içerik alanın genişliğinde çizilir ve `olcek` kadar büyütülür. İçerik alandan
// darsa (olcek < 1) ortalanır. Kaydırma (scrollLeft / scrollTop) tarayıcınındır; burada yalnız büyütürken bir noktanın
// (fare, iki parmağın ortası, alanın ortası) yerinde kalması için yeni kaydırma hesaplanır.

export const YAKINLASTIRMA = Object.freeze({
  enAz: 0.5,
  enCok: 4,
  // +/− düğmelerinin basamakları
  basamaklar: Object.freeze([0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4]),
})

/** Ölçeği 0,5–4 arasına sınırlar (geçersiz değer → 1); yüzde birlik hassasiyet. */
export function olcekSinirla(olcek) {
  if (!Number.isFinite(olcek)) return 1
  const s = Math.min(YAKINLASTIRMA.enCok, Math.max(YAKINLASTIRMA.enAz, olcek))
  return Math.round(s * 1000) / 1000
}

/** +/− düğmesi: bir sonraki (yon 1) ya da önceki (yon −1) basamak. */
export function basamakla(olcek, yon) {
  const b = YAKINLASTIRMA.basamaklar
  const s = olcekSinirla(olcek)
  if (yon > 0) return b.find((x) => x > s + 0.001) ?? YAKINLASTIRMA.enCok
  return [...b].reverse().find((x) => x < s - 0.001) ?? YAKINLASTIRMA.enAz
}

/** Ctrl/⌘ + tekerlek (ve dokunmatik yüzeyde iki parmak): deltaY'ye göre yumuşak büyütme. deltaMode 1 satır, 2 sayfa. */
export function tekerOlcegi(olcek, deltaY, deltaMode = 0) {
  const piksel = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1)
  const sinirli = Math.max(-120, Math.min(120, piksel)) // tek olayda en çok ~%20
  return olcekSinirla(olcek * Math.exp(-sinirli * 0.0015))
}

// İçerik alandan darsa soldaki boşluk (ortalı).
const pay = (olcek, alanGenisligi) => Math.max(0, (alanGenisligi * (1 - olcek)) / 2)

/** Alandaki bir noktanın (alanın sol üstüne göre px) altındaki içerik noktası (içeriğin kendi biriminde). */
export function icerikNoktasi({ olcek, kaydirma, nokta, alanGenisligi }) {
  return {
    x: (kaydirma.x + nokta.x - pay(olcek, alanGenisligi)) / olcek,
    y: (kaydirma.y + nokta.y) / olcek,
  }
}

/** İçerik noktası `capa`, `olcek`te alandaki `nokta`nın altına gelsin diye gereken kaydırma (eksi olamaz). */
export function capadanKaydirma({ capa, olcek, nokta, alanGenisligi }) {
  return {
    x: Math.max(0, capa.x * olcek + pay(olcek, alanGenisligi) - nokta.x),
    y: Math.max(0, capa.y * olcek - nokta.y),
  }
}

/** Büyütürken `nokta` yerinde kalsın: yeni kaydırma. */
export function noktayaGoreKaydirma({ olcek, yeniOlcek, kaydirma, nokta, alanGenisligi }) {
  const capa = icerikNoktasi({ olcek, kaydirma, nokta, alanGenisligi })
  return capadanKaydirma({ capa, olcek: yeniOlcek, nokta, alanGenisligi })
}

export const uzaklik = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const ortaNokta = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** "1×", "1,5×", "0,75×" */
export const olcekYazisi = (olcek) => `${String(Math.round(olcek * 100) / 100).replace('.', ',')}×`

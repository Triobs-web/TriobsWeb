// Kart Ver'in kişi listesi (/api/people: her kişinin atananKart'ı) — canlı tutulur. Başka bir cihazdan (mobil uygulama,
// NFC, başka tarayıcı) kart verilince ya da kişi eklenince liste elle yenilemeden tazelenir (21.12.2026; önceden yalnız
// açılışta okunuyordu, "Bekliyor / Verildi" ve "Kart N" eski kalıyor, kart boşta sanılabiliyordu):
//  1. Kartlar (/api/cards, useKartlar 3 sn'de bir) okununca atama imzası (kart:kişi çiftleri) değiştiyse hemen,
//  2. sayfa görünürken 10 sn'de bir (kartsız eklenen kişi kartlarda görünmez),
//  3. sekme yeniden görünür olunca ya da pencere odak alınca hemen.
// İstek sürerken yenisi başlamaz. Masanın kendi işleminden sonraki okuma (yenile()) süren isteğin sonucunu beklemez:
// o bitince bir kez daha okunur ki değişiklik listeye kesin girsin. Okuma başarısız olursa son liste KORUNUR (boş liste
// "kayıt yok" sanılıp aynı kişi ikinci kez eklenmesin), `hata` true olur ve 3 sn'de bir yeniden denenir (brief §11).
import { useCallback, useEffect, useRef, useState } from 'react'
import { atamaDegisti, atamaImzasi } from './masaYardim.js'

export const KISI_YOKLAMA_MS = 10_000
export const HATA_YOKLAMA_MS = 3_000

const gorunur = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'

/**
 * {katilimcilar (null: henüz okunmadı), hata, yenile}. yenile() bir söz döndürür: liste tazelenince (ya da okuma
 * başarısız olunca) çözülür, hiç reddedilmez. yenile({ kesin: false }): istek sürüyorsa yenisi istenmez.
 */
export function useKatilimcilar(api, kartlar) {
  const [katilimcilar, setKatilimcilar] = useState(null)
  const [hata, setHata] = useState(false)
  const canli = useRef(false)
  const istek = useRef(null) // süren okuma
  const sirada = useRef(null) // süren okumadan sonra yapılacak okuma

  const yenile = useCallback(({ kesin = true } = {}) => {
    const baslat = () => {
      const p = api.kisileriGetir()
        .then((liste) => { if (canli.current) { setKatilimcilar(liste); setHata(false) } })
        .catch(() => { if (canli.current) setHata(true) })
        .finally(() => { if (istek.current === p) istek.current = null })
      istek.current = p
      return p
    }
    if (!istek.current) return baslat()
    if (!kesin) return istek.current
    sirada.current ??= istek.current.then(() => { sirada.current = null; return baslat() })
    return sirada.current
  }, [api])

  // Açılışta, 10 sn'de bir (sayfa görünürken) ve sayfaya dönülünce.
  useEffect(() => {
    canli.current = true
    yenile({ kesin: false })
    const yokla = () => { if (gorunur()) yenile({ kesin: false }) }
    const z = setInterval(yokla, KISI_YOKLAMA_MS)
    document.addEventListener('visibilitychange', yokla)
    window.addEventListener('focus', yokla)
    return () => {
      canli.current = false
      clearInterval(z)
      document.removeEventListener('visibilitychange', yokla)
      window.removeEventListener('focus', yokla)
    }
  }, [yenile])

  // Kartların atama imzası değişti: başka bir yerde kart verildi ya da geri alındı.
  const imza = atamaImzasi(kartlar)
  const oncekiImza = useRef(imza)
  useEffect(() => {
    const onceki = oncekiImza.current
    oncekiImza.current = imza
    if (atamaDegisti(onceki, imza)) yenile()
  }, [imza, yenile])

  // Okunamıyorsa daha sık denenir (bant "yeniden deneniyor" der).
  useEffect(() => {
    if (!hata) return undefined
    const z = setInterval(() => yenile({ kesin: false }), HATA_YOKLAMA_MS)
    return () => clearInterval(z)
  }, [hata, yenile])

  return { katilimcilar, hata, yenile }
}

// Eşik ayarının durumu (brief §8): sürüklenen taslak değer, kayıt durumu ve gecikmeli gönderim. Hem büyük eşik
// kartı (yay gösterge + kaydırıcı) hem Canlı sinyal kartındaki küçük − / + aynı durumu kullanır: biri değişince
// öteki ve grafikteki eşik çizgisi hemen izler.
// Sürüklerken gönderilmez; bırakınca ~250 ms sonra tek istek. Hata olursa sunucudaki değere döner.
import { useCallback, useEffect, useRef, useState } from 'react'
import { esikSinirla, gecikmeliGonderici } from '../../api/esik.js'

export function useEsikAyari(esik, onGonder) {
  const [taslak, setTaslak] = useState(null) // sürüklenen / kaydedilmeyi bekleyen değer
  const [kayit, setKayit] = useState('bos')  // bos | kaydediliyor | kaydedildi | hata

  const gonderRef = useRef(onGonder)
  gonderRef.current = onGonder
  const gondericiRef = useRef(null)
  if (gondericiRef.current === null) {
    gondericiRef.current = gecikmeliGonderici(
      (v) => gonderRef.current(v),
      ({ hata }) => {
        if (hata) { setTaslak(null); setKayit('hata') } else setKayit('kaydedildi')
      },
    )
  }
  useEffect(() => () => gondericiRef.current.iptal(), [])

  // Sunucu yeni değeri yayınlayınca taslak bırakılır: gösterilen değer artık sunucunun.
  useEffect(() => {
    if (kayit === 'kaydedildi' && taslak !== null && esik === taslak) setTaslak(null)
  }, [esik, taslak, kayit])

  useEffect(() => {
    if (kayit !== 'kaydedildi') return undefined
    const z = setTimeout(() => setKayit('bos'), 2500)
    return () => clearTimeout(z)
  }, [kayit])

  const kaydir = useCallback((v) => {
    setTaslak(esikSinirla(v))
    setKayit('bos')
  }, [])

  // Son değeri bırakır: sunucudakiyle aynıysa ya da aynısı zaten gönderiliyorsa istek atılmaz.
  const birak = useCallback((v) => {
    const deger = esikSinirla(v)
    if (deger === esik && (taslak === null || kayit === 'kaydedildi')) return
    if (deger === taslak && kayit === 'kaydediliyor') return
    setTaslak(deger)
    setKayit('kaydediliyor')
    gondericiRef.current.planla(deger)
  }, [esik, taslak, kayit])

  return { esik, gosterilen: taslak ?? esik, taslak, kayit, kaydir, birak }
}

// dBm yazısı: gerçek eksi işaretiyle (−72).
export const dbm = (v) => String(v).replace('-', '−')

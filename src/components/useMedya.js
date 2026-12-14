// CSS medya sorgusunu izler (ör. '(max-width: 900px)'): genişlik değişince yeniden çizer.
// Yerleşim CSS'te kalır; bu yalnız davranış farkı için (ör. dar ekranda alttan açılan pencere odak/klavye).
import { useEffect, useState } from 'react'

const eslesir = (sorgu) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(sorgu).matches)

export function useMedya(sorgu) {
  const [esles, setEsles] = useState(() => eslesir(sorgu))
  useEffect(() => {
    const m = window.matchMedia?.(sorgu)
    if (!m) return undefined
    const degisti = () => setEsles(m.matches)
    degisti()
    m.addEventListener('change', degisti)
    return () => m.removeEventListener('change', degisti)
  }, [sorgu])
  return esles
}

/** Alt sekme çubuğunun ve alttan açılan pencerelerin başladığı genişlik (UstMenu.css ile aynı). */
export const DAR_EKRAN = '(max-width: 900px)'

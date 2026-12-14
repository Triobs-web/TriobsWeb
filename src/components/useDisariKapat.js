// Açılır öğe (hesap menüsü, bildirimler) dışarı tıklanınca, Esc ile ya da başka ekrana geçilince kapanır.
// Esc'de odak açılır öğenin içindeyse onu açan düğmeye (aria-expanded taşıyan) döner: kapanan panelle kaybolmasın.
import { useEffect } from 'react'

export function useDisariKapat(acik, kapat, ref) {
  useEffect(() => {
    if (!acik) return undefined
    const tikla = (e) => { if (!ref.current?.contains(e.target)) kapat() }
    const tus = (e) => {
      if (e.key !== 'Escape') return
      if (ref.current?.contains(document.activeElement)) ref.current.querySelector('[aria-expanded]')?.focus()
      kapat()
    }
    document.addEventListener('pointerdown', tikla)
    document.addEventListener('keydown', tus)
    window.addEventListener('hashchange', kapat)
    return () => {
      document.removeEventListener('pointerdown', tikla)
      document.removeEventListener('keydown', tus)
      window.removeEventListener('hashchange', kapat)
    }
  }, [acik, kapat, ref])
}

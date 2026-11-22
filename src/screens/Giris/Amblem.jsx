// Uygulamanın amblemi (giriş ekranı; mobil uygulamayla aynı): iki figür — yatırımcı ile girişimci. Ekran açılınca
// biri soldan, öbürü sağdan yavaşça yürür; yolun yarısında durup yerinde iki kez zıplar, sonra yeniden yürüyüp
// ortada buluşur. Buluşunca birkaç saniye dans ederler, sonra yatırımcı el kaldırmış durur (zaman çizelgesi:
// api/amblem.js). "Hareketi azalt" açıksa figürler doğrudan ortada durur, dans etmez. Süstür (aria-hidden).
import { useEffect, useRef, useState } from 'react'
import { AMBLEM, amblemCizimi } from '../../api/amblem.js'
import Siluet from '../../components/Siluet.jsx'

const FIGUR = 44 // px
const SON_MS = AMBLEM.sureMs + AMBLEM.dansSureMs + 1

const hareketAz = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function Amblem() {
  const kutu = useRef(null)
  const [gecen, setGecen] = useState(() => (hareketAz() ? SON_MS : 0))
  const [yol, setYol] = useState(0) // figürlerin ekranın dışından ortadaki yerlerine kadar yürüdüğü yol (px)

  useEffect(() => {
    setYol((kutu.current?.clientWidth ?? 0) / 2 + FIGUR)
    if (hareketAz()) return undefined
    let kare = 0
    let baslangic = null
    const ciz = (an) => {
      baslangic ??= an
      const ms = an - baslangic
      setGecen(ms)
      if (ms < SON_MS) kare = requestAnimationFrame(ciz)
    }
    kare = requestAnimationFrame(ciz)
    return () => cancelAnimationFrame(kare)
  }, [])

  const c = amblemCizimi(gecen)
  const kalan = c.kalan * yol
  const donusum = (yon) => ({
    transform: `translate(${yon * kalan}px, ${-c.sekmePx}px) rotate(${c.egimRad}rad)`,
    // Yol ölçülmeden figürler ortada görünmesin (ilk kare).
    visibility: yol || c.bitti ? 'visible' : 'hidden',
  })
  return (
    <div className="amblem" ref={kutu} aria-hidden="true" data-test="amblem" data-bitti={c.bitti ? '' : undefined}>
      <span className="amblem-figur" style={donusum(-1)}>
        <Siluet renk="var(--vurgu-basili)" rol="investor" poz={c.yatirimciPoz} adim={c.adim} />
      </span>
      {/* Sola yürüyen figürün adımı ters evrede atılır; dansta eli yatırımcınınkiyle sırayla kalkar. */}
      <span className="amblem-figur" style={donusum(1)}>
        <Siluet renk="var(--birlikte)" rol="founder" poz={c.girisimciPoz} ayna adim={-c.adim} />
      </span>
    </div>
  )
}

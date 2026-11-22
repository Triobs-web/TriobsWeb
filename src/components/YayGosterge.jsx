// Yay gösterge (mobil uygulamadaki YayGosterge ile aynı): altı açık kalın yay. Dolu kısım (`oran`, 0–1) turuncu,
// ucunda beyaz top; kalan kısım çapraz taralı (ölçeğin boş yeri). Ortasında içerik. Renk tek başına bilgi taşımaz:
// sayı içerikte yazılır. `etiket` ekran okuyucu içindir (verilmezse süs sayılır).
import { useId } from 'react'
import './YayGosterge.css'

const ACIKLIK = 0.7 // yayın çemberin ne kadarını kapladığı (alt boşluk geri kalanı)
const BASLANGIC = 90 + (360 * (1 - ACIKLIK)) / 2 // derece; boşluk altta ortalanır

export const yayOrani = (oran) => (Number.isFinite(oran) ? Math.max(0, Math.min(1, oran)) : 0)

export default function YayGosterge({ boyut = 208, oran = 0, kalinlik = Math.round((boyut * 18) / 208), etiket, children }) {
  const taramaId = useId()
  const o = yayOrani(oran)
  const merkez = boyut / 2
  const yaricap = merkez - kalinlik / 2 - 2
  const cevre = 2 * Math.PI * yaricap
  const tam = cevre * ACIKLIK
  const dolu = tam * o
  const ucAci = ((BASLANGIC + 360 * ACIKLIK * o) * Math.PI) / 180
  const yay = { cx: merkez, cy: merkez, r: yaricap, fill: 'none', strokeWidth: kalinlik, strokeLinecap: 'round',
    transform: `rotate(${BASLANGIC} ${merkez} ${merkez})` }
  const kalan = { strokeDasharray: `${Math.max(0, tam - dolu)} ${cevre}`, strokeDashoffset: -dolu }
  return (
    <div className="yay" style={{ width: boyut, height: boyut }}
      role={etiket ? 'img' : undefined} aria-label={etiket} aria-hidden={etiket ? undefined : true}>
      <svg width={boyut} height={boyut} viewBox={`0 0 ${boyut} ${boyut}`} aria-hidden="true" focusable="false">
        <defs>
          {/* Çapraz tarama; yay döndürüldüğü için desen ters yönde çevrilir (çizgiler hep aynı eğimde). */}
          <pattern id={taramaId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform={`rotate(${-BASLANGIC - 45})`}>
            <line x1="0" y1="0" x2="0" y2="7" className="yay-tarama" />
          </pattern>
        </defs>
        {o < 1 && (
          <>
            <circle {...yay} {...kalan} className="yay-ray" />
            <circle {...yay} {...kalan} stroke={`url(#${taramaId})`} />
          </>
        )}
        {o > 0 && (
          <>
            <circle {...yay} className="yay-dolu" strokeDasharray={`${dolu} ${cevre}`} />
            <circle cx={merkez + yaricap * Math.cos(ucAci)} cy={merkez + yaricap * Math.sin(ucAci)} r={kalinlik * 0.28} className="yay-top" />
          </>
        )}
      </svg>
      <div className="yay-icerik">{children}</div>
    </div>
  )
}

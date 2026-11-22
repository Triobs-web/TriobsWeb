// Halka gösterge (mobil uygulamadaki HalkaGosterge ile aynı): soluk ray üstünde `oran` (0–1) kadar dolu yay,
// ortasında içerik. `aciklik` rayın çemberin ne kadarını kapladığıdır: 1 = tam halka (tepeden başlar),
// 0,75 = altı açık gösterge (eşik; sol alttan başlar). `etiket` ekran okuyucu içindir (verilmezse süs sayılır).
import './HalkaGosterge.css'

export const halkaOrani = (oran) => (Number.isFinite(oran) ? Math.max(0, Math.min(1, oran)) : 0)

export default function HalkaGosterge({ boyut = 92, oran = 0, kalinlik = 6, aciklik = 1, etiket, children }) {
  const merkez = boyut / 2
  const yaricap = merkez - kalinlik / 2 - 5
  const cevre = 2 * Math.PI * yaricap
  const tam = cevre * aciklik
  const dolu = tam * halkaOrani(oran)
  // Tam halka tepeden başlar; açık gösterge boşluğu altta bırakır.
  const baslangic = -90 - (aciklik < 1 ? (360 * aciklik) / 2 : 0)
  const cizgi = { cx: merkez, cy: merkez, r: yaricap, fill: 'none', strokeWidth: kalinlik, strokeLinecap: 'round',
    transform: `rotate(${baslangic} ${merkez} ${merkez})` }
  return (
    <div className="halka" style={{ width: boyut, height: boyut }}
      role={etiket ? 'img' : undefined} aria-label={etiket} aria-hidden={etiket ? undefined : true}>
      <svg width={boyut} height={boyut} viewBox={`0 0 ${boyut} ${boyut}`} aria-hidden="true" focusable="false">
        <circle cx={merkez} cy={merkez} r={yaricap} className="halka-ic-dolgu" />
        <circle {...cizgi} className="halka-ray" strokeDasharray={`${tam} ${cevre}`} />
        {dolu > 0 && <circle {...cizgi} className="halka-dolu" strokeDasharray={`${dolu} ${cevre}`} />}
      </svg>
      <div className="halka-icerik">{children}</div>
    </div>
  )
}

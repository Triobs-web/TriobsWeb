// Baş harfli rol rozeti (mobil uygulamadaki RolRozeti ile aynı). Şekil rolü söyler: ○ yatırımcı (açık dolgu,
// lacivert kenar), □ girişimci (kişi renginde dolu, yuvarlak köşeli kare), ◇ misafir (45° dönük, kenarlı).
// Renk yalnız girişimcide kişiyi takip eder. Süstür: kimliği yanındaki ad taşır.
import './RolRozeti.css'

const ROLLER = ['investor', 'founder', 'guest']

export default function RolRozeti({ rol, renk, yazi, boyut = 40 }) {
  const tur = ROLLER.includes(rol) ? rol : 'guest'
  return (
    <span className={`rol-rozeti rol-rozeti--${tur}`} aria-hidden="true"
      style={{ '--rozet': `${boyut}px`, '--rozet-renk': tur === 'founder' && renk ? renk : undefined }}>
      <span className="rol-rozeti-sekil" />
      <span className="rol-rozeti-yazi">{yazi}</span>
    </span>
  )
}

// Grafiğin altındaki "Birlikte olanlar" listesi (Şevval, 17.12.2026): yalnız şu an birlikte sayılan çiftlerin
// adları; değer, yön, ölçüm yok. Satırlar üst bileşenden (birlikteCiftler), kart numarasına göre sabit sıralı (zıplamaz).
// Kişi adına tıklamak grafiği o kişiye odaklar (perspektif). Kimlik renk + rol şekli + ad (brief §10).
import { memo } from 'react'
import KisiRozeti from '../../components/KisiRozeti.jsx'

export default memo(function CiftTablosu({ satirlar, kisiId = null, onKisiSec }) {
  if (satirlar.length === 0) {
    return <p className="kartver-iskele">{kisiId ? 'Bu kişi şu an kimseyle birlikte değil.' : 'Şu an birlikte olan yok.'}</p>
  }
  const rozet = (k) => (
    <button type="button" className="kisi-dugme" onClick={() => onKisiSec?.(k.id)}
      aria-label={`${k.name}: grafikte yalnız bu kişiyi göster`} aria-pressed={kisiId === k.id}>
      <KisiRozeti kisi={k} kartNo={false} />
    </button>
  )

  return (
    <ul className="birlikte-liste" data-test="birlikte-liste">
      {satirlar.map((r) => (
        <li key={r.anahtar} className="birlikte-satir" data-test="birlikte-satir" data-cift={r.anahtar}>
          {rozet(r.a)} <span className="birlikte-ayrac" aria-hidden="true">·</span> {rozet(r.b)}
        </li>
      ))}
    </ul>
  )
})

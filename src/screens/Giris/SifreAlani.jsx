// Şifre girdisi: etiket + alan + göster/gizle düğmesi (giriş ve şifre değiştirme ekranlarında ortak).
import { useId, useState } from 'react'
import Simge from '../../components/Simge.jsx'

export default function SifreAlani({ etiket, ad = 'Şifreyi', not, ...girdi }) {
  const id = useId()
  const [gorunur, setGorunur] = useState(false)
  return (
    <div className="giris-alan">
      <label className="giris-etiket" htmlFor={id}>{etiket}</label>
      <div className="giris-sifre">
        <input id={id} className="giris-girdi giris-girdi--sifre" type={gorunur ? 'text' : 'password'} {...girdi} />
        <button type="button" className="giris-goz" onClick={() => setGorunur((g) => !g)}
          aria-label={`${ad} ${gorunur ? 'gizle' : 'göster'}`} aria-pressed={gorunur}>
          <Simge ad={gorunur ? 'gozKapali' : 'goz'} />
        </button>
      </div>
      {not && <p className="giris-ipucu">{not}</p>}
    </div>
  )
}

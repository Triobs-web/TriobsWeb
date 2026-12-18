// Perspektif (brief §8): bir kişi seçilince grafik ve çift tablosu yalnız onun çiftlerini gösterir.
// Seçenekler: şu an en az bir çifti duyulan kişiler. Tasarım tuvalindeki gibi dolgulu açılır seçim.
// Görünür "Perspektif" etiketi yok; seçim kutusu boşken "Kişi seçiniz" der (Şevval, 18.12.2026). Etiket ekran okuyucu için durur.
import { perspektifKisileri } from '../../api/sinyal.js'
import { kisaAd } from '../../api/ad.js'
import KisiRozeti from '../../components/KisiRozeti.jsx'
import Simge from '../../components/Simge.jsx'

export default function PerspektifSecici({ signals, people, secili, onSec }) {
  const kisiler = perspektifKisileri(signals, people, secili)
  const seciliKisi = kisiler.find((k) => k.id === secili)
  return (
    <div className="perspektif" data-test="perspektif">
      <label className="gorunmez" htmlFor="perspektif-sec">Grafikte kişi seçin</label>
      <span className="secim-kutu">
        <select id="perspektif-sec" className="secim" value={secili ?? ''} onChange={(e) => onSec(e.target.value || null)}
          data-test="perspektif-sec">
          <option value="">Kişi seçiniz</option>
          {kisiler.map((k) => (
            <option key={k.id} value={k.id}>{kisaAd(k)} ({k.id})</option>
          ))}
        </select>
        <Simge ad="asagi" boyut={16} />
      </span>
      {seciliKisi && (
        <span className="perspektif-secili">
          Yalnız <KisiRozeti kisi={seciliKisi} /> ile olan çiftler
          <button type="button" className="dugme dugme--hayalet perspektif-temizle" onClick={() => onSec(null)} data-test="perspektif-temizle">
            <Simge ad="kapat" boyut={16} /> Tüm çiftler
          </button>
        </span>
      )}
    </div>
  )
}

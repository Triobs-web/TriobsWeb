// Alt şerit: özet sayılar + etkinlik ilerleme çubuğu. Değerler/biçim api/durum.js'te; burada yalnız görüntü.
// Mobildeki Özet ekranının diliyle: büyük sayılı cam kartlar (ilki vurgulu), oran halka göstergeyle.
import { ozetKutulari, etkinlikYuzde } from '../../api/durum.js'
import HalkaGosterge from '../../components/HalkaGosterge.jsx'
import './AltSerit.css'

export default function AltSerit({ durum }) {
  const kutular = ozetKutulari(durum)
  const yuzde = etkinlikYuzde(durum)

  return (
    <div className="alt-serit">
      <div className="alt-kutular">
        {kutular.map((k, i) => {
          if (k.oran === undefined) {
            return (
              <div key={k.ad} className={`alt-kutu ${i === 0 ? 'alt-kutu--vurgulu' : ''}`}>
                <span className="alt-deger sayi">{k.deger}</span>
                <span className="alt-ad">{k.ad}</span>
              </div>
            )
          }
          const [pay, payda] = k.deger.split('/')
          return (
            <div key={k.ad} className="alt-kutu alt-kutu--halka">
              <HalkaGosterge boyut={84} oran={k.oran}>
                <span className="alt-halka-deger sayi">{pay}<small>/{payda}</small></span>
              </HalkaGosterge>
              <span className="alt-ad">{k.ad}</span>
            </div>
          )
        })}
      </div>

      {yuzde != null && (
        <div className="alt-ilerleme" title={`Etkinlik ilerlemesi %${yuzde}`}>
          <span className="alt-ilerleme-ad">Etkinlik ilerlemesi</span>
          <div
            className="alt-ilerleme-cubuk"
            role="progressbar"
            aria-valuenow={yuzde}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Etkinlik ilerlemesi"
          >
            <div className="alt-ilerleme-dolu" style={{ width: `${yuzde}%` }} />
          </div>
          <span className="alt-ilerleme-yazi sayi">%{yuzde}</span>
        </div>
      )}
    </div>
  )
}

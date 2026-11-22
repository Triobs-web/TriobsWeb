// Selam satırı (mobildeki Özet ekranının en üstü): baş harfli yuvarlak, "Merhaba, Ayşe" ve kurum; sağda
// bildirimlere giden zil. Yalnız giriş yapılmışken (API modu) ve kullanıcının adı biliniyorsa çizilir.
import { rozetHarfleri } from '../../api/ad.js'
import Simge from '../../components/Simge.jsx'
import './Selam.css'

export default function Selam({ kullanici, bildirimSayisi, onBildirimler }) {
  const ad = kullanici?.ad?.trim()
  if (!ad) return null
  const ilkAd = ad.split(/\s+/)[0]
  return (
    <div className="selam" data-test="selam">
      <span className="selam-rozet" aria-hidden="true">{rozetHarfleri({ ad })}</span>
      <div className="selam-metin">
        <strong>Merhaba, {ilkAd}</strong>
        {kullanici.orgAd && <span>{kullanici.orgAd}</span>}
      </div>
      {onBildirimler && (
        <button type="button" className="selam-zil" onClick={onBildirimler} data-test="selam-zil"
          aria-label={`Bildirimler, ${bildirimSayisi}`}>
          <Simge ad="zil" />
          {bildirimSayisi > 0 && <span className="selam-zil-sayi sayi" aria-hidden="true">{bildirimSayisi > 99 ? '99+' : bildirimSayisi}</span>}
        </button>
      )}
    </div>
  )
}

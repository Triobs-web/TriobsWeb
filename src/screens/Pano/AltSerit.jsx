// Alt şerit: üç özet (Şevval, 16.12.2026) — "Şu an birlikte" ve "Toplam görüşme" büyük sayılı cam kartlar (ilki
// vurgulu), "Aktif kart" yay göstergeli kart (mobildeki gibi). Değerler/biçim api/durum.js'te; burada yalnız görüntü.
// Karma görüşme, potansiyel anlaşma, yatırımcıya ulaşan girişimci ve etkinlik ilerleme çubuğu kaldırıldı.
import { ozetKutulari } from '../../api/durum.js'
import YayGosterge from '../../components/YayGosterge.jsx'
import KartBasligi from '../../components/KartBasligi.jsx'
import './AltSerit.css'

export default function AltSerit({ durum }) {
  const kutular = ozetKutulari(durum)
  const sayilar = kutular.filter((k) => k.oran === undefined)
  const kart = kutular.find((k) => k.oran !== undefined)

  return (
    <div className="alt-serit">
      {sayilar.map((k, i) => (
        <div key={k.ad} className={`alt-kutu ${i === 0 ? 'alt-kutu--vurgulu' : ''}`} data-test="alt-kutu">
          <span className="alt-deger sayi">{k.deger}</span>
          <span className="alt-ad">{k.ad}</span>
        </div>
      ))}
      <div className="alt-gosterge" data-test="aktif-kart">
        <YayGosterge boyut={120} oran={kart.oran}>
          <span className="alt-halka-deger sayi">{kart.pay}<small>/{kart.payda}</small></span>
        </YayGosterge>
        <KartBasligi simge="kart" baslik="Aktif kart" aciklama="Kişiye verilmiş kartlardan son 30 sn içinde duyulanlar." seviye={3} />
      </div>
    </div>
  )
}

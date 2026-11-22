// Alt şerit: özet sayılar + etkinlik ilerleme çubuğu. Değerler/biçim api/durum.js'te; burada yalnız görüntü.
// Mobildeki Özet ekranının diliyle: büyük sayılı cam kartlar (ilki vurgulu); altında iki gösterge kartı —
// "Aktif kart" (mobildeki gibi) ve yatırımcıya ulaşan girişimci oranı — yay göstergeyle.
import { ozetKutulari, aktifKartOzeti, etkinlikYuzde } from '../../api/durum.js'
import YayGosterge from '../../components/YayGosterge.jsx'
import KartBasligi from '../../components/KartBasligi.jsx'
import './AltSerit.css'

function GostergeKarti({ simge, baslik, aciklama, pay, payda, oran, test }) {
  return (
    <div className="alt-gosterge" data-test={test}>
      <YayGosterge boyut={120} oran={oran}>
        <span className="alt-halka-deger sayi">{pay}<small>/{payda}</small></span>
      </YayGosterge>
      <KartBasligi simge={simge} baslik={baslik} aciklama={aciklama} seviye={3} />
    </div>
  )
}

export default function AltSerit({ durum }) {
  const kutular = ozetKutulari(durum)
  const sayilar = kutular.filter((k) => k.oran === undefined)
  const ulasan = kutular.find((k) => k.oran !== undefined)
  const [ulasanPay, ulasanPayda] = ulasan.deger.split('/')
  const kart = aktifKartOzeti(durum)
  const yuzde = etkinlikYuzde(durum)

  return (
    <div className="alt-serit">
      <div className="alt-kutular">
        {sayilar.map((k, i) => (
          <div key={k.ad} className={`alt-kutu ${i === 0 ? 'alt-kutu--vurgulu' : ''}`}>
            {/* Uzun değer ("22 sa 22 dk") karta sığsın diye küçük yazılır. */}
            <span className={`alt-deger sayi ${k.deger.length > 7 ? 'alt-deger--uzun' : ''}`}>{k.deger}</span>
            <span className="alt-ad">{k.ad}</span>
          </div>
        ))}
      </div>

      <div className="alt-gostergeler">
        <GostergeKarti simge="kart" baslik="Aktif kart" test="aktif-kart"
          aciklama="Kişiye verilmiş kartlardan son 30 sn içinde duyulanlar."
          pay={kart.aktif} payda={kart.toplam} oran={kart.oran} />
        <GostergeKarti simge="salon" baslik="Yatırımcıya ulaşan girişimci" test="ulasan-girisimci"
          aciklama="En az bir yatırımcıyla yan yana gelen girişimciler."
          pay={ulasanPay} payda={ulasanPayda} oran={ulasan.oran} />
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

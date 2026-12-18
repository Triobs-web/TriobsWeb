// Kişi kimliği tek parçada (brief §10: kimlik asla yalnız renkle verilmez): renk + ad + kart no.
// Rol şekli yok (Şevval, 18.12.2026: herkes aynı "katılımcı"). Kurulum ekranında ortak kullanılır.
import { kisaAd } from '../api/ad.js'
import './KisiRozeti.css'

export default function KisiRozeti({ kisi, kartNo = true }) {
  const ad = kisaAd(kisi)
  // Kayıtsız kart zaten "Kart 14" adını taşır; numarayı ikinci kez yazma.
  const noGoster = kartNo && ad !== `Kart ${kisi.id}`
  const baslik = [kisi.name, kisi.org, `Kart ${kisi.id}`].filter(Boolean).join(' · ')
  return (
    <span className="kisi-rozeti" title={baslik}>
      <span className="kisi-rozeti-renk" style={kisi.color ? { background: kisi.color } : undefined} aria-hidden="true" />
      <span className="kisi-rozeti-ad">{ad}</span>
      {noGoster && <>{' '}<span className="kisi-rozeti-kart sayi">{kisi.id}</span></>}
    </span>
  )
}

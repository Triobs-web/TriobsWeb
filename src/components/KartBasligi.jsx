// Kartın başlık satırı (mobil uygulamadaki KartBasligi ile aynı): solda beyaz yuvarlak içinde simge, başlık ve
// isteğe bağlı açıklama; `sayi` verilirse satırın sonunda durur (ör. listedeki öğe sayısı). `sag` satırın sağ ucuna
// konacak öğedir (düğme vb.). Başlık seviyesi `seviye` ile (varsayılan h2).
import Simge from './Simge.jsx'
import './KartBasligi.css'

export default function KartBasligi({ simge, baslik, aciklama, sayi, sag, seviye = 2, id, simgeRengi }) {
  const Baslik = `h${seviye}`
  return (
    <div className={`kart-basligi ${aciklama ? 'kart-basligi--aciklamali' : ''}`}>
      <span className="kart-basligi-simge" style={simgeRengi ? { color: simgeRengi } : undefined} aria-hidden="true">
        <Simge ad={simge} />
      </span>
      <div className="kart-basligi-metin">
        <Baslik id={id} className="kart-basligi-ad">{baslik}</Baslik>
        {aciklama && <p className="kart-basligi-aciklama">{aciklama}</p>}
      </div>
      {sayi !== undefined && sayi !== null && <span className="kart-basligi-sayi sayi">{sayi}</span>}
      {sag}
    </div>
  )
}

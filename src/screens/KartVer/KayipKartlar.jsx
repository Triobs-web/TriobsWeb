// Kayıp kart (brief §6.3): kişinin kartı 60 sn'dir duyulmuyor → "Kartı kontrol et".
// Görevli kişiyi bulunca "Kart kontrol edildi" (aynı kart, sinyal beklenir) ya da "Kart değiştirildi" seçer.
// `KayipUyarilari` üstteki uyarı şeridi, `KartKontrol` Kart ver panelindeki içerik (başlığı panel verir).
import Simge from '../../components/Simge.jsx'
import { onceYazisi } from '../../api/format.js'

export function KayipUyarilari({ kayiplar, kontrolEdildi, onKontrol }) {
  if (!kayiplar.length) return null
  const bekleyen = kayiplar.filter((k) => !kontrolEdildi.has(k.kart)).length
  // Her satırın "son duyulma" metni değiştikçe yeniden okunmasın: yalnız sayı duyurulur.
  return (
    <>
    <p className="gorunmez" role="status">{bekleyen ? `${bekleyen} kart kontrol bekliyor` : ''}</p>
    <ul className="kayip-liste" aria-label="Kartı kontrol edilecek kişiler" data-test="kayip-uyarilari">
      {kayiplar.map((k) => (
        kontrolEdildi.has(k.kart) ? (
          <li key={k.kart} className="kayip kayip--bekleniyor">
            <Simge ad="yenile" boyut={18} />
            <span className="kayip-metin"><strong>{k.kisi.ad}</strong> · Kart {k.kart}: kontrol edildi, sinyal bekleniyor.</span>
          </li>
        ) : (
          <li key={k.kart} className="kayip" data-test="kayip-uyari">
            <Simge ad="uyari" boyut={18} />
            <span className="kayip-metin">
              <strong>Kartı kontrol et:</strong> {k.kisi.ad} · Kart {k.kart} · son duyulma {onceYazisi(k.seenAgo)}
            </span>
            <button type="button" className="dugme dugme--ikincil kayip-dugme" data-test="kayip-kontrol" onClick={() => onKontrol(k)}>
              Kontrol et
            </button>
          </li>
        )
      ))}
    </ul>
    </>
  )
}

export function KartKontrol({ kayip, onKontrolEdildi, onKartDegisti, onKapat }) {
  const { kisi, kart, seenAgo } = kayip
  return (
    <div className="kv-form" data-test="kart-kontrol">
      <div className="kv-kisi-ozet" style={{ '--kisi-renk': kisi.renk }}>
        <span className="kv-kisi-renk" aria-hidden="true" />
        <div className="kv-kisi-metin">
          <strong>{kisi.ad}</strong>
          <span className="kv-kucuk">Kart {kart} · son duyulma {onceYazisi(seenAgo)}</span>
        </div>
      </div>
      <p className="kv-kucuk kayip-aciklama-metin">
        Kişiyi bulun, kartına bakın: kart üstünde mi, açık mı, bozuk mu?
      </p>
      <div className="kayip-secenek">
        <button type="button" className="kayip-secim" data-test="kontrol-edildi" onClick={() => onKontrolEdildi(kayip)}>
          <strong>Kart kontrol edildi</strong>
          <span className="kayip-aciklama">Aynı kart; sinyal gelince uyarı kalkar.</span>
        </button>
        <button type="button" className="kayip-secim" data-test="kart-degisti" onClick={() => onKartDegisti(kayip)}>
          <strong>Kart değiştirildi</strong>
          <span className="kayip-aciklama">Yeni kart verilir; süreler kişide birleşir.</span>
        </button>
      </div>
      <div className="kv-dugmeler">
        <button type="button" className="dugme dugme--hayalet" onClick={onKapat}>Vazgeç</button>
      </div>
    </div>
  )
}

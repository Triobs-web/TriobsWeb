// Sayfa başlığı (tasarım tuvali: Kart ver, Grafik): solda büyük başlık ve bir satır açıklama; sağda etkinlik rozeti
// ("● Canlı  Etkinlik adı  [⇄ Etkinlik değiştir]") ya da sayfanın kendi eylemleri (children).
// EtkinlikRozeti ayrıca dışa açıktır: Pano'nun etkinlik kartı ve Rapor kendi düzenlerinde kullanır.
import { useOturum } from '../screens/Giris/OturumKapisi.jsx'
import { useCanli } from '../api/CanliVeri.jsx'
import { DURUM_ROZETI } from '../api/etkinlik.js'
import Simge from './Simge.jsx'
import './SayfaBasligi.css'

const HAP_TURU = { suruyor: 'hap--canli', gelecek: 'hap--mavi', bitti: 'hap--notr' }

/** Etkinliğin durum hapı: Canlı (yeşil, noktalı) · Yaklaşan · Bitti. */
export function DurumHapi({ durum, buyuk = false }) {
  if (!DURUM_ROZETI[durum]) return null
  return (
    <span className={`hap ${HAP_TURU[durum]} ${buyuk ? 'hap--buyuk' : ''}`} data-test="etkinlik-durum-hapi">
      {durum === 'suruyor' && <span className="hap-nokta hap-nokta--halka" aria-hidden="true" />}
      <span>{DURUM_ROZETI[durum]}</span>
    </span>
  )
}

/** Açık etkinliğin durumu ve adı: API modunda oturumdaki etkinlik, değilse canlı verideki etkinlik. */
export function useAcikEtkinlik() {
  const oturum = useOturum()
  const canli = useCanli()
  const etkinlik = oturum?.etkinlik ?? null
  return {
    oturum,
    etkinlik,
    ad: etkinlik?.ad ?? canli?.durum?.event?.name ?? '',
    durum: etkinlik?.durum ?? (canli?.baglandi ? 'suruyor' : null),
  }
}

/** "Etkinlik değiştir" (etkinlik seçilmeden açılmış Yönetim'de "Etkinlik seç"). API modu kapalıyken yok. */
export function EtkinlikDegistir({ className = 'dugme dugme--ikincil' }) {
  const oturum = useOturum()
  if (!oturum) return null
  return (
    <button type="button" className={className} onClick={oturum.etkinlikDegistir} data-test="etkinlik-degistir"
      title={oturum.etkinlik ? `Şu an: ${oturum.etkinlik.ad}` : undefined}>
      <Simge ad="degistir" boyut={16} />
      <span>{oturum.etkinliksiz ? 'Etkinlik seç' : 'Etkinlik değiştir'}</span>
    </button>
  )
}

export function EtkinlikRozeti() {
  const { ad, durum } = useAcikEtkinlik()
  return (
    <div className="etkinlik-rozeti" data-test="etkinlik-rozeti">
      {durum && <DurumHapi durum={durum} />}
      {ad && <strong className="etkinlik-rozeti-ad">{ad}</strong>}
      <EtkinlikDegistir />
    </div>
  )
}

export default function SayfaBasligi({ ust, baslik, alt, children }) {
  return (
    <header className="sayfa-bas">
      <div className="sayfa-bas-metin">
        {ust && <p className="sayfa-bas-ust">{ust}</p>}
        <h1>{baslik}</h1>
        {alt && <p className="sayfa-bas-alt">{alt}</p>}
      </div>
      <div className="sayfa-bas-sag">{children ?? <EtkinlikRozeti />}</div>
    </header>
  )
}

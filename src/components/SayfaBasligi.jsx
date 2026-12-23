// Sayfa başlığı (tasarım tuvali: Kart ver, Grafik): solda büyük başlık ve bir satır açıklama; sağda etkinlik rozeti
// ("● Canlı  Etkinlik adı") ya da sayfanın kendi eylemleri (children). Etkinlik burada değiştirilmez: yalnız üst
// menüdeki hesap menüsünden (Şevval, 20.12.2026; mobil uygulamayla aynı).
// DurumHapi ve useAcikEtkinlik ayrıca dışa açıktır: Pano'nun etkinlik kartı kendi düzeninde kullanır.
import { useOturum } from '../screens/Giris/OturumKapisi.jsx'
import { useCanli } from '../api/CanliVeri.jsx'
import { DURUM_ROZETI } from '../api/etkinlik.js'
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

/** Açık etkinliğin durumu ve adı; sayfanın kendi eylemleriyle (children) yan yana da kullanılır. */
export function EtkinlikRozeti() {
  const { ad, durum } = useAcikEtkinlik()
  if (!ad && !durum) return null
  return (
    <div className="etkinlik-rozeti" data-test="etkinlik-rozeti">
      {durum && <DurumHapi durum={durum} />}
      {ad && <strong className="etkinlik-rozeti-ad">{ad}</strong>}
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

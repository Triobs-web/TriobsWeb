// Uygulama kökü + hafif yönlendirme. Pano ↔ Kart Ver ↔ Kurulum ↔ Rapor (API modunda + Yönetim);
// ?clean=1 → menüsüz sunum modu (salon ekranı, brief §4.5).
// Yaka kartı API'sinde (VITE_API_KOK) her şey giriş kapısının (OturumKapisi) arkasında; menü ve rota
// role göre (rolMenusu): görevli yalnız Kart Ver'i görür ve açabilir. API modu kapalıyken bugünkü gibi.
import { useEffect } from 'react'
import { useRota, sunumModuMu, sunumAdresi, kartVerAdresi, YONETIM_ADRESI } from './api/useRota.js'
import { sekmeler, izinliRota, sunumIzinli } from './api/rolMenusu.js'
import Simge from './components/Simge.jsx'
import OturumKapisi, { useOturum } from './screens/Giris/OturumKapisi.jsx'
import PanoEkrani from './screens/Pano/PanoEkrani.jsx'
import KartVerEkrani from './screens/KartVer/KartVerEkrani.jsx'
import KurulumEkrani from './screens/Kurulum/KurulumEkrani.jsx'
import RaporEkrani from './screens/Rapor/RaporEkrani.jsx'
import SunumEkrani from './screens/Sunum/SunumEkrani.jsx'
import YonetimEkrani from './screens/Yonetim/YonetimEkrani.jsx'
import './App.css'

export default function App() {
  if (sunumModuMu(window.location.search)) return <OturumKapisi><Sunum /></OturumKapisi>
  return <OturumKapisi><Uygulama /></OturumKapisi>
}

function Sunum() {
  const oturum = useOturum()
  if (!sunumIzinli(oturum?.kullanici?.rol ?? null, oturum !== null)) {
    return <main className="kartver"><p className="kartver-iskele" data-test="sunum-yetkisiz">Bu ekran için yetkiniz yok.</p></main>
  }
  return <SunumEkrani />
}

// Menü sekmesinin simgesi (mobil alt menüyle aynı simge dili).
const SEKME_SIMGESI = { pano: 'pano', 'kart-ver': 'kart', kurulum: 'kurulum', rapor: 'rapor', yonetim: 'kisi' }

// Bağlantı görünümünde düğme (menüdeki "Sunum modu ↗" ile aynı sınıf).
function NavDugmesi({ onClick, children, ...ozellik }) {
  return (
    <a className="uyg-nav-sunum" href="#" role="button" {...ozellik}
      onClick={(e) => { e.preventDefault(); onClick() }}>{children}</a>
  )
}

function Uygulama() {
  const hamRota = useRota()
  const oturum = useOturum() // API modu kapalıyken null
  const apiModu = oturum !== null
  const rol = oturum?.kullanici?.rol ?? null
  // Etkinlik seçmeden Yönetim'e girilmişse (organizatör/admin, OturumKapisi 'yonetim') yalnız Yönetim açılır.
  const etkinlikVar = !oturum?.etkinliksiz
  const rota = izinliRota(hamRota, rol, apiModu, { etkinlikVar })
  const yonlendir = apiModu && rota !== hamRota ? rota : null
  const menu = sekmeler(rol, apiModu, { etkinlikVar })

  // Yazılan ya da varsayılan adres bu role kapalıysa (görevli: Kart Ver dışı her şey) Kart Ver'e;
  // etkinliksiz Yönetim'de her adres Yönetim'e.
  useEffect(() => {
    if (yonlendir) window.location.replace(yonlendir === 'yonetim' ? YONETIM_ADRESI : kartVerAdresi())
  }, [yonlendir])

  return (
    <div className="uygulama">
      {/* Menü: yüzen koyu lacivert hap (mobil alt menüyle aynı dil). Geniş ekranda üstte, her sekme simgeli ve
          yazılı; telefonda (≤600) ekranın altında yüzer, seçili olmayan sekmeler yalnız simgedir (adı aria-label). */}
      <nav className="uyg-nav" aria-label="Ekranlar">
        <div className="uyg-menu">
          {menu.map((s) => (
            <a
              key={s.rota}
              href={s.yol}
              className={`uyg-nav-bag ${rota === s.rota ? 'uyg-nav-bag--secili' : ''}`}
              aria-current={rota === s.rota ? 'page' : undefined}
              aria-label={s.etiket}
            >
              <Simge ad={SEKME_SIMGESI[s.rota]} boyut={22} />
              <span className="uyg-nav-etiket">{s.etiket}</span>
            </a>
          ))}
        </div>
        <span className="uyg-nav-sag">
          {sunumIzinli(rol, apiModu) && etkinlikVar && (
            <a className="uyg-nav-sunum" href={sunumAdresi()} target="_blank" rel="noreferrer"
              title="Salon ekranı için sade ağ görünümü (yeni sekmede)">Sunum modu ↗</a>
          )}
          {apiModu && (
            <>
              <NavDugmesi onClick={oturum.etkinlikDegistir} data-test="etkinlik-degistir"
                title={oturum.etkinlik ? `Şu an: ${oturum.etkinlik.ad}` : undefined}>
                {etkinlikVar ? 'Etkinlik değiştir' : 'Etkinlik seç'}</NavDugmesi>
              <NavDugmesi onClick={oturum.cikis} data-test="cikis"
                title={oturum.kullanici?.eposta}>Çıkış</NavDugmesi>
            </>
          )}
        </span>
      </nav>
      {rota === 'kart-ver' && <KartVerEkrani />}
      {rota === 'kurulum' && <KurulumEkrani />}
      {rota === 'rapor' && <RaporEkrani />}
      {rota === 'pano' && <PanoEkrani />}
      {rota === 'yonetim' && <YonetimEkrani />}
    </div>
  )
}

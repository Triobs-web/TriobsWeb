// Uygulama kökü + hafif yönlendirme. Pano ↔ Kart Ver ↔ Grafik (#/kurulum) ↔ Rapor (Yönetim paneli bu sitede yok);
// ?clean=1 → menüsüz sunum modu (salon ekranı, brief §4.5).
// Yaka kartı API'sinde (VITE_API_KOK) her şey giriş kapısının (OturumKapisi) arkasında; menü ve rota
// role göre (rolMenusu): görevli yalnız Kart Ver'i görür ve açabilir. API modu kapalıyken bugünkü gibi.
// Canlı veri (pano bağlantısı) tek yerde kurulur (CanliVeri): Pano ve Grafik aynı veriyi okur.
import { useEffect } from 'react'
import { useRota, sunumModuMu, kartVerAdresi } from './api/useRota.js'
import { sekmeler, izinliRota, sunumIzinli } from './api/rolMenusu.js'
import { CanliSaglayici } from './api/CanliVeri.jsx'
import UstMenu from './components/UstMenu.jsx'
import OturumKapisi, { useOturum } from './screens/Giris/OturumKapisi.jsx'
import PanoEkrani from './screens/Pano/PanoEkrani.jsx'
import KartVerEkrani from './screens/KartVer/KartVerEkrani.jsx'
import KurulumEkrani from './screens/Kurulum/KurulumEkrani.jsx'
import RaporEkrani from './screens/Rapor/RaporEkrani.jsx'
import SunumEkrani from './screens/Sunum/SunumEkrani.jsx'
import './App.css'

export default function App() {
  if (sunumModuMu(window.location.search)) return <OturumKapisi><Sunum /></OturumKapisi>
  return <OturumKapisi><Uygulama /></OturumKapisi>
}

function Sunum() {
  const oturum = useOturum()
  if (!sunumIzinli(oturum?.kullanici?.rol ?? null, oturum !== null)) {
    return <main className="sayfa"><p className="kartver-iskele" data-test="sunum-yetkisiz">Bu ekran için yetkiniz yok.</p></main>
  }
  return <SunumEkrani />
}

function Uygulama() {
  const hamRota = useRota()
  const oturum = useOturum() // API modu kapalıyken null
  const apiModu = oturum !== null
  const rol = oturum?.kullanici?.rol ?? null
  const rota = izinliRota(hamRota, rol, apiModu)
  const yonlendir = apiModu && rota !== hamRota ? rota : null
  const menu = sekmeler(rol, apiModu)
  // Canlı bağlantı yalnız Pano'yu görebilen rolde ve bir etkinlik açıkken (görevlinin Kart Ver'i kullanmaz).
  const canliEtkin = sunumIzinli(rol, apiModu)

  // Yazılan ya da varsayılan adres bu role kapalıysa (görevli: Kart Ver dışı her şey) Kart Ver'e.
  useEffect(() => {
    if (yonlendir) window.location.replace(kartVerAdresi())
  }, [yonlendir])

  return (
    <CanliSaglayici etkin={canliEtkin} grafik={rota === 'kurulum'}>
      <div className={`uygulama ${menu.length > 1 ? 'uygulama--alt-cubuklu' : ''}`}>
        <UstMenu menu={menu} rota={rota} kullanici={oturum?.kullanici ?? null} etkinlik={oturum?.etkinlik ?? null}
          onEtkinlikDegistir={oturum?.etkinlikDegistir} onSifreDegistir={oturum?.sifreDegistir} onCikis={oturum?.cikis} />
        {rota === 'kart-ver' && <KartVerEkrani />}
        {rota === 'kurulum' && <KurulumEkrani />}
        {rota === 'rapor' && <RaporEkrani />}
        {rota === 'pano' && <PanoEkrani />}
      </div>
    </CanliSaglayici>
  )
}

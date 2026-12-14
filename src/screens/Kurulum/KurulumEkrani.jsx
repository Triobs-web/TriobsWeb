// Kurulum / eşik ekranı (brief §4.3, §8) — teknik kişi etkinlik öncesi kullanır:
// eşik ayarı, canlı sinyal grafiği, çift tablosu, kalibrasyon, kart sağlığı.
// Veri panoyla aynı kaynaktan (usePano / SSE); dBm burada gösterilebilir, metre yok.
import { useEffect, useRef, useState } from 'react'
import { useCanli } from '../../api/CanliVeri.jsx'
import { ciftSayisi } from '../../api/sinyal.js'
import { veriCanli, beklemeMetni } from '../../api/durum.js'
import { KurulumApi } from '../../api/kurulumApi.js'
import { useKartlar } from '../../api/useKartlar.js'
import { useKalici } from '../../api/useKalici.js'
import HataBantlari from '../../components/HataBantlari.jsx'
import EsikAyari from './EsikAyari.jsx'
import KartBasligi from '../../components/KartBasligi.jsx'
import CiftTablosu from './CiftTablosu.jsx'
import SinyalGrafigi from './SinyalGrafigi.jsx'
import PerspektifSecici from './PerspektifSecici.jsx'
import KalibrasyonSihirbazi from './KalibrasyonSihirbazi.jsx'
import KartSagligi from './KartSagligi.jsx'
import KartKalibrasyonu from './KartKalibrasyonu.jsx'
import './KurulumEkrani.css'
import SayfaBasligi from '../../components/SayfaBasligi.jsx'

// Grafik ve çift tablosu canlıdır (Muhittin, 2026-10-08): kalibrasyonda kart oynatılınca sonuç hemen görünsün.

export default function KurulumEkrani() {
  // Canlı veri uygulamanın tek bağlantısından; bu ekran açıkken bağlantı sinyal geçmişini de ister (App: grafik).
  const { durum, baglandi, hata, baglanti } = useCanli() ?? { durum: null, baglandi: false, hata: null, baglanti: null }
  const [taslakEsik, setTaslakEsik] = useState(null) // kaydırılırken grafik anında izler
  const [perspektif, setPerspektif] = useKalici('kurulum.perspektif', null) // seçili kişinin kart no'su; yenilemede korunur
  const apiRef = useRef(null)
  if (apiRef.current === null) apiRef.current = new KurulumApi()
  const { kartlar } = useKartlar(apiRef.current)
  // Eşik + grafik paneli tam ekrana açılabilir (kalibrasyonda laptop ya da salon ekranı).
  const sinyalRef = useRef(null)
  const [tamEkran, setTamEkran] = useState(false)
  useEffect(() => {
    const degisti = () => setTamEkran(document.fullscreenElement != null && document.fullscreenElement === sinyalRef.current)
    document.addEventListener('fullscreenchange', degisti)
    return () => document.removeEventListener('fullscreenchange', degisti)
  }, [])
  const tamEkranDegistir = () => (tamEkran ? document.exitFullscreen() : sinyalRef.current?.requestFullscreen?.())

  if (!durum) {
    return (
      <main className="kurulum kurulum--bos">
        <p className="kartver-iskele">{beklemeMetni(hata)}</p>
      </main>
    )
  }

  return (
    <main className={`kurulum ${veriCanli(durum, baglandi) ? '' : 'kurulum--soluk'}`}>
      <HataBantlari durum={durum} baglandi={baglandi} hata={hata} />
      <SayfaBasligi baslik="Grafik" alt="Yan yana duran kart çiftlerinin sinyali, eşik çizgisiyle birlikte." />

      {/* Eşik ve canlı sinyal ayrı cam kartlar (mobildeki Kurulum gibi), geniş ekranda yan yana: kaydırınca grafikteki
          eşik çizgisi hemen hareket eder. Tam ekran ikisini birlikte gösterir. */}
      <section className="kurulum-sinyal" ref={sinyalRef} data-test="kutu-grafik">
        <div className="kurulum-kutu kurulum-esik-kart" data-test="kutu-esik">
          <EsikAyari esik={durum.threshold} signals={durum.signals} onGonder={(v) => baglanti.esikGonder(v)} onTaslak={setTaslakEsik} />
        </div>
        <div className="kurulum-kutu kurulum-grafik-kart" aria-labelledby="k-grafik">
          <KartBasligi id="k-grafik" simge="sinyal" baslik="Canlı sinyal"
            aciklama={<>Çiftlerin son {durum.chartSeconds} saniyesi. <span data-test="kurulum-tazeleme">Canlı · saniyede iki kez</span></>}
            sag={document.fullscreenEnabled && (
              <button type="button" className="kartver-geri grafik-dugme" onClick={tamEkranDegistir} data-test="grafik-tam-ekran">
                {tamEkran ? 'Tam ekrandan çık' : 'Tam ekran'}
              </button>
            )} />
          <PerspektifSecici signals={durum.signals} people={durum.people} secili={perspektif} onSec={setPerspektif} />
          <SinyalGrafigi history={durum.history} people={durum.people} signals={durum.signals} esik={taslakEsik ?? durum.threshold}
            pencere={durum.chartSeconds} kisiId={perspektif} tamEkran={tamEkran} />
        </div>
      </section>

      <div className="kurulum-govde">
        <div className="kurulum-ana">
          <section className="kurulum-kutu" aria-labelledby="k-ciftler" data-test="kutu-ciftler">
            <h2 id="k-ciftler" className="kurulum-baslik">Çiftler <span className="kartsec-sayi">{ciftSayisi(durum.signals, perspektif)}</span></h2>
            <p className="kurulum-not" data-test="tablo-canli">Tablo canlı güncellenir (saniyede iki kez). Bir kişiye odaklanmak için adına tıklayın.</p>
            <CiftTablosu signals={durum.signals} people={durum.people} kisiId={perspektif} onKisiSec={setPerspektif} />
          </section>
        </div>
        <div className="kurulum-yan">
          {/* Yaka kartı API'si kalibrasyon göndermez (kalibrasyon: null, spec §10-5): iki bölüm çizilmez.
              Eski yol (pano.py / mock) alanı gönderir, bölümler bugünkü gibi görünür. */}
          {durum.kalibrasyon !== null && (<>
            <section className="kurulum-kutu" aria-labelledby="k-kart-kal" data-test="kutu-kart-kalibrasyon">
              <h2 id="k-kart-kal" className="kurulum-baslik">Kart kalibrasyonu — alıcıya göre</h2>
              <p className="kurulum-not">Kartların yayın gücü ve kulağı birbirinden farklı. Her kartı alıcıya göre bir kez ölçün;
                pano bundan sonra her ölçümü bu farka göre düzeltir, tek eşik bütün kartlara uyar.</p>
              <KartKalibrasyonu kalibrasyon={durum.kalibrasyon} people={durum.people} onKomut={(g) => baglanti.komutSonuc(g)} />
            </section>
            <section className="kurulum-kutu" aria-labelledby="k-kalibrasyon" data-test="kutu-kalibrasyon">
              <h2 id="k-kalibrasyon" className="kurulum-baslik">Kalibrasyon</h2>
              <KalibrasyonSihirbazi signals={durum.signals} people={durum.people} esik={durum.threshold}
                api={apiRef.current} onEsikGonder={(v) => baglanti.esikGonder(v)} />
            </section>
          </>)}
          <section className="kurulum-kutu" aria-labelledby="k-saglik" data-test="kutu-saglik">
            <h2 id="k-saglik" className="kurulum-baslik">Kart sağlığı</h2>
            <KartSagligi kartlar={kartlar} people={durum.people} />
          </section>
        </div>
      </div>
    </main>
  )
}

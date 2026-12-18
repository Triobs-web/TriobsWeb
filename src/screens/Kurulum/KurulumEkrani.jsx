// Grafik ekranı (#/kurulum; brief §4.3, §8; tasarım tuvali "Grafik") — teknik kişi etkinlik öncesi ve sırasında kullanır.
// Üstte tasarımdaki gibi: araç satırı (Perspektif · Tümünü göster · Tam ekran) ve büyük "Canlı sinyal" kartı (solda
// grafik, sağda ÇİFT · ŞU AN); altında çift listesi. Eşik ayarı, kart kalibrasyonu, kalibrasyon sihirbazı ve kart
// sağlığı bu sayfada yok (Şevval, 17.12.2026): eşik kullanıcıya seçtirilmez, grafikteki çizgi sunucudaki eşiktir.
// Veri panoyla aynı kaynaktan (tek SSE bağlantısı); dBm burada gösterilebilir, metre yok.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useCanli } from '../../api/CanliVeri.jsx'
import { birlikteCiftler } from '../../api/sinyal.js'
import { grafikSerileri, birlikteAnahtarlari } from '../../api/grafik.js'
import { veriCanli, beklemeMetni } from '../../api/durum.js'
import { useKalici } from '../../api/useKalici.js'
import HataBantlari from '../../components/HataBantlari.jsx'
import Simge from '../../components/Simge.jsx'
import CiftTablosu from './CiftTablosu.jsx'
import SinyalGrafigi from './SinyalGrafigi.jsx'
import PerspektifSecici from './PerspektifSecici.jsx'
import SayfaBasligi from '../../components/SayfaBasligi.jsx'
import './KurulumEkrani.css'

const BASLIK = { baslik: 'Grafik', alt: 'Yan yana duran kart çiftlerinin sinyali, eşik çizgisiyle birlikte.' }

// Grafik ve ad listesi canlıdır (Muhittin, 2026-10-08): kart oynatılınca sonuç hemen görünsün.
export default function KurulumEkrani() {
  // Canlı veri uygulamanın tek bağlantısından; bu ekran açıkken bağlantı sinyal geçmişini de ister (App: grafik).
  const { durum, baglandi, hata } = useCanli() ?? { durum: null, baglandi: false, hata: null }
  const [perspektif, setPerspektif] = useKalici('kurulum.perspektif', null) // seçili kişinin kart no'su; yenilemede korunur
  const [hepsi, setHepsi] = useState(false) // varsayılan yalnız 1 dk+ birlikte sayılan çiftler

  // Araç satırı + grafik kartı birlikte tam ekrana açılır (laptop ya da salon ekranı).
  const alanRef = useRef(null)
  const [tamEkran, setTamEkran] = useState(false)
  useEffect(() => {
    const degisti = () => setTamEkran(document.fullscreenElement != null && document.fullscreenElement === alanRef.current)
    document.addEventListener('fullscreenchange', degisti)
    return () => document.removeEventListener('fullscreenchange', degisti)
  }, [])
  const tamEkranDegistir = () => (tamEkran ? document.exitFullscreen() : alanRef.current?.requestFullscreen?.())

  const history = durum?.history, people = durum?.people, signals = durum?.signals
  // Grafik verisi bir kez burada: araç satırındaki "Tümünü göster (N)" ile grafik aynı sayıyı görür.
  // Geçmiş henüz gelmediyse (ilk tik) boş nesneyle: grafik "duyulan çift yok" der, ekran çökmez.
  const veri = useMemo(() => grafikSerileri(history ?? {}, people ?? [], {
    hepsi, kisiId: perspektif, birlikte: birlikteAnahtarlari(signals ?? []), yumusak: true,
  }), [history, people, signals, hepsi, perspektif])
  // Grafiğin altındaki ad listesi: şu an birlikte olanlar (perspektif seçiliyse yalnız o kişininkiler).
  const birlikte = useMemo(() => birlikteCiftler(signals ?? [], people ?? [], perspektif), [signals, people, perspektif])

  if (!durum) {
    return (
      <main className="sayfa kurulum">
        <SayfaBasligi {...BASLIK} />
        <section className="kart grafik-kart" aria-busy="true" aria-labelledby="k-grafik">
          <div className="grafik-kart-bas">
            <div>
              <h2 id="k-grafik">Canlı sinyal</h2>
              <p>{beklemeMetni(hata)}</p>
            </div>
          </div>
          <div className="iskelet grafik-iskelet" />
        </section>
      </main>
    )
  }

  return (
    <main className={`sayfa kurulum ${veriCanli(durum, baglandi) ? '' : 'kurulum--soluk'}`}>
      <HataBantlari durum={durum} baglandi={baglandi} hata={hata} />
      <SayfaBasligi {...BASLIK} />

      <section className="grafik-alan" ref={alanRef} aria-labelledby="k-grafik" data-test="kutu-grafik">
        <div className="grafik-araclar">
          <PerspektifSecici signals={durum.signals} people={durum.people} secili={perspektif} onSec={setPerspektif} />
          <div className="grafik-araclar-sag">
            {!perspektif && (
              <button type="button" className="dugme dugme--ikincil grafik-dugme" aria-pressed={hepsi}
                onClick={() => setHepsi((h) => !h)} data-test="grafik-hepsi">
                {hepsi ? 'Yalnız birlikte olanlar' : `Tümünü göster (${veri.toplam})`}
              </button>
            )}
            {document.fullscreenEnabled && (
              <button type="button" className="dugme dugme--ikincil grafik-dugme" onClick={tamEkranDegistir} data-test="grafik-tam-ekran">
                <Simge ad="buyut" boyut={18} /> {tamEkran ? 'Tam ekrandan çık' : 'Tam ekran'}
              </button>
            )}
          </div>
        </div>

        <div className="kart grafik-kart">
          <div className="grafik-kart-bas">
            <div>
              <h2 id="k-grafik">Canlı sinyal</h2>
              <p>Çiftlerin son {durum.chartSeconds} saniyesi. <span data-test="kurulum-tazeleme">Saniyede iki kez güncellenir.</span></p>
            </div>
          </div>
          <SinyalGrafigi veri={veri} hepsi={hepsi} esik={durum.threshold}
            pencere={durum.chartSeconds} kisiId={perspektif} tamEkran={tamEkran} />
        </div>
      </section>

      <section className="kurulum-kutu" aria-labelledby="k-ciftler" data-test="kutu-ciftler">
        <h2 id="k-ciftler" className="kurulum-baslik">
          Birlikte olanlar <span className="kartsec-sayi" data-test="birlikte-sayi">{birlikte.length}</span>
        </h2>
        <p className="kurulum-not" data-test="tablo-canli">Saniyede iki kez güncellenir. Bir kişiye odaklanmak için adına tıklayın.</p>
        <CiftTablosu satirlar={birlikte} kisiId={perspektif} onKisiSec={setPerspektif} />
      </section>
    </main>
  )
}

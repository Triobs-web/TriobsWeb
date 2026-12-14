// Grafik ekranı (#/kurulum; brief §4.3, §8; tasarım tuvali "Grafik") — teknik kişi etkinlik öncesi ve sırasında kullanır.
// Üstte tasarımdaki gibi: araç satırı (Perspektif · Tümünü göster · Tam ekran) ve büyük "Canlı sinyal" kartı (solda
// grafik, sağda ÇİFT · ŞU AN). Kartın başlığında küçük eşik ayarı: grafiğe bakarken eşik çizgisi oynatılır.
// Altta kurulum araçları: eşik kartı, çift tablosu, kart kalibrasyonu, kalibrasyon sihirbazı, kart sağlığı.
// Veri panoyla aynı kaynaktan (tek SSE bağlantısı); dBm burada gösterilebilir, metre yok.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useCanli } from '../../api/CanliVeri.jsx'
import { ciftSayisi } from '../../api/sinyal.js'
import { grafikSerileri, birlikteAnahtarlari } from '../../api/grafik.js'
import { veriCanli, beklemeMetni } from '../../api/durum.js'
import { KurulumApi } from '../../api/kurulumApi.js'
import { useKartlar } from '../../api/useKartlar.js'
import { useKalici } from '../../api/useKalici.js'
import HataBantlari from '../../components/HataBantlari.jsx'
import Simge from '../../components/Simge.jsx'
import EsikAyari, { EsikMini } from './EsikAyari.jsx'
import { useEsikAyari } from './useEsikAyari.js'
import CiftTablosu from './CiftTablosu.jsx'
import SinyalGrafigi from './SinyalGrafigi.jsx'
import PerspektifSecici from './PerspektifSecici.jsx'
import KalibrasyonSihirbazi from './KalibrasyonSihirbazi.jsx'
import KartSagligi from './KartSagligi.jsx'
import KartKalibrasyonu from './KartKalibrasyonu.jsx'
import SayfaBasligi from '../../components/SayfaBasligi.jsx'
import './KurulumEkrani.css'

const BASLIK = { baslik: 'Grafik', alt: 'Yan yana duran kart çiftlerinin sinyali, eşik çizgisiyle birlikte.' }

// Grafik ve çift tablosu canlıdır (Muhittin, 2026-10-08): kalibrasyonda kart oynatılınca sonuç hemen görünsün.
export default function KurulumEkrani() {
  // Canlı veri uygulamanın tek bağlantısından; bu ekran açıkken bağlantı sinyal geçmişini de ister (App: grafik).
  const { durum, baglandi, hata, baglanti } = useCanli() ?? { durum: null, baglandi: false, hata: null, baglanti: null }
  const [perspektif, setPerspektif] = useKalici('kurulum.perspektif', null) // seçili kişinin kart no'su; yenilemede korunur
  const [hepsi, setHepsi] = useState(false) // varsayılan yalnız 1 dk+ birlikte sayılan çiftler
  const esikAyar = useEsikAyari(durum?.threshold, (v) => baglanti?.esikGonder(v))
  const apiRef = useRef(null)
  if (apiRef.current === null) apiRef.current = new KurulumApi()
  const { kartlar } = useKartlar(apiRef.current)

  // Araç satırı + grafik kartı birlikte tam ekrana açılır (kalibrasyonda laptop ya da salon ekranı).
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
            <EsikMini ayar={esikAyar} />
          </div>
          <SinyalGrafigi veri={veri} hepsi={hepsi} esik={esikAyar.gosterilen ?? durum.threshold}
            pencere={durum.chartSeconds} kisiId={perspektif} tamEkran={tamEkran} />
        </div>
      </section>

      <div className="kurulum-araclar-bas">
        <h2>Kurulum araçları</h2>
        <p>Eşik, çiftlerin ayrıntısı, kalibrasyon ve kart sağlığı.</p>
      </div>

      <div className="kurulum-govde">
        <div className="kurulum-ana">
          <section className="kurulum-kutu" aria-labelledby="k-ciftler" data-test="kutu-ciftler">
            <h2 id="k-ciftler" className="kurulum-baslik">Çiftler <span className="kartsec-sayi">{ciftSayisi(durum.signals, perspektif)}</span></h2>
            <p className="kurulum-not" data-test="tablo-canli">Tablo canlı güncellenir (saniyede iki kez). Bir kişiye odaklanmak için adına tıklayın.</p>
            <CiftTablosu signals={durum.signals} people={durum.people} kisiId={perspektif} onKisiSec={setPerspektif} />
          </section>
        </div>
        <div className="kurulum-yan">
          <section className="kurulum-kutu" data-test="kutu-esik">
            <EsikAyari ayar={esikAyar} signals={durum.signals} />
          </section>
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

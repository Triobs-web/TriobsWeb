// Organizatör canlı panosu — üst düzey ekran. Tek görünüm (Şevval, 16.12.2026): etkinlik kartı, takip listesi
// (kişi ekleme, şu an birlikte olanların figür kutusu, tablo) ve altta özet sayılar.
// Eski "Bütün salon" sayfası (kişi listesi, grup süzgeci, bildirim paneli, "Tam ekran") kaldırıldı: bütün salon
// "Büyük görünüm"le tam ekran sayfada açılır (?clean=1, screens/Sunum); bildirimler üst menüdeki zilde.
import { useCallback, useEffect, useState } from 'react'
import { useCanli } from '../../api/CanliVeri.jsx'
import { useKalici } from '../../api/useKalici.js'
import { useDemo } from '../../api/useDemo.js'
import { demoVarMi, adresTemizle } from '../../api/http.js'
import { ornekTakip, takipAnahtari } from '../../api/takip.js'
import { KURULUM_ADRESI, sunumAdresi } from '../../api/useRota.js'
import { veriCanli, beklemeMetni } from '../../api/durum.js'
import { apiModuMu } from '../../api/oturum.js'
import { useOturum } from '../Giris/OturumKapisi.jsx'
import HataBantlari from '../../components/HataBantlari.jsx'
import EtkinlikKarti from './EtkinlikKarti.jsx'
import TakipListesi from './TakipListesi.jsx'
import AltSerit from './AltSerit.jsx'
import DetayPaneli from './DetayPaneli.jsx'
import UyariPenceresi from './UyariPenceresi.jsx'
import './PanoEkrani.css'

// Canlı bağlantı kurulmamışsa (olmaması gerekir: Pano yalnız bağlantılı rollerde açılır) boş bekleme hâli.
const CANLI_YOK = { durum: null, baglandi: false, hata: null, baglanti: null, vurgulanan: [], setVurgulanan: () => {} }
// Deneme sunucusu mu (yalnız mock GET /api/demo'yu sağlar; gerçek sunucuda 404)? Kart Ver ile aynı adrese sorulur.
const DEMO_SORUSU = { demoVarMi: () => demoVarMi(adresTemizle()) }

export default function PanoEkrani() {
  // Canlı veri uygulamada tek bağlantıdan gelir (CanliVeri); vurgulanan kişiler de orada (zildeki bildirime ya da
  // açılır uyarıdaki "Kişileri göster"e tıklayınca figür kutusunda ve tabloda parlarlar).
  const { durum, baglandi, hata, baglanti, vurgulanan, setVurgulanan } = useCanli() ?? CANLI_YOK
  // Figüre ya da tablo satırına tıklayınca açılan detay paneli (tek panel).
  const [seciliId, setSeciliId] = useState(null)
  // Takip edilenler etkinlik başına tarayıcıda saklanır; Büyük görünüm (tam ekran sayfa) aynı listeyi okur.
  const oturum = useOturum()
  const etkinlikId = oturum?.etkinlik?.id
  const [takip, setTakip] = useKalici(takipAnahtari(etkinlikId), [])
  // Deneme sunucusunda liste ilk açılışta örnek kişilerle dolar: canlı tablo kimse eklenmeden görülsün (Şevval
  // isteği, 14.12.2026). Etkinlik başına bir kez yapılır; liste sonra boşaltılırsa yeniden doldurulmaz.
  const demo = useDemo(DEMO_SORUSU)
  const [ornekKondu, setOrnekKondu] = useKalici(`pano.takip.ornek.${etkinlikId ?? 'yerel'}`, false)

  useEffect(() => {
    if (!demo || ornekKondu || !durum) return
    if (takip.length === 0) {
      const ornek = ornekTakip(durum.people, durum.live)
      if (ornek.length === 0) return // kişiler henüz gelmedi: sonraki tikte yeniden denenir
      setTakip(ornek)
    }
    setOrnekKondu(true)
  }, [demo, ornekKondu, durum, takip.length, setTakip, setOrnekKondu])

  // Parıltı 3 sn sonra kendiliğinden söner (brief §7 tıkla-vurgula, sakin).
  useEffect(() => {
    if (vurgulanan.length === 0) return
    const zaman = setTimeout(() => setVurgulanan([]), 3000)
    return () => clearTimeout(zaman)
  }, [vurgulanan, setVurgulanan])

  // Kararlı referans: aynı kişiye yeniden tıklayınca panel kapanır.
  const kisiSec = useCallback((id) => {
    setSeciliId((onceki) => (onceki === id ? null : id))
  }, [])

  // Eşik rozeti → Grafik sayfası (eşik ayarı, Faz 3).
  const esikAc = useCallback(() => { window.location.hash = KURULUM_ADRESI }, [])

  const seciliKisi = durum?.people.find((k) => k.id === seciliId)

  if (!durum) {
    return (
      <main className="pano pano--bos">
        <p className="bilgi">
          {beklemeMetni(hata)}
        </p>
      </main>
    )
  }

  function sifirlaIste() {
    // Yıkıcı işlem: brief §5, tüm süre/geçmiş/bildirim silinir → önce onay.
    const onay = window.confirm(
      'Tüm süreler, geçmiş ve bildirimler sıfırlanacak. Emin misiniz?',
    )
    if (onay) baglanti.sifirla()
  }

  return (
    <div className={`pano ${veriCanli(durum, baglandi) ? '' : 'pano--soluk'}`}>
      <HataBantlari durum={durum} baglandi={baglandi} hata={hata} />
      <UyariPenceresi alerts={durum.alerts} people={durum.people} onGoster={setVurgulanan} />
      <EtkinlikKarti durum={durum} onEsikTikla={esikAc} onSifirla={apiModuMu() ? undefined : sifirlaIste} />

      <TakipListesi people={durum.people} live={durum.live} takip={takip} onTakip={setTakip}
        onKisiSec={kisiSec} vurgulanan={vurgulanan} buyukGorunumAdresi={sunumAdresi()} />

      <footer className="pano-alt" data-bolge="alt">
        <AltSerit durum={durum} />
      </footer>

      {seciliKisi && <DetayPaneli kisi={seciliKisi} durum={durum} onKapat={() => setSeciliId(null)} />}
    </div>
  )
}

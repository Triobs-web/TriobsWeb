// Karşılama masası (brief §6), tek sayfa (tasarım tuvali "Kart ver"): solda kişi listesi, sağda Kişi ekle / Kart ver
// paneli (KartMasasi) ve son atamayı geri alma (§6 "Yanlış atama düzeltme"). "Kart iadesi" ve "Uyarılar" kipleri
// kaldırıldı (Şevval kararı, 14.12.2026): sayfa yalnız kart vermek içindir. Kart duyulmadı / kayıp kart uyarısı da yok
// (Şevval, 20.12.2026: böyle bir özellik henüz yok). Sunucuyla masaApi üzerinden konuşulur.
import { useCallback, useEffect, useRef, useState } from 'react'
import { MasaApi } from '../../api/masaApi.js'
import { useKartlar } from '../../api/useKartlar.js'
import { rotaKart, rotaParametresi, kartVerAdresi } from '../../api/useRota.js'
import { geriAlinabilir, GERI_AL_DK } from '../../api/masaYardim.js'
import KartMasasi from './KartMasasi.jsx'
import SayfaBasligi from '../../components/SayfaBasligi.jsx'
import '../../components/HataBantlari.css'
import './KartVerEkrani.css'

const BOS_PANEL = { tur: 'ekle', acik: false, surum: 0 }

export default function KartVerEkrani() {
  const apiRef = useRef(null)
  if (apiRef.current === null) apiRef.current = new MasaApi()
  const api = apiRef.current

  const [katilimcilar, setKatilimcilar] = useState(null)
  const [sonAtama, setSonAtama] = useState(null) // { ad, kart, eskiKart, yeni, zaman } — geri alınabilir
  const [geriAliniyor, setGeriAliniyor] = useState(false)
  const [bilgi, setBilgi] = useState(null)       // kısa sonuç mesajı (ekleme / geri al / düzenleme)
  // Sağdaki panel (dar ekranda alttan açılan pencere): Kişi ekle · Kart ver · düzenle · CSV.
  const [panel, setPanel] = useState(BOS_PANEL)
  // Panodaki "Kişi ata"dan gelindiyse kart baştan bellidir: kişi seçilince numara hazır gelir.
  const [hedefKart, setHedefKart] = useState(() => rotaKart(window.location.hash))
  // Kişi ayrıntı panelinden kısayol (brief §7): ?degistir=N — kişiler yüklenince panel o kişiyle açılır.
  const [kisayol, setKisayol] = useState(() => rotaParametresi(window.location.hash, 'degistir'))

  const { kartlar, hata: kartHatasi } = useKartlar(api)
  const [kisiHatasi, setKisiHatasi] = useState(false)

  const panelAc = useCallback((p) => setPanel((o) => ({ acik: true, ...p, surum: o.surum + 1 })), [])
  // Olay nesnesiyle de çağrılır (örtüye tıklama): yalnız 'arama' odağı anlamlıdır.
  const panelKapat = useCallback((odak) => setPanel((o) => ({
    ...BOS_PANEL, surum: o.surum + 1, odak: odak === 'arama' ? 'arama' : undefined,
  })), [])

  // Yükleme başarısızsa son liste KORUNUR (boş liste "kayıt yok" sanılıp aynı kişi ikinci kez
  // eklenmesin); bant gösterilir ve birkaç saniyede bir yeniden denenir (brief §11).
  const yukle = useCallback(() => api.kisileriGetir()
    .then((l) => { setKatilimcilar(l); setKisiHatasi(false) })
    .catch(() => setKisiHatasi(true)), [api])
  useEffect(() => { yukle() }, [yukle])
  useEffect(() => {
    if (!kisiHatasi) return
    const z = setInterval(yukle, 3000)
    return () => clearInterval(z)
  }, [kisiHatasi, yukle])
  const kopuk = kisiHatasi || kartHatasi

  // Son atama brief §6 gereği "birkaç dakika" geri alınabilir; süre dolunca not kalkar.
  useEffect(() => {
    if (!sonAtama) return
    const z = setTimeout(() => setSonAtama(null), GERI_AL_DK * 60_000)
    return () => clearTimeout(z)
  }, [sonAtama])

  useEffect(() => {
    if (!bilgi) return
    const z = setTimeout(() => setBilgi(null), 5000)
    return () => clearTimeout(z)
  }, [bilgi])

  // Kart verildi → panel "Kişi ekle"ye döner, imleç aramaya (hedef <15 sn/kişi).
  function atandi(atama) {
    setSonAtama({ ...atama, zaman: Date.now() })
    setBilgi(null)
    panelKapat('arama')
    yukle()
  }

  function eklendi(kisi) {
    setBilgi(`${kisi.ad} listeye eklendi; kart bekliyor.`)
    panelKapat('arama')
    yukle()
  }

  async function geriAl() {
    // Sekme arka plandayken zamanlayıcı gecikebilir; pencere tıklamada da denetlenir.
    if (!geriAlinabilir(sonAtama) || geriAliniyor) { setSonAtama(null); return }
    setGeriAliniyor(true)
    try {
      await api.iade(sonAtama.kart, { ayrildi: false }) // yanlış atama: kişi ayrılmadı, kart bekliyor
      // Kart değişiminde eski kart geri verilmez (bırakılmıştı); kişi kartsız kalır.
      const ek = sonAtama.eskiKart ? ` ${sonAtama.ad} şu an kartsız.` : ''
      setBilgi(`Geri alındı: ${sonAtama.ad} → Kart ${sonAtama.kart} ataması kaldırıldı, kart boşta.${ek}`)
      setSonAtama(null)
      yukle()
    } catch {
      setBilgi('Geri alınamadı: sunucuya ulaşılamıyor. Tekrar deneyin.')
    } finally {
      setGeriAliniyor(false)
    }
  }

  useEffect(() => {
    if (!kisayol || !katilimcilar) return
    const sahip = katilimcilar.find((k) => k.atananKart === kisayol)
    window.history.replaceState(null, '', kartVerAdresi(null))
    setKisayol(null)
    if (!sahip) { setBilgi(`Kart ${kisayol} şu an kimseye atanmış değil.`); return }
    panelAc({ tur: 'ver', kisi: sahip })
  }, [kisayol, katilimcilar, panelAc])

  const hedefKartiBirak = useCallback(() => {
    setHedefKart(null)
    window.history.replaceState(null, '', kartVerAdresi(null))
  }, [])

  return (
    <main className={`sayfa kartver ${kopuk ? 'kartver--soluk' : ''}`}>
      {kopuk && (
        <div className="hata-bantlari">
          <p className="hata-bant" role="status" data-test="bant-baglanti">
            <span aria-hidden="true">⚠</span>
            Sunucuya bağlanılamıyor, yeniden deneniyor… <span className="hata-bant-not">
              {katilimcilar ? 'son liste gösteriliyor; atama yapılamaz' : 'kişi listesi alınamadı'}</span>
          </p>
        </div>
      )}
      <SayfaBasligi baslik="Kart ver" alt="Kişiyi listeden seçip kart numarasını yazın; listede yoksa ekleyin." />

      <div className="kartver-alan">
        {bilgi && <p className="kartver-bilgi" role="status" data-test="bilgi">{bilgi}</p>}

        <KartMasasi
          api={api} katilimcilar={katilimcilar} kartlar={kartlar}
          kopuk={kopuk} panel={panel} onPanelAc={panelAc} onPanelKapat={panelKapat}
          hedefKart={hedefKart} onHedefBirak={hedefKartiBirak}
          sonAtama={sonAtama} geriAliniyor={geriAliniyor} onGeriAl={geriAl}
          onAtandi={atandi} onEklendi={eklendi} onYenile={yukle}
          onDuzenlendi={(k) => setBilgi(`${k.ad} bilgileri güncellendi.`)}
        />
      </div>
    </main>
  )
}

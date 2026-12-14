// Karşılama masası (brief §6), tek sayfa (tasarım tuvali "Kart ver"): solda kişi listesi, sağda Kişi ekle / Kart ver
// paneli (KartMasasi). Ayrıca kart iadesi, uyarı kuralları ve son atamayı geri alma (§6 "Yanlış atama düzeltme").
// Kayıp kart uyarısı (2.13) ve masadaki boş kartlar /api/cards yoklamasından beslenir. Sunucuyla masaApi üzerinden konuşulur.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MasaApi } from '../../api/masaApi.js'
import { useKartlar } from '../../api/useKartlar.js'
import { useKalici } from '../../api/useKalici.js'
import { rotaKart, rotaParametresi, kartVerAdresi } from '../../api/useRota.js'
import { geriAlinabilir, GERI_AL_DK, kayipKartlar } from '../../api/masaYardim.js'
import { apiModuMu, kullanici } from '../../api/oturum.js'
import KartMasasi from './KartMasasi.jsx'
import IadePaneli from './IadePaneli.jsx'
import BostakiKartlar from './BostakiKartlar.jsx'
import KuralPaneli from './KuralPaneli.jsx'
import { KayipUyarilari } from './KayipKartlar.jsx'
import SayfaBasligi from '../../components/SayfaBasligi.jsx'
import '../../components/HataBantlari.css'
import './KartVerEkrani.css'

const MODLAR = [
  { deger: 'ver', etiket: 'Kart ver' },
  { deger: 'iade', etiket: 'Kart iadesi' },
  { deger: 'uyari', etiket: 'Uyarılar' },
]
const BASLIKLAR = {
  ver: { baslik: 'Kart ver', alt: 'Kişiyi listeden seçip kart numarasını yazın; listede yoksa ekleyin.' },
  iade: { baslik: 'Kart iadesi', alt: 'Ayrılan kişiden kartı geri alın.' },
  uyari: { baslik: 'Uyarı kuralları', alt: 'Bu etkinlik için: kimler yan yana gelince ya da uzun görüşünce Pano uyarsın.' },
}
const BOS_PANEL = { tur: 'ekle', acik: false, surum: 0 }

export default function KartVerEkrani() {
  const apiRef = useRef(null)
  if (apiRef.current === null) apiRef.current = new MasaApi()
  const api = apiRef.current

  const [kayitliMod, setMod] = useKalici('masa.mod', 'ver') // 'ver' | 'iade' | 'uyari' — yenilemede korunur (brief §11)
  // Uyarı kuralları görevliye kapalı (API'de /api/rules görevliye 403): kip ve geçişi gösterilmez;
  // depoda 'uyari' kalmışsa (aynı tablette organizatör açmıştı) Kart ver açılır.
  const kurallarAcik = !(apiModuMu() && kullanici()?.rol === 'gorevli')
  const mod = !kurallarAcik && kayitliMod === 'uyari' ? 'ver' : kayitliMod
  const [katilimcilar, setKatilimcilar] = useState(null)
  const [sonAtama, setSonAtama] = useState(null) // { ad, kart, eskiKart, yeni, zaman } — geri alınabilir
  const [geriAliniyor, setGeriAliniyor] = useState(false)
  const [bilgi, setBilgi] = useState(null)       // kısa sonuç mesajı (iade / geri al / düzenleme)
  const [kontrolEdildi, setKontrolEdildi] = useState(() => new Set()) // kart no: kontrol edildi, sinyal bekleniyor
  // Sağdaki panel (dar ekranda alttan açılan pencere): Kişi ekle · Kart ver · düzenle · CSV · Kartı kontrol et.
  const [panel, setPanel] = useState(BOS_PANEL)
  // Panodaki "Kişi ata"dan gelindiyse kart baştan bellidir: kişi seçilince numara hazır gelir.
  const [hedefKart, setHedefKart] = useState(() => rotaKart(window.location.hash))
  // Kişi ayrıntı panelinden kısayol (brief §7): ?degistir=N / ?iade=N — kişiler yüklenince uygulanır.
  const [kisayol, setKisayol] = useState(() => {
    const h = window.location.hash
    const degistir = rotaParametresi(h, 'degistir'), iade = rotaParametresi(h, 'iade')
    return degistir ? { islem: 'degistir', kart: degistir } : iade ? { islem: 'iade', kart: iade } : null
  })
  const [iadeKart, setIadeKart] = useState(null)

  const { kartlar, hata: kartHatasi } = useKartlar(api)
  const [kisiHatasi, setKisiHatasi] = useState(false)
  const kayiplar = useMemo(
    () => (kartlar && katilimcilar ? kayipKartlar(kartlar, katilimcilar) : []),
    [kartlar, katilimcilar],
  )

  const panelAc = useCallback((p) => setPanel((o) => ({ acik: true, ...p, surum: o.surum + 1 })), [])
  // Olay nesnesiyle de çağrılır (örtüye tıklama): yalnız 'arama' odağı anlamlıdır.
  const panelKapat = useCallback((odak) => setPanel((o) => ({
    ...BOS_PANEL, surum: o.surum + 1, odak: odak === 'arama' ? 'arama' : undefined,
  })), [])

  // Sinyali geri gelen kartın "kontrol edildi" işareti düşer (tekrar susarsa yeniden uyarır).
  const kayipAnahtar = kayiplar.map((k) => k.kart).join(',')
  useEffect(() => {
    const hala = new Set(kayipAnahtar ? kayipAnahtar.split(',') : [])
    setKontrolEdildi((onceki) => {
      const kalan = [...onceki].filter((k) => hala.has(k))
      return kalan.length === onceki.size ? onceki : new Set(kalan)
    })
  }, [kayipAnahtar])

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

  function iadeAlindi({ ad, kart }) {
    setBilgi(`Kart ${kart} iade alındı. ${ad} panodan düştü; süreleri raporda kalır.`)
    // İade edilen kart son atamaysa artık geri alınacak bir şey yok.
    setSonAtama((s) => (s && s.kart === kart ? null : s))
    yukle()
  }

  useEffect(() => {
    if (!kisayol || !katilimcilar) return
    const sahip = katilimcilar.find((k) => k.atananKart === kisayol.kart)
    window.history.replaceState(null, '', kartVerAdresi(null))
    setKisayol(null)
    if (!sahip) { setBilgi(`Kart ${kisayol.kart} şu an kimseye atanmış değil.`); return }
    if (kisayol.islem === 'degistir') {
      setMod('ver'); panelAc({ tur: 'ver', kisi: sahip })
    } else {
      setMod('iade'); setIadeKart(kisayol.kart)
    }
  }, [kisayol, katilimcilar, setMod, panelAc])

  const hedefKartiBirak = useCallback(() => {
    setHedefKart(null)
    window.history.replaceState(null, '', kartVerAdresi(null))
  }, [])

  function modDegistir(yeni) {
    if (yeni === mod) return // seçili düğmeye tekrar basmak yarım işi silmesin
    setMod(yeni)
    setIadeKart(null)
    panelKapat()
    if (hedefKart) hedefKartiBirak()
  }

  // Kayıp kart uyarısındaki "Kontrol et" → Kart ver sayfasında panel "Kartı kontrol et" olur.
  function kontrolAc(kayip) {
    if (mod !== 'ver') { setMod('ver'); setIadeKart(null) }
    panelAc({ tur: 'kontrol', kayip })
  }

  function kartKontrolEdildi({ kisi, kart }) {
    setKontrolEdildi((onceki) => new Set(onceki).add(kart))
    panelKapat()
    setBilgi(`Kart ${kart} (${kisi.ad}): kontrol edildi. Sinyal gelince uyarı kendiliğinden kalkar.`)
  }

  // Kart değiştirildi → panel bu kişiyle "Kartı değiştir" olarak açılır (kart değişimi, 2.11).
  function kartDegistirildi({ kisi }) {
    panelAc({ tur: 'ver', kisi })
  }

  const { baslik, alt } = BASLIKLAR[mod] ?? BASLIKLAR.ver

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
      <SayfaBasligi baslik={baslik} alt={alt} />

      <div className="kartver-alan">
        <div className="kartver-ust">
          <div className="bolmeli" role="group" aria-label="İşlem">
            {MODLAR.filter((m) => m.deger !== 'uyari' || kurallarAcik).map((m) => (
              <button key={m.deger} type="button" className="bolmeli-dugme" aria-pressed={mod === m.deger}
                onClick={() => modDegistir(m.deger)} data-test={`mod-${m.deger}`}>
                {m.etiket}
              </button>
            ))}
          </div>
        </div>

        {bilgi && <p className="kartver-bilgi" role="status" data-test="bilgi">{bilgi}</p>}

        {mod !== 'uyari' && <KayipUyarilari kayiplar={kayiplar} kontrolEdildi={kontrolEdildi} onKontrol={kontrolAc} />}

        {mod === 'ver' && (
          <KartMasasi
            api={api} katilimcilar={katilimcilar} kartlar={kartlar} kayiplar={kayiplar} kontrolEdildi={kontrolEdildi}
            kopuk={kopuk} panel={panel} onPanelAc={panelAc} onPanelKapat={panelKapat}
            hedefKart={hedefKart} onHedefBirak={hedefKartiBirak}
            sonAtama={sonAtama} geriAliniyor={geriAliniyor} onGeriAl={geriAl}
            onAtandi={atandi} onEklendi={eklendi} onYenile={yukle}
            onDuzenlendi={(k) => setBilgi(`${k.ad} bilgileri güncellendi.`)}
            onKontrolEdildi={kartKontrolEdildi} onKartDegisti={kartDegistirildi}
          />
        )}

        {mod === 'iade' && (
          <>
            <section className="kart kartver-govde" aria-label="Kart iadesi" data-test="kartver-govde">
              <IadePaneli key={iadeKart ?? 'liste'} api={api} katilimcilar={katilimcilar} baslangicKart={iadeKart} onIade={iadeAlindi} />
            </section>
            <BostakiKartlar kartlar={kartlar} />
          </>
        )}

        {mod === 'uyari' && (
          <section className="kart kartver-govde" aria-label="Uyarı kuralları" data-test="kartver-govde">
            <KuralPaneli api={api} katilimcilar={katilimcilar} />
          </section>
        )}
      </div>
    </main>
  )
}

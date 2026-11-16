// Giriş kapısı (spec §10-4): giriş → (gerekirse) şifre değiştir → etkinlik seç → adresAyarla(...).
// API modu kapalıyken (VITE_API_KOK yok: eski pano.py / mock yolu) çocukları aynen döndürür.
//
// - Kalıcı oturum varsa giriş ekranı atlanır; sifreDegistirmeli depoda tutulmaz, her açılışta GET /v1/me sorulur.
//   Şifre adımı adresAyarla'dan önce: o jetonla panel uçları 403 verirdi.
// - Kayıtlı etkinlik (yk.etkinlik = {kullaniciId, etkinlikId}) GET /v1/etkinlikler ile denetlenir; silinmiş,
//   arşivli, bitmiş ya da başka kullanıcınınsa silinir ve seçici açılır. Sunum modunda (?clean=1) da aynı kapı.
// - Çocuklar key={etkinlikId} ile kurulur: etkinlik değişince ekranlar (ve bağlantıları) baştan kurulur.
// - Oturum biterse (401, çıkış, başka sekmede çıkış) giriş ekranına dönülür.
// - Organizatör/admin etkinlik seçmeden Yönetim'e girebilir (seçicideki "Yönetim" düğmesi ya da #/yonetim adresi):
//   etkinliği olmayan yeni organizatör ilk etkinliğini, yeni sunucudaki admin ilk organizasyonu açar. Bu aşamada
//   ('yonetim') panel hiçbir etkinliğe bağlanmaz, bağlamda etkinlik null ve etkinliksiz true; menü yalnız Yönetim.
import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { apiKoku, apiModuMu, cikisYap, kullanici, oturumDinle, yetkiliFetch } from '../../api/oturum.js'
import { adresAyarla } from '../../api/client.js'
import { kapiAsamasi, secilebilirEtkinlikler, yonetimeGirebilir } from '../../api/rolMenusu.js'
import { rotaAdi, sunumModuMu, YONETIM_ADRESI } from '../../api/useRota.js'
import GirisEkrani from './GirisEkrani.jsx'
import SifreDegistirEkrani from './SifreDegistirEkrani.jsx'
import EtkinlikSecici from './EtkinlikSecici.jsx'
import '../KartVer/KartVerEkrani.css'

const ETKINLIK_ANAHTARI = 'yk.etkinlik'
const OTURUM_ANAHTARI = 'yk.oturum'

// {kullanici (GET /v1/me), etkinlik, etkinliksiz, etkinlikDegistir, cikis} — API modu kapalıyken null.
const OturumBaglami = createContext(null)
export const useOturum = () => useContext(OturumBaglami)

function kayitOku() {
  try {
    const ham = globalThis.localStorage.getItem(ETKINLIK_ANAHTARI)
    return ham ? JSON.parse(ham) : null
  } catch {
    return null
  }
}
function kayitYaz(kayit) {
  try { globalThis.localStorage.setItem(ETKINLIK_ANAHTARI, JSON.stringify(kayit)) } catch { /* depo yok */ }
}
function kayitSil() {
  try { globalThis.localStorage.removeItem(ETKINLIK_ANAHTARI) } catch { /* depo yok */ }
}

async function jsonAl(yol) {
  const yanit = await yetkiliFetch(`${apiKoku()}${yol}`)
  if (!yanit.ok) {
    const hata = new Error(`sunucu ${yanit.status}`)
    hata.durum = yanit.status
    throw hata
  }
  return yanit.json()
}

export default function OturumKapisi({ children }) {
  if (!apiModuMu()) return children
  return <Kapi>{children}</Kapi>
}

function Kapi({ children }) {
  // asama: 'yukleniyor' | 'giris' | 'sifre' | 'secim' | 'yonetim' (etkinliksiz Yönetim) | 'hazir' | 'hata'
  const [durum, setDurum] = useState(() => ({ asama: kullanici() ? 'yukleniyor' : 'giris' }))
  const asamaRef = useRef(durum.asama)
  const nesilRef = useRef(0) // her denetimde artar: eski denetimin geç gelen sonucu atılır
  const durumYaz = useCallback((yeni) => { asamaRef.current = yeni.asama; setDurum(yeni) }, [])
  const benRef = useRef(null)
  benRef.current = durum.ben ?? null

  const girisGoster = useCallback(() => {
    nesilRef.current++
    adresAyarla('')
    durumYaz({ asama: 'giris' })
  }, [durumYaz])

  // secenek.secim: Yönetim adresinde olunsa da seçiciyi aç ("Etkinlik değiştir/seç", "Listeyi yenile").
  // (Düğme olayıyla çağrılırsa olay nesnesi secim taşımaz: false.)
  const denetle = useCallback(async (secenek) => {
    const secim = secenek?.secim === true
    const nesil = ++nesilRef.current
    if (!kullanici()) { girisGoster(); return }
    adresAyarla('')
    durumYaz({ asama: 'yukleniyor' })
    try {
      const ben = await jsonAl('/v1/me')
      if (nesil !== nesilRef.current) return
      if (ben.sifreDegistirmeli) { durumYaz({ asama: 'sifre', ben }); return }
      const liste = await jsonAl('/v1/etkinlikler')
      if (nesil !== nesilRef.current) return
      const kayit = kayitOku()
      const yonetim = !secim && !sunumModuMu(window.location.search) && rotaAdi(window.location.hash) === 'yonetim'
      const asama = kapiAsamasi(ben, liste, kayit, { yonetim })
      if (asama === 'hazir') {
        adresAyarla(`${apiKoku()}/v1/etkinlikler/${encodeURIComponent(kayit.etkinlikId)}`)
        durumYaz({ asama, ben, liste, etkinlikId: kayit.etkinlikId })
      } else {
        if (kayit) kayitSil() // silinmiş / arşivli / bitmiş / başka kullanıcının seçimi
        durumYaz({ asama, ben, liste })
      }
    } catch (hata) {
      if (nesil !== nesilRef.current) return
      if (!kullanici()) { girisGoster(); return } // 401: oturum bitti
      durumYaz({ asama: 'hata', hata })
    }
  }, [durumYaz, girisGoster])

  useEffect(() => {
    if (asamaRef.current === 'yukleniyor') denetle()
    const birak = oturumDinle((d) => {
      if (d === 'bitti') girisGoster()
      else if (asamaRef.current === 'giris') denetle() // giriş yapıldı (bu ya da başka sekmede)
    })
    // Başka sekmede başka hesapla girildiyse bu sekme de o hesabın kapısından geçer.
    const depo = (olay) => {
      if (olay.key !== null && olay.key !== OTURUM_ANAHTARI) return
      const simdiki = kullanici()
      if (simdiki && asamaRef.current !== 'giris' && simdiki.id !== benRef.current?.id) denetle()
    }
    window.addEventListener('storage', depo)
    return () => { birak(); window.removeEventListener('storage', depo); nesilRef.current++ }
  }, [denetle, girisGoster])

  // Çıkış bildirimi giriş ekranını zaten açar; oturum hiç açık sayılmadıysa diye bir kez daha.
  const cikis = useCallback(() => { cikisYap().finally(girisGoster) }, [girisGoster])
  const etkinlikDegistir = useCallback(() => { kayitSil(); denetle({ secim: true }) }, [denetle])
  const secimYenile = useCallback(() => denetle({ secim: true }), [denetle])
  // Seçiciden etkinliksiz Yönetim'e (organizatör/admin).
  const yonetimeGec = useCallback(() => {
    adresAyarla('')
    if (rotaAdi(window.location.hash) !== 'yonetim') window.location.hash = YONETIM_ADRESI
    durumYaz({ ...durum, asama: 'yonetim', etkinlikId: null })
  }, [durum, durumYaz])
  const sec = useCallback((etkinlikId) => {
    const ben = durum.ben
    kayitYaz({ kullaniciId: ben.id, etkinlikId })
    adresAyarla(`${apiKoku()}/v1/etkinlikler/${encodeURIComponent(etkinlikId)}`)
    durumYaz({ ...durum, asama: 'hazir', etkinlikId })
  }, [durum, durumYaz])

  const etkinliksiz = durum.asama === 'yonetim'
  const etkinlik = etkinliksiz ? null : durum.liste?.find((e) => e.id === durum.etkinlikId) ?? null
  const baglam = { kullanici: durum.ben ?? null, etkinlik, etkinliksiz, etkinlikDegistir, cikis }
  const yonetimDugmesi = yonetimeGirebilir(durum.ben?.rol, { sunum: sunumModuMu(window.location.search) })

  switch (durum.asama) {
    case 'giris':
      return <GirisEkrani />
    case 'sifre':
      return <SifreDegistirEkrani onTamam={denetle} onCikis={cikis} />
    case 'secim':
      return <EtkinlikSecici liste={secilebilirEtkinlikler(durum.liste, durum.ben?.rol)} kullanici={durum.ben}
        onSec={sec} onYenile={secimYenile} onCikis={cikis} onYonetim={yonetimDugmesi ? yonetimeGec : undefined} />
    case 'hata':
      return (
        <main className="kartver" data-test="kapi-hata">
          <p className="kartsec-uyari" role="alert">
            {durum.hata?.durum ? `Sunucu isteği reddetti (${durum.hata.durum}).` : 'Sunucuya bağlanılamıyor.'}
          </p>
          <div className="kisisec-form-dugmeler">
            <button type="button" className="kartver-geri" onClick={cikis}>Çıkış</button>
            <button type="button" className="kartver-geri" onClick={denetle}>Yeniden dene</button>
          </div>
        </main>
      )
    case 'yonetim':
      return (
        <OturumBaglami.Provider value={baglam}>
          <Fragment key="etkinliksiz-yonetim">{children}</Fragment>
        </OturumBaglami.Provider>
      )
    case 'hazir':
      return (
        <OturumBaglami.Provider value={baglam}>
          <Fragment key={durum.etkinlikId}>{children}</Fragment>
        </OturumBaglami.Provider>
      )
    default:
      return <main className="kartver"><p className="kartver-iskele">Yükleniyor…</p></main>
  }
}

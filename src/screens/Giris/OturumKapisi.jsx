// Giriş kapısı (spec §10-4): giriş → (gerekirse) şifre değiştir → etkinlik seç → adresAyarla(...).
// API modu kapalıyken (VITE_API_KOK yok: eski pano.py / mock yolu) çocukları aynen döndürür.
//
// - Kalıcı oturum varsa giriş ekranı atlanır; sifreDegistirmeli depoda tutulmaz, her açılışta GET /v1/me sorulur.
//   Şifre adımı adresAyarla'dan önce: o jetonla panel uçları 403 verirdi.
// - Kayıtlı etkinlik (yk.etkinlik = {kullaniciId, etkinlikId}) GET /v1/etkinlikler ile denetlenir; silinmiş,
//   arşivli, bitmiş ya da başka kullanıcınınsa silinir ve seçici açılır. Sunum modunda (?clean=1) da aynı kapı.
// - Kayıtlı geçerli etkinlik yoksa ve şu an tek bir etkinlik sürüyorsa seçici sorulmadan o açılır (mobildeki gibi,
//   21.12.2026). Kullanıcı "Etkinliği değiştir" ile listeye kendi döndüyse (ya da seçicide "Listeyi yenile"ye bastıysa)
//   açılmaz; çıkış yapıp yeniden girince yine açılır.
// - Çocuklar key={etkinlikId} ile kurulur: etkinlik değişince ekranlar (ve bağlantıları) baştan kurulur.
// - Oturum biterse (401, çıkış, başka sekmede çıkış) giriş ekranına dönülür.
// - Şifre hesap menüsünden de değiştirilir (mobil uygulamadaki Hesap gibi, 21.12.2026): aynı ekran "Vazgeç"le açılır;
//   değişince kapı baştan denetlenir ve kayıtlı etkinlik yeniden açılır.
// - Yönetim paneli bu sitede yok (Şevval kararı, 20.12.2026: kullanıcının göreceği site); etkinlikler ve kullanıcılar
//   başka yerden yönetilir.
import { createContext, Fragment, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { apiKoku, apiModuMu, cikisYap, kullanici, oturumDinle, yetkiliFetch } from '../../api/oturum.js'
import { adresAyarla } from '../../api/client.js'
import { kapiAsamasi, kendiligindenAcilacak, secilebilirEtkinlikler } from '../../api/rolMenusu.js'
import GirisEkrani from './GirisEkrani.jsx'
import SifreDegistirEkrani from './SifreDegistirEkrani.jsx'
import EtkinlikSecici from './EtkinlikSecici.jsx'
import '../KartVer/KartVerEkrani.css'

const ETKINLIK_ANAHTARI = 'yk.etkinlik'
const OTURUM_ANAHTARI = 'yk.oturum'

// {kullanici (GET /v1/me), etkinlik, etkinlikDegistir, sifreDegistir, cikis} — API modu kapalıyken null.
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
  // asama: 'yukleniyor' | 'giris' | 'sifre' | 'secim' | 'hazir' | 'hata'
  const [durum, setDurum] = useState(() => ({ asama: kullanici() ? 'yukleniyor' : 'giris' }))
  const asamaRef = useRef(durum.asama)
  const nesilRef = useRef(0) // her denetimde artar: eski denetimin geç gelen sonucu atılır
  const durumYaz = useCallback((yeni) => { asamaRef.current = yeni.asama; setDurum(yeni) }, [])
  const benRef = useRef(null)
  benRef.current = durum.ben ?? null
  const [yenileniyor, setYenileniyor] = useState(false) // seçicide "Listeyi yenile" sürüyor
  // Kullanıcı listeye kendi döndü ("Etkinliği değiştir"): tek süren etkinlik yeniden kendiliğinden açılmaz.
  const listeyeDonulduRef = useRef(false)

  const girisGoster = useCallback(() => {
    nesilRef.current++
    listeyeDonulduRef.current = false
    adresAyarla('')
    durumYaz({ asama: 'giris' })
  }, [durumYaz])

  // secenek.sessiz: seçici açıkken liste yerinde kalır (düğme "Yenileniyor…" der), "Yükleniyor…" ekranına düşülmez.
  // (Düğme olayıyla çağrılırsa olay nesnesi sessiz taşımaz: false.)
  const denetle = useCallback(async (secenek) => {
    const sessiz = secenek?.sessiz === true && asamaRef.current === 'secim'
    const kendiliginden = secenek?.sessiz !== true && !listeyeDonulduRef.current
    const nesil = ++nesilRef.current
    if (!kullanici()) { girisGoster(); return }
    adresAyarla('')
    if (!sessiz) durumYaz({ asama: 'yukleniyor' })
    try {
      const ben = await jsonAl('/v1/me')
      if (nesil !== nesilRef.current) return
      if (ben.sifreDegistirmeli) { durumYaz({ asama: 'sifre', ben }); return }
      const liste = await jsonAl('/v1/etkinlikler')
      if (nesil !== nesilRef.current) return
      const kayit = kayitOku()
      const asama = kapiAsamasi(ben, liste, kayit)
      const tek = asama === 'secim' && kendiliginden ? kendiligindenAcilacak(liste) : null
      if (asama === 'hazir' || tek) {
        const etkinlikId = tek ?? kayit.etkinlikId
        if (tek) kayitYaz({ kullaniciId: ben.id, etkinlikId })
        adresAyarla(`${apiKoku()}/v1/etkinlikler/${encodeURIComponent(etkinlikId)}`)
        durumYaz({ asama: 'hazir', ben, liste, etkinlikId })
      } else {
        if (kayit) kayitSil() // silinmiş / arşivli / bitmiş / başka kullanıcının seçimi
        durumYaz({ asama, ben, liste, guncelleme: new Date() })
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
  const etkinlikDegistir = useCallback(() => { listeyeDonulduRef.current = true; kayitSil(); denetle() }, [denetle])
  // Gönüllü şifre değiştirme: açık ekran saklanır, "Vazgeç" ona döner.
  const sifreDegistirAc = useCallback(() => {
    nesilRef.current++
    durumYaz({ asama: 'sifre', ben: durum.ben, gonullu: true, onceki: durum })
  }, [durum, durumYaz])
  const secimYenile = useCallback(async () => {
    setYenileniyor(true)
    try { await denetle({ sessiz: true }) } finally { setYenileniyor(false) }
  }, [denetle])
  const sec = useCallback((etkinlikId) => {
    nesilRef.current++ // süren "Listeyi yenile"nin geç gelen sonucu seçiciyi geri açmasın
    const ben = durum.ben
    kayitYaz({ kullaniciId: ben.id, etkinlikId })
    adresAyarla(`${apiKoku()}/v1/etkinlikler/${encodeURIComponent(etkinlikId)}`)
    durumYaz({ ...durum, asama: 'hazir', etkinlikId })
  }, [durum, durumYaz])

  const etkinlik = durum.liste?.find((e) => e.id === durum.etkinlikId) ?? null
  const baglam = { kullanici: durum.ben ?? null, etkinlik, etkinlikDegistir, sifreDegistir: sifreDegistirAc, cikis }

  switch (durum.asama) {
    case 'giris':
      return <GirisEkrani />
    case 'sifre':
      return (
        <SifreDegistirEkrani gonullu={Boolean(durum.gonullu)} onTamam={denetle} onCikis={cikis}
          onVazgec={durum.gonullu ? () => durumYaz(durum.onceki) : undefined} />
      )
    case 'secim':
      return <EtkinlikSecici liste={secilebilirEtkinlikler(durum.liste, durum.ben?.rol)} kullanici={durum.ben}
        guncelleme={durum.guncelleme} yenileniyor={yenileniyor}
        onSec={sec} onYenile={secimYenile} onCikis={cikis} />
    case 'hata':
      return (
        <main className="sayfa" data-test="kapi-hata">
          <p className="kartsec-uyari" role="alert">
            {durum.hata?.durum ? `Sunucu isteği reddetti (${durum.hata.durum}).` : 'Sunucuya bağlanılamıyor.'}
          </p>
          <div className="kisisec-form-dugmeler">
            <button type="button" className="kartver-geri" onClick={cikis}>Çıkış</button>
            <button type="button" className="kartver-geri" onClick={denetle}>Yeniden dene</button>
          </div>
        </main>
      )
    case 'hazir':
      return (
        <OturumBaglami.Provider value={baglam}>
          <Fragment key={durum.etkinlikId}>{children}</Fragment>
        </OturumBaglami.Provider>
      )
    default:
      return <main className="sayfa"><p className="kartver-iskele">Yükleniyor…</p></main>
  }
}

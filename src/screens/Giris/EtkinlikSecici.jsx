// Etkinlik seçici (spec §10-4; tasarım tuvali: masaüstü "Etkinlikler", telefon "Mobil"): süren, yaklaşan, sonra
// (organizatör/admin) geçmiş etkinlikler — biten etkinliğin Rapor'u okunabilsin diye. Seçilince panel o etkinliğe
// bağlanır (OturumKapisi adresAyarla).
// Uygulamanın menüsü henüz yok: üstte kendi çubuğu (marka, kullanıcı; sağda Yönetim ve Çıkış yap, telefonda ⋯ menüsü).
// Başlık satırında son güncelleme ve "Listeyi yenile" (liste yerinde kalır, düğme "Yenileniyor…" der).
// Süzgeç (Tümü · Sürüyor · Yaklaşan · Geçmiş) ve arama (ad ya da mekân). Süren etkinlik büyük kartta (ilerleme
// çubuğu, "Etkinliği aç"); yaklaşan ve geçmiş olanlar tarih bloklu satırlarda, göreli zamanla ("3 gün sonra").
// onYonetim (organizatör/admin): etkinlik seçmeden Yönetim'e — ilk etkinlik / organizasyon oradan açılır.
import { useEffect, useMemo, useRef, useState } from 'react'
import Simge from '../../components/Simge.jsx'
import { tarihAraligi, tarihBlogu, goreliZaman, etkinlikIlerlemesi } from '../../api/etkinlik.js'
import { rozetHarfleri } from '../../api/ad.js'
import './EtkinlikSecici.css'

const SUZGECLER = [['hepsi', 'Tümü'], ['suruyor', 'Sürüyor'], ['gelecek', 'Yaklaşan'], ['bitti', 'Geçmiş']]
const BOLUMLER = [['suruyor', 'Sürüyor'], ['gelecek', 'Yaklaşan'], ['bitti', 'Geçmiş']]
const kucuk = (s) => (s ?? '').toLocaleLowerCase('tr')
const saatYazisi = (t) => t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })

export default function EtkinlikSecici({ liste, kullanici, guncelleme = null, yenileniyor = false, onSec, onYenile, onCikis, onYonetim }) {
  const [suzgec, setSuzgec] = useState('hepsi')
  const [arama, setArama] = useState('')
  // Göreli zaman ("40 dk sonra") ve ilerleme çubuğu dakikada bir tazelenir.
  const [simdi, setSimdi] = useState(() => Date.now())
  useEffect(() => {
    const zaman = setInterval(() => setSimdi(Date.now()), 60000)
    return () => clearInterval(zaman)
  }, [])

  const sayilar = useMemo(() => Object.fromEntries(SUZGECLER.map(([k]) => [k, k === 'hepsi' ? liste.length : liste.filter((e) => e.durum === k).length])), [liste])
  const etkinSuzgec = sayilar[suzgec] ? suzgec : 'hepsi' // yenilemede o süzgeç boşaldıysa
  const q = kucuk(arama.trim())
  const gorunen = liste.filter((e) => (etkinSuzgec === 'hepsi' || e.durum === etkinSuzgec)
    && (!q || kucuk(e.ad).includes(q) || kucuk(e.mekan).includes(q)))
  const temizle = () => { setArama(''); setSuzgec('hepsi') }

  let govde
  if (liste.length === 0) {
    govde = (
      <div className="kart secici-bos" data-test="etkinlik-yok">
        <Simge ad="takvim" boyut={24} />
        <h2>Henüz etkinlik yok</h2>
        <p>
          Bu hesaba bir etkinlik eklendiğinde burada listelenir.
          {onYonetim ? ' Etkinlikleri Yönetim ekranından düzenleyebilirsiniz.' : ' Etkinlik başladığında burada görünür.'}
        </p>
        <div className="secici-bos-dugmeler">
          {onYonetim && <button type="button" className="dugme dugme--birincil" onClick={onYonetim}>Yönetim’e git</button>}
          <button type="button" className="dugme dugme--ikincil" onClick={onYenile} disabled={yenileniyor}>Listeyi yenile</button>
        </div>
      </div>
    )
  } else if (gorunen.length === 0) {
    govde = (
      <div className="kart secici-bos" data-test="secici-sonuc-yok">
        <h2>Eşleşen etkinlik yok</h2>
        <p>{q ? `“${arama.trim()}” adında ya da mekânında etkinlik yok.` : 'Bu süzgeçte etkinlik yok.'}</p>
        <div className="secici-bos-dugmeler">
          <button type="button" className="dugme dugme--ikincil" onClick={temizle}>Aramayı ve filtreyi temizle</button>
        </div>
      </div>
    )
  } else {
    govde = BOLUMLER.map(([durum, baslik]) => {
      const etkinlikler = gorunen.filter((e) => e.durum === durum)
      if (!etkinlikler.length) return null
      return (
        <section key={durum} className="secici-bolum" aria-labelledby={`secici-${durum}`}>
          <h2 id={`secici-${durum}`}>{baslik} <span className="secici-sayi sayi">{etkinlikler.length}</span></h2>
          {durum === 'suruyor' ? (
            <ul className="secici-canlilar">
              {etkinlikler.map((e) => <li key={e.id}><CanliKart e={e} simdi={simdi} onSec={onSec} /></li>)}
            </ul>
          ) : (
            <ul className={`kart secici-liste secici-liste--${durum}`}>
              {etkinlikler.map((e) => <li key={e.id}><EtkinlikSatiri e={e} simdi={simdi} onSec={onSec} /></li>)}
            </ul>
          )}
        </section>
      )
    })
  }

  return (
    <div className="secici" data-test="etkinlik-secici">
      <SeciciCubugu kullanici={kullanici} onYonetim={onYonetim} onCikis={onCikis} />
      <main className="sayfa secici-sayfa" aria-busy={yenileniyor || undefined}>
        <header className="secici-bas">
          <div className="secici-bas-metin">
            <h1>Etkinlikler</h1>
            <p>{liste.length ? 'Açmak istediğiniz etkinliği seçin.' : 'Size açık etkinlik yok.'}</p>
          </div>
          <div className="secici-yenile">
            {guncelleme && <span className="secici-guncelleme">Son güncelleme <span className="sayi">{saatYazisi(guncelleme)}</span></span>}
            <button type="button" className="dugme dugme--ikincil" onClick={onYenile} disabled={yenileniyor} data-test="secici-yenile">
              <Simge ad={yenileniyor ? 'yukleniyor' : 'yenile'} boyut={16} className={yenileniyor ? 'simge-don' : undefined} />
              {yenileniyor ? 'Yenileniyor…' : <><span className="yalniz-genis">Listeyi yenile</span><span className="yalniz-dar">Yenile</span></>}
            </button>
          </div>
        </header>

        {liste.length > 0 && (
          <div className="secici-araclar">
            <div className="bolmeli secici-suzgec" role="group" aria-label="Süzgeç">
              {SUZGECLER.filter(([k]) => k === 'hepsi' || sayilar[k]).map(([k, ad]) => (
                <button key={k} type="button" className="bolmeli-dugme" aria-pressed={etkinSuzgec === k}
                  onClick={() => setSuzgec(k)} data-test="secici-suzgec">
                  {ad} <span className="bolmeli-sayi">{sayilar[k]}</span>
                </button>
              ))}
            </div>
            <div className={`arama-kutu secici-arama ${arama ? 'secici-arama--dolu' : ''}`}>
              <Simge ad="ara" boyut={18} />
              <input className="arama" type="search" value={arama} onChange={(o) => setArama(o.target.value)}
                placeholder="Etkinlik ya da mekân" aria-label="Etkinlik ara" autoComplete="off" data-test="secici-ara" />
              {arama && (
                <button type="button" className="secici-arama-sil" onClick={() => setArama('')} aria-label="Aramayı temizle">
                  <Simge ad="kapat" boyut={16} />
                </button>
              )}
            </div>
          </div>
        )}

        {govde}
      </main>
    </div>
  )
}

// Üst çubuk: marka ve kullanıcı; sağda Yönetim ve Çıkış yap. Telefonda ikisi ⋯ menüsünde.
function SeciciCubugu({ kullanici, onYonetim, onCikis }) {
  const [acik, setAcik] = useState(false)
  const kapRef = useRef(null)
  useEffect(() => {
    if (!acik) return undefined
    const disari = (o) => { if (!kapRef.current?.contains(o.target)) setAcik(false) }
    const tus = (o) => {
      if (o.key !== 'Escape') return
      if (kapRef.current?.contains(document.activeElement)) kapRef.current.querySelector('[aria-expanded]')?.focus()
      setAcik(false)
    }
    document.addEventListener('pointerdown', disari)
    document.addEventListener('keydown', tus)
    return () => { document.removeEventListener('pointerdown', disari); document.removeEventListener('keydown', tus) }
  }, [acik])
  const eylemler = (
    <>
      {onYonetim && (
        <button type="button" className="dugme dugme--hayalet" onClick={onYonetim} data-test="secici-yonetim">
          <Simge ad="kurulum" boyut={16} /> Yönetim
        </button>
      )}
      <button type="button" className="dugme dugme--hayalet" onClick={onCikis} data-test="secici-cikis">
        <Simge ad="cikis" boyut={16} /> Çıkış yap
      </button>
    </>
  )
  return (
    <header className="secici-cubuk">
      <div className="secici-cubuk-sol">
        <span className="secici-marka">Triobs</span>
        {kullanici?.ad && (
          <span className="secici-kisi" title={kullanici.orgAd ?? undefined}>
            <span className="secici-rozet" aria-hidden="true">{rozetHarfleri({ ad: kullanici.ad })}</span>
            <span className="secici-kisi-ad">{kullanici.ad}</span>
          </span>
        )}
      </div>
      <nav className="secici-cubuk-sag yalniz-genis" aria-label="Hesap">{eylemler}</nav>
      <div className="secici-daha yalniz-dar" ref={kapRef}>
        <button type="button" className="dugme dugme--hayalet dugme--ikon" aria-label="Diğer eylemler" aria-expanded={acik}
          onClick={() => setAcik((a) => !a)} data-test="secici-daha">
          <Simge ad="daha" boyut={22} />
        </button>
        {acik && <div className="acilir secici-menu">{eylemler}</div>}
      </div>
    </header>
  )
}

// Süren etkinlik: büyük kart; bütün kart tıklanır ("Etkinliği aç" düğmesinin görünmez katmanı kartı kaplar).
function CanliKart({ e, simdi, onSec }) {
  const ilerleme = etkinlikIlerlemesi(e, simdi)
  const tarih = tarihAraligi(e)
  return (
    <article className="kart secici-canli">
      <div className="secici-canli-metin">
        <span className="hap hap--canli"><span className="hap-nokta hap-nokta--halka" aria-hidden="true" />Canlı</span>
        <h3>{e.ad}</h3>
        {(tarih || e.mekan) && (
          <p className="secici-meta">
            {tarih && <span className="sayi"><Simge ad="takvim" boyut={16} />{tarih}</span>}
            {e.mekan && <span><Simge ad="konum" boyut={16} />{e.mekan}</span>}
          </p>
        )}
        {ilerleme && (
          <div className="secici-ilerleme">
            <div className="secici-ilerleme-cubuk" role="progressbar" aria-label="Etkinliğin ilerlemesi"
              aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ilerleme.oran * 100)} aria-valuetext={ilerleme.gecen}>
              <span style={{ width: `${ilerleme.oran * 100}%` }} />
            </div>
            <div className="secici-ilerleme-yazi sayi"><span>{ilerleme.gecen}</span><span>{ilerleme.kalan}</span></div>
          </div>
        )}
      </div>
      <button type="button" className="dugme dugme--birincil dugme--buyuk secici-ac" onClick={() => onSec(e.id)} data-test="etkinlik-oge">
        Etkinliği aç <Simge ad="sagOk" boyut={18} className="secici-ok" />
      </button>
    </article>
  )
}

// Yaklaşan / geçmiş etkinlik satırı: tarih bloğu, ad, tarih · mekân; sağda göreli zaman ve ok.
function EtkinlikSatiri({ e, simdi, onSec }) {
  const blok = tarihBlogu(e)
  const tarih = tarihAraligi(e)
  const goreli = goreliZaman(e, simdi)
  return (
    <button type="button" className="secici-satir" onClick={() => onSec(e.id)} data-test="etkinlik-oge">
      <span className="secici-gun" aria-hidden="true">
        {blok ? <><strong className="sayi">{blok.gun}</strong><span>{blok.ay}</span></> : '—'}
      </span>
      <span className="secici-satir-metin">
        <strong>{e.ad}</strong>
        <span className="secici-satir-meta">
          {tarih && <span className="sayi secici-satir-tarih">{tarih}</span>}
          {e.mekan && <span>{e.mekan}</span>}
          {goreli && <span className={`secici-goreli-dar secici-goreli-dar--${e.durum}`}>{goreli}</span>}
        </span>
      </span>
      {goreli && <span className={`hap ${e.durum === 'gelecek' ? 'hap--mavi' : 'hap--notr'} secici-goreli`} data-test="etkinlik-durum">{goreli}</span>}
      <Simge ad="ileri" boyut={18} className="secici-chev" />
    </button>
  )
}

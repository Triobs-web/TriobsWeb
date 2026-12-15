// Rapor sayfasının bölümleri (brief §4.4). Yalnız görüntüler; hesaplar api/rapor.js'te.
// Rolden bağımsız (Şevval kararı, 14.12.2026): yatırımcı / girişimci ayrımı yapılmaz, herkes herkesle görüşmüş olabilir.
import { useEffect, useRef, useState } from 'react'
import { aralikYogunlugu, yogunlukSaatleri, geldiMi } from '../../api/rapor.js'
import { raporAdi, kisaAd, kisiDurumYazisi, etkinlikSaati } from '../../api/rapor.js'
import { sureYazisi } from '../../api/format.js'

const dk = (sn) => sureYazisi(sn / 60)
// Özet satırlarında saniye gürültüdür: dakikaya yuvarlanır ("24 dk", "1 sa 13 dk"); 1 dk'dan kısası "<1 dk".
const dkKisa = (sn) => (!sn ? '—' : sn < 60 ? '<1 dk' : sureYazisi(Math.round(sn / 60)))

function Ad({ kisi }) {
  return (
    <span className="rp-ad">
      <span className="rp-renk" style={kisi.renk ? { background: kisi.renk } : undefined} aria-hidden="true" />
      {raporAdi(kisi)}
    </span>
  )
}

const binlik = (n) => Number(n ?? 0).toLocaleString('tr-TR') // 5705 → "5.705"

// Özet (tasarım tuvali "Rapor"): tek kartta 3 × 2 gösterge, aralarında ince çizgi. Oran göstergesinde ilerleme çubuğu.
export function Ozet({ ozet, anlasma, yogunluk, saatYaz }) {
  const oran = ozet.gelen ? Math.round((ozet.gorusen / ozet.gelen) * 100) : null
  const kutu = [
    { ad: 'Katılımcı', deger: binlik(ozet.kisi),
      not: [ozet.gelen < ozet.kisi ? `${ozet.gelen} kişi geldi` : null, ozet.ayrilan ? `${ozet.ayrilan} kişi ayrıldı` : null].filter(Boolean).join(' · ') },
    { ad: 'Görüşme', deger: binlik(ozet.gorusme),
      not: [ozet.gorusme ? `ortalama ${dkKisa(ozet.ortalamaSn)}` : null, ozet.suren ? `${ozet.suren} tanesi sürüyor` : null].filter(Boolean).join(' · ') },
    { ad: 'Toplam görüşme süresi', deger: dkKisa(ozet.toplamSn), not: 'bütün görüşmelerin toplamı' },
    { ad: 'En az bir kişiyle görüşen', deger: `${ozet.gorusen}/${ozet.gelen}`, oran },
    { ad: 'Potansiyel anlaşma', deger: binlik(anlasma), not: 'uzun ve tekrarlı görüşmeler' },
    { ad: 'En yoğun zaman', deger: yogunluk.enYogun ? `${saatYaz(yogunluk.enYogun.bas)}` : '—',
      not: yogunluk.enYogun ? `${saatYaz(yogunluk.enYogun.bas)}–${saatYaz(yogunluk.enYogun.son)} · ${yogunluk.enYogun.adet} görüşme` : null },
  ]
  return (
    <div className="kart rp-izgara-kart">
      <dl className="rp-ozet" data-test="rapor-ozet">
        {kutu.map((k) => (
          <div key={k.ad} className="rp-ozet-hucre">
            <dt>{k.ad}</dt>
            <dd className="rp-ozet-deger sayi">{k.deger}{k.oran != null && <span className="rp-oran">%{k.oran}</span>}</dd>
            {k.oran != null && (
              <dd className="rp-cubuk-satir">
                <div className="rp-cubuk" role="img" aria-label={`Yüzde ${k.oran}`}><span style={{ width: `${k.oran}%` }} /></div>
              </dd>
            )}
            {k.not && <dd className="rp-not">{k.not}</dd>}
          </div>
        ))}
      </dl>
    </div>
  )
}

// "Hareketi azalt" tercihinde kaydırma yumuşatılmaz.
const kaydirmaTuru = () => (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

// Bölüm sekmeleri (tasarımdaki bölmeli seçici): bölüme kaydırır (adres çubuğundaki #/rapor rotası bozulmasın diye
// bağlantı değil düğme). Yapışkan: sayfa kayarken üstte kalır, o an okunan bölüm seçili görünür.
// Telefonda tek satır, yana kayar; seçili sekme görünür alana getirilir.
export function Icindekiler({ bolumler }) {
  const [etkin, setEtkin] = useState(bolumler[0][0])
  const [yapisik, setYapisik] = useState(false)
  const nobetciRef = useRef(null)
  const kanalRef = useRef(null)
  const tiklananRef = useRef(null) // tıklanınca kaydırma bitene kadar seçim o bölümde kalsın (arada atlamasın)
  const sonKaydirmaRef = useRef(0) // son kaydırma olayının zamanı: tıklama hiç kaydırmadıysa kilit bırakılır

  useEffect(() => {
    let kare = 0
    const hesapla = () => {
      kare = 0
      if (tiklananRef.current) return
      const sinir = 140
      let secili = bolumler[0][0]
      for (const [id] of bolumler) {
        const oge = document.getElementById(id)
        if (oge && oge.getBoundingClientRect().top <= sinir) secili = id
      }
      const kok = document.documentElement
      if (window.innerHeight + window.scrollY >= kok.scrollHeight - 2) secili = bolumler.at(-1)[0]
      setEtkin(secili)
    }
    const dinle = () => { if (!kare) kare = requestAnimationFrame(hesapla) }
    // Tıklamayla başlayan yumuşak kaydırma durunca seçim yeniden kaydırmaya bağlanır.
    let durdu = 0
    const kaydirma = () => {
      sonKaydirmaRef.current = performance.now()
      if (tiklananRef.current) { clearTimeout(durdu); durdu = setTimeout(() => { tiklananRef.current = null; dinle() }, 160) }
      dinle()
    }
    // Kullanıcı kendisi kaydırmaya başlarsa (teker, dokunma) kilit hemen bırakılır: seçim yine kaydırmayı izler.
    const birak = () => { if (tiklananRef.current) { tiklananRef.current = null; clearTimeout(durdu); dinle() } }
    hesapla()
    window.addEventListener('scroll', kaydirma, { passive: true })
    window.addEventListener('wheel', birak, { passive: true })
    window.addEventListener('touchmove', birak, { passive: true })
    window.addEventListener('resize', dinle)
    return () => {
      cancelAnimationFrame(kare); clearTimeout(durdu)
      window.removeEventListener('scroll', kaydirma); window.removeEventListener('wheel', birak)
      window.removeEventListener('touchmove', birak); window.removeEventListener('resize', dinle)
    }
  }, [bolumler])

  // Yapışınca (sayfanın üstüne değince) gölge: altından geçen kartlardan ayrılsın.
  useEffect(() => {
    const gozcu = new IntersectionObserver(([g]) => setYapisik(!g.isIntersecting), { rootMargin: '-13px 0px 0px 0px' })
    gozcu.observe(nobetciRef.current)
    return () => gozcu.disconnect()
  }, [])

  // Telefonda seçili sekme kanalın dışında kaldıysa yatayda görünür alana getirilir (sayfa dikeyde kaymaz).
  useEffect(() => {
    const kanal = kanalRef.current
    const dugme = kanal?.querySelector('[aria-current="true"]')
    if (!dugme || kanal.scrollWidth <= kanal.clientWidth) return
    const sol = dugme.offsetLeft - kanal.offsetLeft
    if (sol < kanal.scrollLeft || sol + dugme.offsetWidth > kanal.scrollLeft + kanal.clientWidth) {
      kanal.scrollTo({ left: Math.max(0, sol - 16), behavior: kaydirmaTuru() })
    }
  }, [etkin])

  const git = (id) => {
    const an = performance.now()
    tiklananRef.current = id
    setEtkin(id)
    document.getElementById(id)?.scrollIntoView({ behavior: kaydirmaTuru(), block: 'start' })
    // Bölüm zaten yerindeyse (ya da kaydırma anlık bittiyse) kaydırma olayı gelmez: kilit kendiliğinden bırakılır.
    setTimeout(() => {
      if (tiklananRef.current === id && sonKaydirmaRef.current < an) tiklananRef.current = null
    }, 250)
  }
  return (
    <>
      <div ref={nobetciRef} className="rp-sekme-nobetci" aria-hidden="true" />
      <nav className={`rp-sekmeler ${yapisik ? 'rp-sekmeler--yapisik' : ''}`} aria-label="Rapor bölümleri">
        <div className="bolmeli rp-sekme-kanal" ref={kanalRef}>
          {bolumler.map(([id, ad]) => (
            <button key={id} type="button" className="bolmeli-dugme" aria-current={etkin === id ? 'true' : undefined}
              onClick={() => git(id)} data-test="rapor-sekme">{ad}</button>
          ))}
        </div>
      </nav>
    </>
  )
}

// En güçlü eşleşmeler (gün boyu en uzun birlikte kalan çiftler): sıralı liste, süre çubuğu, anlaşma işareti.
export function GucluEslesmeler({ eslesmeler }) {
  if (!eslesmeler.length) return <p className="rp-bos">Henüz görüşme yok.</p>
  const enCok = Math.max(1, eslesmeler[0].toplamSn) // az önce başlamış tek görüşmede 0/0 olmasın
  return (
    <ol className="rp-eslesmeler" data-test="rapor-eslesmeler">
      {eslesmeler.map((e, i) => (
        <li key={`${e.a.kisiId}|${e.b.kisiId}`}>
          <span className="rp-sira sayi">{i + 1}</span>
          <span className="rp-eslesme-adlar"><Ad kisi={e.a} /><span className="rp-ok" aria-hidden="true">×</span><Ad kisi={e.b} /></span>
          <span className="rp-eslesme-cubuk" aria-hidden="true"><span style={{ width: `${Math.max(6, (e.toplamSn / enCok) * 100)}%` }} /></span>
          <span className="rp-eslesme-sure sayi">{dkKisa(e.toplamSn)}<span className="rp-soluk-kucuk"> · {e.adet} kez</span></span>
          <span>{e.anlasma && <span className="rp-rozet rp-rozet--olumlu">★ anlaşma</span>}</span>
        </li>
      ))}
    </ol>
  )
}

// Gün içi yoğunluk (mobildeki YogunlukGrafigi ile aynı): her dilimde süren görüşme sayısı, iki tonlu çubuk (turuncu
// dolu kısım görüşme sayısı, açık kısım en yoğun dilime kalan pay). Bir saatten uzun günde üstte saat çipleri:
// "Tüm gün" ya da bir saat (o saat 5 dk dilimlerle). Eksen başta, ortada ve sonda saat yazar.
export function Yogunluk({ yogunluk, saatYaz, oturumlar = [], simdi = 0, gunBasi = 0 }) {
  const [seciliSaat, setSeciliSaat] = useState(null) // null = tüm gün
  if (!yogunluk.dilimler.length) return <p className="rp-bos">Henüz görüşme yok.</p>
  const saatler = yogunlukSaatleri(yogunluk, gunBasi)
  const saat = saatler.includes(seciliSaat) ? seciliSaat : null
  const { dilimler, enYogun } = saat === null
    ? yogunluk
    : aralikYogunlugu(oturumlar, simdi, { bas: saat, son: saat + 3600, dilimSn: 300 })
  const tepe = Math.max(1, ...dilimler.map((d) => d.adet))
  const [ilk, son] = [dilimler[0].bas, dilimler.at(-1).son]
  return (
    <figure className="rp-yogunluk" data-test="rapor-yogunluk">
      {saatler.length > 1 && (
        <div className="rp-saat-cipleri" role="group" aria-label="Saat">
          {[null, ...saatler].map((h) => (
            <button key={h ?? 'gun'} type="button" className={`rp-saat-cip sayi ${saat === h ? 'rp-saat-cip--secili' : ''}`}
              aria-pressed={saat === h} onClick={() => setSeciliSaat(h)} data-test="yogunluk-saat">
              {h === null ? 'Tüm gün' : saatYaz(h)}
            </button>
          ))}
        </div>
      )}
      <div className="rp-yogunluk-alan">
        {dilimler.map((d) => (
          <div key={d.bas} className="rp-yogunluk-sutun" title={`${saatYaz(d.bas)}–${saatYaz(d.son)}: ${d.adet} görüşme`}>
            <span className="rp-yogunluk-sayi sayi">{d.adet || ''}</span>
            <span className="rp-yogunluk-cubuk"><span style={{ height: `${(d.adet / tepe) * 100}%` }} /></span>
          </div>
        ))}
      </div>
      <div className="rp-yogunluk-eksen sayi" aria-hidden="true">
        <span>{saatYaz(ilk)}</span><span>{saatYaz((ilk + son) / 2)}</span><span>{saatYaz(son)}</span>
      </div>
      <figcaption className="rp-aciklama">
        Her çubuk o arada süren görüşme sayısı.
        {enYogun && <> En yoğun: <strong>{saatYaz(enYogun.bas)}–{saatYaz(enYogun.son)}</strong> ({enYogun.adet} görüşme).</>}
      </figcaption>
    </figure>
  )
}

function Cipler({ satirlar, bos }) {
  if (!satirlar.length) return <strong className="rp-uyari">⚠ {bos}</strong>
  return (
    <span className="rp-cipler">
      {satirlar.map((x) => (
        <span key={x.kisi.kisiId} className="rp-cip"><Ad kisi={x.kisi} /><span className="sayi">{dkKisa(x.toplamSn)}</span></span>
      ))}
    </span>
  )
}

function Profil({ kisi }) {
  const parca = [kisi.rol === 'founder' ? null : kisi.kurum, kisi.sektor, kisi.asama].filter(Boolean)
  return parca.length ? <span className="rp-profil">{parca.join(' · ')}</span> : null
}

// Kim kimle görüştü: her kayıtlı kişi bir satır, görüştükleri süreye göre çip; en çok kişiyle görüşen üstte.
// Etkinliğe gelip kimseyle görüşmeyen uyarı rengiyle; hiç gelmeyen (kart almayan) soluk.
export function KimKimle({ satirlar }) {
  const sirali = [...satirlar].sort((p, q) => q.kisiSayisi - p.kisiSayisi || q.toplamSn - p.toplamSn
    || raporAdi(p.kisi).localeCompare(raporAdi(q.kisi), 'tr'))
  return (
    <div className="rp-kaydir">
    <table className="rp-tablo rp-tablo--kisi" data-test="rapor-kim-kimle">
      <thead><tr><th>Kişi</th><th className="sag">Kişi sayısı</th><th>Görüştükleri</th><th className="sag">Toplam</th></tr></thead>
      <tbody>
        {sirali.map((s) => {
          const gelmedi = !s.esler.length && !geldiMi(s.kisi)
          return (
            <tr key={s.kisi.kisiId} className={s.esler.length || gelmedi ? '' : 'rp-uyari-satir'} data-test="rapor-kim-kimle-satir">
              <td><Ad kisi={s.kisi} /><Profil kisi={s.kisi} /></td>
              <td className="sag sayi rp-buyuk-sayi" data-etiket="kişi">{s.esler.length}</td>
              <td className="rp-cip-hucre">
                {gelmedi ? <span className="rp-soluk">Etkinliğe gelmedi (kart almadı)</span>
                  : <Cipler satirlar={s.esler} bos="Kimseyle görüşmedi" />}
              </td>
              <td className="sag sayi" data-etiket="toplam">{s.toplamSn ? dkKisa(s.toplamSn) : '—'}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
    </div>
  )
}

export function EnUzun({ enUzun, saat, simdi }) {
  if (!enUzun.length) return <p className="rp-bos">Henüz görüşme yok.</p>
  return (
    <div className="rp-kaydir">
    <table className="rp-tablo" data-test="rapor-en-uzun">
      <thead><tr><th className="sag">#</th><th>Kim</th><th>Kiminle</th><th className="sag">Başlangıç</th><th className="sag">Süre</th></tr></thead>
      <tbody>
        {enUzun.map((o, i) => (
          <tr key={i}>
            <td className="sag sayi">{i + 1}</td>
            <td><Ad kisi={o.a} /></td>
            <td><Ad kisi={o.b} /></td>
            <td className="sag sayi">{etkinlikSaati(o.start, saat, simdi)}</td>
            <td className="sag sayi">{dk(o.sureSn)}{o.suruyor ? ' · sürüyor' : ''}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  )
}

export function Kisiler({ satirlar }) {
  return (
    <div className="rp-kaydir">
    <table className="rp-tablo" data-test="rapor-kisiler">
      <thead>
        <tr><th>Kişi</th><th className="sag">Toplam</th><th className="sag">Görüşme</th>
          <th className="sag" title="Bugün görüştüğü farklı kişi sayısı">Kişi sayısı</th><th>Kart</th></tr>
      </thead>
      <tbody>
        {satirlar.map((r) => (
          <tr key={r.kisi.kisiId} data-test="rapor-kisi" data-kisi={r.kisi.kisiId}>
            <td><Ad kisi={r.kisi} /></td>
            <td className="sag sayi">{r.toplamSn ? dk(r.toplamSn) : '—'}</td>
            <td className="sag sayi">{r.gorusmeSayisi}</td>
            <td className="sag sayi">{r.kisiSayisi}</td>
            <td className={r.kisi.ayrildi && !r.kisi.atananKart ? 'rp-soluk' : ''}>{r.kisi.rol ? kisiDurumYazisi(r.kisi) : 'kayıtsız'}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  )
}

export function Ciftler({ ciftler }) {
  if (!ciftler.length) return <p className="rp-bos">Henüz görüşme yok.</p>
  return (
    <div className="rp-kaydir">
    <table className="rp-tablo" data-test="rapor-ciftler">
      <thead><tr><th>Kişi</th><th>Kişi</th><th className="sag">Toplam</th><th className="sag">Görüşme</th></tr></thead>
      <tbody>
        {ciftler.map((c) => (
          <tr key={`${c.a.kisiId}|${c.b.kisiId}`}>
            <td><Ad kisi={c.a} /></td><td><Ad kisi={c.b} /></td>
            <td className="sag sayi">{dk(c.toplamSn)}</td><td className="sag sayi">{c.adet}</td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  )
}

// Gün boyu özeti (Şevval kararı 2026-10: Rapor'da; 14.12.2026'dan beri kişi × kişi): satır ve sütunda aynı kişiler,
// hücre dakika; renk koyuluğu süre. Köşegen (kişinin kendisi) boş ve gri.
export function Matris({ m }) {
  if (m.kisiler.length === 0) return <p className="rp-bos">Henüz görüşme yok.</p>
  return (
    <div className="rp-kaydir">
      <table className="rp-tablo rp-matris" data-test="rapor-matris">
        <thead>
          <tr>
            <th className="rp-matris-kose">Kişi</th>
            {m.kisiler.map((b) => <th key={b.kisiId} className="rp-matris-sutun" title={raporAdi(b)}><span>{kisaAd(b)}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {m.kisiler.map((a) => (
            <tr key={a.kisiId}>
              <th scope="row"><Ad kisi={a} /></th>
              {m.kisiler.map((b) => {
                if (a.kisiId === b.kisiId) return <td key={b.kisiId} className="rp-matris-hucre rp-matris-kendi" />
                const sn = m.hucre.get(`${a.kisiId}|${b.kisiId}`)
                if (!sn) return <td key={b.kisiId} className="rp-matris-hucre rp-matris-bos">·</td>
                const yuzde = Math.round(15 + 70 * (sn / m.enCok))
                return (
                  <td key={b.kisiId} className={`rp-matris-hucre sayi ${yuzde > 55 ? 'rp-matris-koyu' : ''}`}
                    style={{ background: `color-mix(in srgb, var(--birlikte) ${yuzde}%, transparent)` }}
                    title={`${raporAdi(a)} – ${raporAdi(b)}: ${dk(sn)}`}>
                    {sn < 60 ? '<1' : Math.round(sn / 60)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Yakınlaştırılabilir alan (Büyük görünüm; Şevval, 20.12.2026 — mobil uygulamadaki iki parmakla büyütmenin aynısı):
// içerik alanın genişliğinde çizilir, 0,5×–4× büyütülür; büyükken (ya da içerik uzunsa) kaydırılır. "Sığdır" ilk
// hâline (1×, en üst) döndürür. Bağımlılık yok: kaydırmayı tarayıcı yapar (tekerlek, parmak, kaydırma çubuğu, ok
// tuşları); büyütme içeriğe CSS ölçeğiyle uygulanır, bir dış kutu büyütülmüş boyu tutar.
//  · Dokunmatik: iki parmakla büyütme (tarayıcının sayfa yakınlaştırması bu alanda kapalı: touch-action).
//  · Fare / dokunmatik yüzey: Ctrl ya da ⌘ + tekerlek (Safari'de iki parmak jesti); imlecin altındaki yer kıpırdamaz.
//  · Düğmeler: −, +, Sığdır. Alan odaktayken + / − / 0 tuşları da çalışır.
// Hesaplar api/yakinlastirma.js'te.
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import {
  YAKINLASTIRMA, olcekSinirla, basamakla, tekerOlcegi, icerikNoktasi, capadanKaydirma, uzaklik, ortaNokta, olcekYazisi,
} from '../api/yakinlastirma.js'
import Simge from './Simge.jsx'
import './YakinlastirmaAlani.css'

// Şu anki kaydırma: henüz çizilmemiş bir büyütmenin kaydırması bekliyorsa o (art arda gelen olaylar eskiyi okumasın).
const kaydirmaOku = (alan, bekleyen) => bekleyen.current ?? { x: alan.scrollLeft, y: alan.scrollTop }

export default function YakinlastirmaAlani({ etiket, className = '', children }) {
  const alanRef = useRef(null)
  const icRef = useRef(null)
  const [olcek, setOlcek] = useState(1)
  const olcekRef = useRef(1)
  const bekleyen = useRef(null) // yeni ölçek çizilince uygulanacak kaydırma
  const [, tazele] = useReducer((n) => n + 1, 0) // bekleyen kaydırma için bir çizim daha
  const [olcu, setOlcu] = useState({ genislik: 0, yukseklik: 0 }) // alanın genişliği, içeriğin kendi boyu

  // Alanın genişliği ve içeriğin ölçeksiz boyu (dönüşüm yerleşimi etkilemez: offsetHeight ölçeksizdir).
  useLayoutEffect(() => {
    const alan = alanRef.current
    const ic = icRef.current
    const olc = () => setOlcu((o) => {
      const yeni = { genislik: alan.clientWidth, yukseklik: ic.offsetHeight }
      return o.genislik === yeni.genislik && o.yukseklik === yeni.yukseklik ? o : yeni
    })
    olc()
    const gozcu = new ResizeObserver(olc)
    gozcu.observe(alan)
    gozcu.observe(ic)
    return () => gozcu.disconnect()
  }, [])

  // Bekleyen kaydırma, yeni boy çizildikten hemen sonra (boyamadan önce) uygulanır.
  useLayoutEffect(() => {
    const k = bekleyen.current
    if (!k) return
    bekleyen.current = null
    alanRef.current.scrollTo(k.x, k.y)
  })

  // Ölçeği değiştirir ve `kaydirma`yı uygular. Ölçek aynı ve bekleyen çizim yoksa kaydırma hemen; varsa o çizimden
  // sonra (eski boyda kaydırma sınıra takılırdı).
  const uygula = useCallback((yeniOlcek, kaydirma) => {
    if (yeniOlcek === olcekRef.current && !bekleyen.current) {
      alanRef.current.scrollTo(kaydirma.x, kaydirma.y)
      return
    }
    bekleyen.current = kaydirma
    olcekRef.current = yeniOlcek
    setOlcek(yeniOlcek)
    tazele()
  }, [])

  // `nokta` (alana göre px; yoksa alanın ortası) yerinde kalarak büyüt / küçült.
  const yakinlas = useCallback((istenen, nokta) => {
    const alan = alanRef.current
    const yeni = olcekSinirla(istenen)
    const eski = olcekRef.current
    if (yeni === eski) return
    const n = nokta ?? { x: alan.clientWidth / 2, y: alan.clientHeight / 2 }
    const capa = icerikNoktasi({ olcek: eski, kaydirma: kaydirmaOku(alan, bekleyen), nokta: n, alanGenisligi: alan.clientWidth })
    uygula(yeni, capadanKaydirma({ capa, olcek: yeni, nokta: n, alanGenisligi: alan.clientWidth }))
  }, [uygula])

  const sigdir = useCallback(() => uygula(1, { x: 0, y: 0 }), [uygula])

  // Tekerlek, iki parmak ve Safari jestleri: tarayıcının kendi yakınlaştırmasını önlemek için edilgen olmayan dinleyici.
  useEffect(() => {
    const alan = alanRef.current
    const goreli = (x, y) => {
      const r = alan.getBoundingClientRect()
      return { x: x - r.left, y: y - r.top }
    }
    const teker = (e) => {
      if (!e.ctrlKey && !e.metaKey) return // düz tekerlek kaydırır
      e.preventDefault()
      yakinlas(tekerOlcegi(olcekRef.current, e.deltaY, e.deltaMode), goreli(e.clientX, e.clientY))
    }

    let jest = null // iki parmak: başlangıç uzaklığı ve ölçeği, parmakların ortasındaki içerik noktası
    const parmaklar = (e) => [e.touches[0], e.touches[1]].map((t) => goreli(t.clientX, t.clientY))
    const dokunmaBasladi = (e) => {
      if (e.touches.length !== 2) { jest = null; return }
      const [a, b] = parmaklar(e)
      jest = {
        uzaklik: Math.max(1, uzaklik(a, b)),
        olcek: olcekRef.current,
        capa: icerikNoktasi({
          olcek: olcekRef.current, kaydirma: kaydirmaOku(alan, bekleyen), nokta: ortaNokta(a, b), alanGenisligi: alan.clientWidth,
        }),
      }
    }
    const dokunmaSurdu = (e) => {
      if (!jest || e.touches.length !== 2) return
      if (e.cancelable) e.preventDefault()
      const [a, b] = parmaklar(e)
      const yeni = olcekSinirla(jest.olcek * (uzaklik(a, b) / jest.uzaklik))
      uygula(yeni, capadanKaydirma({ capa: jest.capa, olcek: yeni, nokta: ortaNokta(a, b), alanGenisligi: alan.clientWidth }))
    }
    const dokunmaBitti = (e) => { if (e.touches.length < 2) jest = null }

    // Safari: dokunmatik yüzeyde iki parmak jesti (dokunma olayı gelmez); iPhone'da dokunma olayları işler, jest
    // yalnız sayfanın yakınlaşmasını önlemek için durdurulur.
    let safariBas = null
    const jestBasladi = (e) => { e.preventDefault(); safariBas = jest ? null : olcekRef.current }
    const jestSurdu = (e) => {
      e.preventDefault()
      if (safariBas != null) yakinlas(safariBas * e.scale, goreli(e.clientX, e.clientY))
    }

    const ayar = { passive: false }
    alan.addEventListener('wheel', teker, ayar)
    alan.addEventListener('touchstart', dokunmaBasladi, ayar)
    alan.addEventListener('touchmove', dokunmaSurdu, ayar)
    alan.addEventListener('touchend', dokunmaBitti)
    alan.addEventListener('touchcancel', dokunmaBitti)
    alan.addEventListener('gesturestart', jestBasladi, ayar)
    alan.addEventListener('gesturechange', jestSurdu, ayar)
    return () => {
      alan.removeEventListener('wheel', teker, ayar)
      alan.removeEventListener('touchstart', dokunmaBasladi, ayar)
      alan.removeEventListener('touchmove', dokunmaSurdu, ayar)
      alan.removeEventListener('touchend', dokunmaBitti)
      alan.removeEventListener('touchcancel', dokunmaBitti)
      alan.removeEventListener('gesturestart', jestBasladi, ayar)
      alan.removeEventListener('gesturechange', jestSurdu, ayar)
    }
  }, [yakinlas, uygula])

  const tus = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === '+' || e.key === '=') { e.preventDefault(); yakinlas(basamakla(olcekRef.current, 1)) }
    else if (e.key === '-') { e.preventDefault(); yakinlas(basamakla(olcekRef.current, -1)) }
    else if (e.key === '0') { e.preventDefault(); sigdir() }
  }

  const { genislik, yukseklik } = olcu
  return (
    <div className={`yakin ${className}`} data-test="yakinlastirma">
      {/* Kaydırılan alan klavyeyle de kaydırılabilsin diye odaklanır. */}
      <div className="yakin-alan" ref={alanRef} tabIndex={0} role="region" aria-label={etiket} onKeyDown={tus}
        data-test="yakin-alan">
        <div className="yakin-boy" style={{ width: genislik ? genislik * olcek : undefined, height: yukseklik * olcek || undefined }}>
          <div className="yakin-ic" ref={icRef}
            style={{ width: genislik || '100%', transform: olcek === 1 ? undefined : `scale(${olcek})` }}>
            {children}
          </div>
        </div>
        {/* İçeriğin sonu sağ alttaki araçların altında kalmasın: sona kadar kaydırınca araçların üstüne çıkar. */}
        <div className="yakin-pay" aria-hidden="true" />
      </div>
      <div className="yakin-araclar" role="group" aria-label="Yakınlaştırma">
        <button type="button" className="yakin-dugme" onClick={() => yakinlas(basamakla(olcek, -1))}
          disabled={olcek <= YAKINLASTIRMA.enAz} aria-label="Uzaklaştır" title="Uzaklaştır (−)" data-test="yakin-eksi">
          <Simge ad="eksi" boyut={18} />
        </button>
        <span className="yakin-olcek sayi" data-test="yakin-olcek">{olcekYazisi(olcek)}</span>
        <button type="button" className="yakin-dugme" onClick={() => yakinlas(basamakla(olcek, 1))}
          disabled={olcek >= YAKINLASTIRMA.enCok} aria-label="Yakınlaştır" title="Yakınlaştır (+)" data-test="yakin-arti">
          <Simge ad="arti" boyut={18} />
        </button>
        <button type="button" className="yakin-dugme yakin-sigdir" onClick={sigdir} title="İlk hâline döndür (0)"
          data-test="yakin-sigdir">
          Sığdır
        </button>
      </div>
    </div>
  )
}

// Canlı sinyal grafiği (brief §8; tasarım tuvali "Grafik"): her çift bir çizgi (iki kişinin renkleri, dönüşümlü),
// eşik yatay kesikli çizgi, eşik üstü bölge NÖTR tonda (yeşil değil — eşik üstü ≠ birlikte; Şevval kararı),
// üzerine gelince o anın değerleri (koyu ipucu). Eksen sabit: veri gelince oynamaz.
// Geniş kapta sağda "ÇİFT · ŞU AN" göstergesi (çizgi sonu etiketinin yerine); satıra gelince / dokununca çizgi
// öne çıkar. Dar kapta çizgi sonunda kart no ("3 · 4") ve gösterge grafiğin altında.
// Okunabilirlik (Şevval kararı 2026-10): varsayılan yalnız 1 dk+ birlikte sayılan çiftler (girip çıkan yok),
// çizgi 10 sn ortancası (sistemin karar verdiği değer). Hangi çiftlerin çizileceği üst bileşende hesaplanır
// (veri = grafikSerileri(...)): "Tümünü göster" araç satırında.
import { useEffect, useRef, useState } from 'react'
import {
  olcekX, olcekY, xdenSaniye, etiketleriAyir, anlikDegerler, ciftEtiketi, ciftAdi, grafikYuksekligi, Y_UST,
} from '../../api/grafik.js'
import { dbmYazisi } from '../../api/sinyal.js'
import { kisaAd } from '../../api/ad.js'

// Grafik kabın gerçek piksel genişliğinde çizilir (ölçeklenmez): yazılar her ekranda gerçek boyutunda kalır.
// SAG_DAR: çizgi sonundaki en uzun etiket "99 · 98" (iki nokta + 7 harf, 14 px eşaralıklı) sığsın.
const SOL = 44, SAG_DAR = 96, SAG_GENIS = 12, UST = 10, ALT = 26
const LEJANT_GENIS = 280, LEJANT_ARA = 24, LEJANT_SAGDA = 760 // kap bu genişlikten genişse gösterge sağda
const IZGARA = [-90, -80, -70, -60, -50, -40]
const NOTR = 'var(--metin-soluk)'
const eksi = (s) => s.replace('-', '−')

export default function SinyalGrafigi({ veri, hepsi = false, esik, pencere, kisiId = null, tamEkran = false }) {
  const { seriler, toplam, birlikteSayisi } = veri
  const [imlec, setImlec] = useState(null) // saniyeÖnce
  const [uzerinde, setUzerinde] = useState(null) // üzerine gelinen çiftin anahtarı
  const [sabit, setSabit] = useState(null) // göstergede dokunularak seçilen çift
  const [genislik, setGenislik] = useState(900)
  const [ekranY, setEkranY] = useState(() => window.innerHeight)
  const kapRef = useRef(null)
  useEffect(() => {
    const ro = new ResizeObserver(([g]) => setGenislik(Math.round(g.contentRect.width)))
    ro.observe(kapRef.current)
    const boyut = () => setEkranY(window.innerHeight)
    window.addEventListener('resize', boyut)
    return () => { ro.disconnect(); window.removeEventListener('resize', boyut) }
  }, [])
  // Sabitlenen çift listeden düşerse seçim bırakılır.
  useEffect(() => {
    if (sabit && !seriler.some((s) => s.anahtar === sabit)) setSabit(null)
  }, [sabit, seriler])

  const sagda = genislik >= LEJANT_SAGDA
  const cizimGenisligi = sagda ? genislik - LEJANT_GENIS - LEJANT_ARA : genislik
  const SAG = sagda ? SAG_GENIS : SAG_DAR
  // Çizim alanı kaba sığar (en dar telefonda 320 px'te ~110 px): eskiden en az 160 px'ti, 360 px'ten dar ekranda
  // etiketler kartın dışına taşıyordu (21.12.2026).
  const G = Math.max(100, cizimGenisligi - SOL - SAG)
  const dar = G < 150 // kısa yazılar
  const Y = grafikYuksekligi(genislik, ekranY, tamEkran)
  const odak = uzerinde ?? sabit

  const x = (sn) => SOL + olcekX(sn, G, pencere)
  const y = (v) => UST + olcekY(v, Y)
  const yol = (s) => s.noktalar.map(([sn, v], i) => `${i ? 'L' : 'M'}${x(sn).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const etiketY = sagda ? [] : etiketleriAyir(seriler.map((s) => y(s.son)), 18, UST + 6, UST + Y - 2)
  const odakAyarla = (anahtar) => ({ onPointerEnter: () => setUzerinde(anahtar), onPointerLeave: () => setUzerinde(null) })
  const anlik = imlec === null ? [] : anlikDegerler(seriler, imlec)
  const gizli = Math.max(0, toplam - seriler.length)

  function hareket(e) {
    const vx = e.clientX - e.currentTarget.getBoundingClientRect().left - SOL
    setImlec(vx < 0 || vx > G ? null : xdenSaniye(vx, G, pencere))
  }

  let icerik
  if (toplam === 0) {
    icerik = (
      <div className="grafik-bos" data-test="grafik-bos">
        <h3>{kisiId ? 'Bu kişinin şu an duyulan çifti yok' : 'Şu an duyulan çift yok'}</h3>
        <p>Kartlar birbirine yaklaştığında çizgileri burada belirir.</p>
      </div>
    )
  } else if (seriler.length === 0) {
    icerik = (
      <div className="grafik-bos" data-test="grafik-birlikte-yok">
        <h3>Şu an 1 dakikadan uzun yakın duran çift yok</h3>
        <p>Bütün çiftleri görmek için “Tümünü göster”.</p>
      </div>
    )
  } else {
    icerik = (
      <div className={`grafik-govde ${sagda ? 'grafik-govde--sagda' : ''}`}>
        <div className="grafik-kutu" onPointerMove={hareket} onPointerLeave={() => setImlec(null)}>
          <svg data-odak={odak || undefined} width={SOL + G + SAG} height={UST + Y + ALT} viewBox={`0 0 ${SOL + G + SAG} ${UST + Y + ALT}`} role="img"
            aria-label={`Son ${pencere} saniyede ${seriler.length} çiftin sinyal gücü; eşik ${esik} dBm. Değerler “Çift · Şu an” göstergesinde.`}>
            {/* eşik üstü bölge: nötr ton */}
            <rect x={SOL} y={y(Y_UST)} width={G} height={y(esik) - y(Y_UST)} className="grafik-bolge" />
            {IZGARA.map((v) => (
              <g key={v}>
                <line x1={SOL} x2={SOL + G} y1={y(v)} y2={y(v)} className="grafik-izgara" />
                <text x={SOL - 8} y={y(v) + 4} className="grafik-eksen" textAnchor="end">{eksi(String(v))}</text>
              </g>
            ))}
            {/* Dar grafikte ara zaman yazıları üst üste biner: yalnız baş ve son. */}
            {(G < 380 ? [pencere, 0] : [pencere, pencere * 2 / 3, pencere / 3, 0]).map((sn) => (
              <text key={sn} x={x(sn)} y={UST + Y + 18} className="grafik-eksen"
                textAnchor={sn === 0 ? 'end' : sn === pencere ? 'start' : 'middle'}>
                {sn === 0 ? 'şimdi' : `${Math.round(sn)} sn${dar ? '' : ' önce'}`}
              </text>
            ))}
            <text x={SOL + 8} y={y(Y_UST) + 16} className="grafik-bolge-yazi">{dar ? 'yakın' : 'eşik üstü — yakın'}</text>

            {seriler.map((s) => (
              // Eşik altındaki çift soluk: göz önce "yakın" sayılanlara gider.
              <g key={s.anahtar} data-test="grafik-cizgi" data-cift={s.anahtar} data-ust={s.son >= esik || undefined}
                className={`grafik-seri ${s.son >= esik ? '' : 'grafik-seri--alt'} ${odak === s.anahtar ? 'grafik-seri--odak' : ''}`}
                {...odakAyarla(s.anahtar)}>
                <path d={yol(s)} className="grafik-vurus" />
                <path d={yol(s)} className="grafik-cizgi" stroke={s.a.color ?? NOTR} />
                <path d={yol(s)} className="grafik-cizgi grafik-cizgi--ikinci" stroke={s.b.color ?? NOTR} />
              </g>
            ))}

            <line x1={SOL} x2={SOL + G} y1={y(esik)} y2={y(esik)} className="grafik-esik" data-test="grafik-esik" />
            <text x={SOL + 8} y={y(esik) + 16} className="grafik-esik-yazi">eşik {eksi(String(esik))}</text>

            {!sagda && seriler.map((s, i) => (
              <g key={s.anahtar} data-test="grafik-etiket"
                className={`grafik-etiket grafik-seri ${s.son >= esik ? '' : 'grafik-seri--alt'} ${odak === s.anahtar ? 'grafik-seri--odak' : ''}`}
                {...odakAyarla(s.anahtar)}>
                <line x1={x(s.noktalar[s.noktalar.length - 1][0])} x2={SOL + G + 6}
                  y1={y(s.son)} y2={etiketY[i]} className="grafik-etiket-bag" />
                <circle cx={SOL + G + 12} cy={etiketY[i]} r={4} fill={s.a.color ?? NOTR} />
                <circle cx={SOL + G + 22} cy={etiketY[i]} r={4} fill={s.b.color ?? NOTR} />
                <text x={SOL + G + 30} y={etiketY[i] + 4} className="grafik-etiket-yazi">{ciftEtiketi(s)}</text>
              </g>
            ))}

            {imlec !== null && <line x1={x(imlec)} x2={x(imlec)} y1={UST} y2={UST + Y} className="grafik-imlec" />}
          </svg>

          {imlec !== null && (
            <div className="grafik-ipucu" role="status" data-test="grafik-ipucu"
              style={{ left: `${Math.min(80, Math.max(20, (x(imlec) / (SOL + G + SAG)) * 100))}%` }}>
              <p className="grafik-ipucu-zaman">{Math.round(imlec)} sn önce</p>
              {anlik.length === 0 ? (
                <p className="grafik-ipucu-bos">Bu anda duyulan çift yok.</p>
              ) : (
                <ul>
                  {anlik.map(({ seri, deger }) => (
                    <li key={seri.anahtar}>
                      <span className="sayi grafik-ipucu-deger">{eksi(dbmYazisi(deger))}</span>
                      <span className="grafik-nokta" style={{ background: seri.a.color ?? NOTR }} />
                      <span className="grafik-nokta" style={{ background: seri.b.color ?? NOTR }} />
                      <span className="grafik-ipucu-cift">{ciftAdi(seri)}</span>
                      <span className={`grafik-ipucu-durum ${deger >= esik ? 'grafik-ipucu-durum--ust' : ''}`}>
                        {deger >= esik ? 'eşik üstü' : 'altı'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="grafik-lejant" data-test="grafik-lejant" style={sagda ? { maxHeight: UST + Y + ALT } : undefined}>
          <div className="grafik-lejant-bas" aria-hidden="true"><span>Çift</span><span>Şu an</span></div>
          <ul aria-label="Çizilen çiftler ve şu anki değerleri">
            {seriler.map((s) => (
              <li key={s.anahtar}>
                <button type="button" data-test="grafik-lejant-satir"
                  className={`grafik-lejant-satir ${odak === s.anahtar ? 'grafik-lejant-satir--odak' : ''}`}
                  aria-pressed={sabit === s.anahtar}
                  onClick={() => setSabit((o) => (o === s.anahtar ? null : s.anahtar))}
                  onFocus={() => setUzerinde(s.anahtar)} onBlur={() => setUzerinde(null)}
                  {...odakAyarla(s.anahtar)}>
                  <span className="grafik-lejant-renk" aria-hidden="true">
                    <span className="grafik-nokta" style={{ background: s.a.color ?? NOTR }} />
                    <span className="grafik-nokta" style={{ background: s.b.color ?? NOTR }} />
                  </span>
                  <span className="grafik-lejant-adlar">
                    <strong>{kisaAd(s.a)}</strong>
                    <span>{kisaAd(s.b)}</span>
                  </span>
                  <span className={`sayi grafik-lejant-deger ${s.son >= esik ? '' : 'grafik-lejant-deger--alt'}`}>
                    {eksi(dbmYazisi(s.son))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {gizli > 0 && (
            <p className="grafik-lejant-dip" data-test="grafik-gizli">
              <span aria-hidden="true">—</span> {hepsi || kisiId ? `Diğer ${gizli} çift` : `Diğer ${gizli} çift (1 dakikadan kısa ya da eşik altı)`}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="grafik" ref={kapRef} data-test="sinyal-grafigi">
      {toplam > 0 && (
        <p className="grafik-ozet" data-test="grafik-ozet">
          {kisiId ? <><strong>{seriler.length}</strong> çift gösteriliyor.</>
            : hepsi ? <>Duyulan <strong>{toplam}</strong> çiftin hepsi gösteriliyor.</>
            : <>
                1 dakikadan uzun yakın duran <strong>{birlikteSayisi}</strong> çift
                {birlikteSayisi > seriler.length && <>; ilk {seriler.length} tanesi (kişi seçerek daraltın)</>}
                {' '}· toplam <strong>{toplam}</strong> çift duyuluyor.
              </>}
        </p>
      )}
      {icerik}
    </div>
  )
}

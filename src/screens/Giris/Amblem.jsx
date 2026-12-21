// Giriş ekranının logosu: Triobs dikey logosu (uc-evre/TriObs-dikey-acik.svg düzeni) — üstte üç evreli sembol
// (hilal, yarım ay, altın dolunay), altında TRIOBS yazısı. Satır içi SVG: ekran açılınca bir kez canlanır (zaman
// çizelgesi api/amblem.js'te, mobil uygulamayla aynı; döngü yok). "Hareketi azalt" açıksa son kare hemen görünür
// (tokens.css bütün canlandırmaları kapatır; öğelerin kendi stili son karedir). Ekran okuyucu "Triobs" okur.
import { AMBLEM, sirali, zamanStili } from '../../api/amblem.js'
import { HARFLER, O_AYI, SEMBOL, harfDonusumu } from '../../components/Marka.jsx'

// Çizim TriObs-dikey-*.svg'nin birimleriyle yapılır ve yarı boyda gösterilir: kök birim = 1 CSS pikseli
// (harflerin 8 px yükselişi gerçekten 8 px olsun). Kutu: sembolün tepesinden (parıltı payıyla) yazının dibine.
const OLCEK = 0.5
const KUTU = { x: 40, y: 44, genislik: 463, yukseklik: 208 }
const KOK = `scale(${OLCEK}) translate(${-KUTU.x} ${-KUTU.y})`
const SEMBOL_YERI = `${KOK} translate(144 40) scale(2.118)`
const YAZI_YERI = `${KOK} translate(40 179.7) scale(0.1)`
const HALKA_R = 12.5
const HALKA_CEVRE = Math.ceil(2 * Math.PI * HALKA_R) // çizgi bu uzunlukta kesik: kayınca halka çizilir

const KOK_STILI = {
  '--amblem-egri': AMBLEM.egri,
  '--amblem-yukselme': `${AMBLEM.harf.yukselmePx}px`,
  '--amblem-dolunay-bas': AMBLEM.dolunayOlcek[0],
  '--amblem-dolunay-tepe': AMBLEM.dolunayOlcek[1],
  '--amblem-parilti-olcek': AMBLEM.parilti.olcek,
  '--amblem-parilti-opaklik': AMBLEM.parilti.opaklik,
  '--amblem-halka-cevre': HALKA_CEVRE,
}
const tekZaman = (adim) => zamanStili({ gecikmeMs: adim.basMs, sureMs: adim.sureMs })

export default function Amblem() {
  const genislik = KUTU.genislik * OLCEK
  const yukseklik = KUTU.yukseklik * OLCEK
  return (
    <svg className="amblem" viewBox={`0 0 ${genislik} ${yukseklik}`} width={genislik} height={yukseklik}
      role="img" aria-label="Triobs" focusable="false" style={KOK_STILI} data-test="amblem">
      <g transform={SEMBOL_YERI}>
        {/* Üç ince halka saat 12'den (−90°) saat yönünde çizilir. Üçüncüsü dolunayın altında kalır. */}
        {SEMBOL.halkalar.map((cx, i) => (
          <circle key={cx} className="amblem-halka" cx={cx} cy={20} r={HALKA_R} transform={`rotate(-90 ${cx} 20)`}
            style={zamanStili(sirali(AMBLEM.halka, i))} />
        ))}
        <circle className="amblem-parilti marka-altin" {...SEMBOL.dolunay} style={tekZaman(AMBLEM.parilti)} />
        <path className="amblem-evre marka-murekkep" d={SEMBOL.hilal} style={zamanStili(sirali(AMBLEM.evre, 0))} />
        <path className="amblem-evre marka-murekkep" d={SEMBOL.yarim} style={zamanStili(sirali(AMBLEM.evre, 1))} />
        <circle className="amblem-dolunay marka-altin" {...SEMBOL.dolunay} style={zamanStili(sirali(AMBLEM.evre, 2))} />
      </g>
      {HARFLER.map((h, i) => (
        <g key={h.harf} className="amblem-harf" style={zamanStili(sirali(AMBLEM.harf, i))}>
          {/* O'nun altın yarısı harfle birlikte yükselir; harflerden sonra alttan yukarı açılır (gecikmesi de
              sayfanın açılışından sayılır). */}
          {h.harf === 'O' && (
            <path className="amblem-o-ayi marka-altin" d={O_AYI} transform={YAZI_YERI} style={tekZaman(AMBLEM.oAyi)} />
          )}
          <path className="marka-murekkep" d={h.d} transform={`${YAZI_YERI} ${harfDonusumu(h.x)}`} />
        </g>
      ))}
    </svg>
  )
}

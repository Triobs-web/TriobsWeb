// Triobs marka çizimleri: yazı logosu (T R I O B S; O'nun içinin sağ yarısı altın ay) ve giriş ekranının üç evreli
// sembolü (hilal, yarım ay, altın dolunay). Kaynak: Şevval'in logo klasörü (uc-evre/TriObs-yazi-*.svg,
// TriObs-sembol-*.svg, TriObs-dikey-*.svg). Harfler Jost'tan çizgiye çevrilmiştir: yazı tipi gerekmez, çevrimdışı çalışır.
// Renkler token'dan (--marka-murekkep, --marka-altin; Marka.css). Mobildeki TriobsLogo ile aynı çizim.
import './Marka.css'

// Harflerin glif yolları (yazı tipi birimi; y yukarı). Her harf `x`'e taşınır ve y ekseni çevrilir (harfDonusumu).
export const HARFLER = [
  { harf: 'T', x: 0, d: 'M10 620H190V0H275V620H455V700H10Z' },
  { harf: 'R', x: 765, d: 'M205 345 445 0H550L300 345ZM80 700V0H165V700ZM127 625H270Q315 625 349.5 609.0Q384 593 403.5 563.0Q423 533 423 490Q423 447 403.5 417.0Q384 387 349.5 371.0Q315 355 270 355H127V280H270Q338 280 391.5 305.5Q445 331 476.5 378.5Q508 426 508 490Q508 555 476.5 602.0Q445 649 391.5 674.5Q338 700 270 700H127Z' },
  { harf: 'I', x: 1625, d: 'M80 700V0H165V700Z' },
  { harf: 'O', x: 2170, d: 'M130 350Q130 429 164.5 491.0Q199 553 259.0 589.0Q319 625 395 625Q472 625 531.5 589.0Q591 553 625.5 491.0Q660 429 660 350Q660 271 625.5 209.0Q591 147 531.5 111.0Q472 75 395 75Q319 75 259.0 111.0Q199 147 164.5 209.0Q130 271 130 350ZM40 350Q40 274 66.5 208.0Q93 142 141.0 93.5Q189 45 254.0 17.5Q319 -10 395 -10Q472 -10 536.5 17.5Q601 45 649.0 93.5Q697 142 723.5 208.0Q750 274 750 350Q750 427 723.5 492.5Q697 558 649.0 606.5Q601 655 536.5 682.5Q472 710 395 710Q319 710 254.0 682.5Q189 655 141.0 606.5Q93 558 66.5 492.5Q40 427 40 350Z' },
  { harf: 'B', x: 3260, d: 'M147 370H260Q323 370 369.5 388.0Q416 406 442.0 441.0Q468 476 468 525Q468 585 442.0 623.5Q416 662 369.5 681.0Q323 700 260 700H80V0H270Q338 0 391.5 22.5Q445 45 476.5 90.5Q508 136 508 205Q508 253 490.0 288.0Q472 323 439.5 345.5Q407 368 364.0 379.0Q321 390 270 390H147V343H270Q304 343 332.0 334.5Q360 326 380.5 309.0Q401 292 412.0 267.0Q423 242 423 210Q423 167 403.5 137.0Q384 107 349.5 91.0Q315 75 270 75H165V625H260Q313 625 348.0 597.5Q383 570 383 520Q383 487 367.0 464.0Q351 441 323.0 429.0Q295 417 260 417H147Z' },
  { harf: 'S', x: 4118, d: 'M106 212 38 166Q61 120 97.5 79.5Q134 39 182.5 14.5Q231 -10 288 -10Q330 -10 368.5 4.0Q407 18 437.5 44.0Q468 70 485.5 107.0Q503 144 503 190Q503 238 486.0 272.5Q469 307 442.5 331.5Q416 356 385.0 372.0Q354 388 326 398Q265 419 229.5 440.5Q194 462 179.0 486.5Q164 511 164 540Q164 574 190.0 601.5Q216 629 273 629Q314 629 342.5 613.0Q371 597 391.0 572.0Q411 547 424 521L497 563Q480 600 450.0 633.5Q420 667 377.5 688.5Q335 710 278 710Q219 710 173.0 686.5Q127 663 101.0 622.0Q75 581 75 529Q75 481 93.5 448.0Q112 415 141.0 392.5Q170 370 202.0 355.5Q234 341 260 332Q300 318 335.5 300.5Q371 283 393.0 255.0Q415 227 415 180Q415 132 381.0 101.0Q347 70 291 70Q249 70 216.0 88.0Q183 106 156.5 138.0Q130 170 106 212Z' },
]
export const harfDonusumu = (x) => `translate(${x} 700) scale(1 -1)`

// O'nun içindeki altın yarım ay (y aşağı). Harflerden önce ve 3 birim büyük çizilir: kenarı O'nun halkasının altında
// kalır, aradan zemin sızmaz (mobil TriobsLogo ile aynı; özgün yol "M2565 75 A265 275 0 0 1 2565 625 Z").
export const O_AYI = 'M2565 72A268 278 0 0 1 2565 628Z'

// Yazının kutusu: T'nin solundan S'nin sağına, O ve S'nin taşan uçları dahil.
const YAZI_KUTUSU = '10 -10 4611 720'

/** Yazı logosu (üst menü, etkinlik seçici). Boyu CSS'ten; ekran okuyucu "Triobs" okur. */
export function MarkaYazisi({ className = '' }) {
  return (
    <svg className={`marka-yazisi ${className}`} viewBox={YAZI_KUTUSU} role="img" aria-label="Triobs" focusable="false">
      <path className="marka-altin" d={O_AYI} />
      <g className="marka-murekkep">
        {HARFLER.map((h) => <path key={h.harf} d={h.d} transform={harfDonusumu(h.x)} />)}
      </g>
    </svg>
  )
}

// Üç evreli sembol (kendi biriminde, 120 × 40): üç ince halka, hilal, yarım ay ve altın dolunay.
export const SEMBOL = {
  halkalar: [20, 60, 100], // halka merkezleri (cy 20, r 12.5)
  hilal: 'M20 7.5A12.5 12.5 0 0 1 20 32.5A6 12.5 0 0 0 20 7.5Z',
  yarim: 'M60 7.5A12.5 12.5 0 0 1 60 32.5Z',
  dolunay: { cx: 100, cy: 20, r: 13 },
}

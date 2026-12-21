// Giriş ekranındaki Triobs logosunun açılış hareketi (Şevval, 21.12.2026; mobil uygulama aynı zaman çizelgesini
// Flutter'da uygular — süreler burada tek yerde, ikisi aynı kalmalı). Toplam 1,6 sn, ease-out-cubic, döngü yok:
//   0–360 ms     üç ince halka saat 12'den saat yönünde çizilir (her biri 180 ms, 90 ms arayla)
//   250–750 ms   evreler sırayla dolar: hilal, yarım ay, sonra altın dolunay 0,4 → 1,04 → 1,0 büyüyüp belirir
//                (her biri 200 ms, 150 ms arayla; 1,04'e ve tam opaklığa sürenin %70'inde varır). Dolunayın altındaki
//                üçüncü halka 750 ms'den sonra gizlenir (dolunay onu örter)
//   700–1225 ms  T R I O B S harfleri 8 px aşağıdan yükselip belirir (her biri 300 ms, 45 ms arayla)
//   1000–1300 ms O'nun içindeki altın yarım ay alttan yukarı açılır (en son)
//   1300–1600 ms dolunayda tek bir yumuşak altın parıltı: halka yarıçapı ×1,0 → 1,35, opaklık 0,25 → 0; dolunayın
//                ARKASINDA, ~1,5 birim bulanık (sembolün 120 × 40 biriminde)
// "Hareketi azalt" açıksa son kare hemen görünür. Saf veri; çizim screens/Giris/Amblem.jsx'te.

export const AMBLEM = Object.freeze({
  toplamMs: 1600,
  egri: 'cubic-bezier(0.33, 1, 0.68, 1)', // ease-out-cubic
  halka: { basMs: 0, sureMs: 180, aralikMs: 90 },
  evre: { basMs: 250, sureMs: 200, aralikMs: 150 },
  dolunayOlcek: [0.4, 1.04, 1], // başta, tepe (sürenin %70'i; opaklık da orada 1), sonda
  dolunayTepe: 0.7,
  sonHalkaGizlenirMs: 750, // üçüncü halka dolunayın altında kalınca
  harf: { basMs: 700, sureMs: 300, aralikMs: 45, yukselmePx: 8 },
  oAyi: { basMs: 1000, sureMs: 300 },
  parilti: { basMs: 1300, sureMs: 300, olcek: 1.35, opaklik: 0.25, bulaniklik: 1.5 },
})

/** Bir dizinin i. öğesinin zamanı: {gecikmeMs, sureMs}. */
export function sirali(adim, i) {
  return { gecikmeMs: adim.basMs + adim.aralikMs * i, sureMs: adim.sureMs }
}

/** Canlandırma için satır içi stil (gecikme ve süre). */
export function zamanStili({ gecikmeMs, sureMs }) {
  return { animationDelay: `${gecikmeMs}ms`, animationDuration: `${sureMs}ms` }
}

/** Bütün zaman çizelgesi (sırayla): [{ad, gecikmeMs, sureMs}] — test ve belge için. */
export function amblemCizelgesi() {
  const tek = (ad, adim) => ({ ad, gecikmeMs: adim.basMs, sureMs: adim.sureMs })
  return [
    ...[0, 1, 2].map((i) => ({ ad: `halka-${i + 1}`, ...sirali(AMBLEM.halka, i) })),
    ...['hilal', 'yarim', 'dolunay'].map((ad, i) => ({ ad, ...sirali(AMBLEM.evre, i) })),
    ...['T', 'R', 'I', 'O', 'B', 'S'].map((ad, i) => ({ ad: `harf-${ad}`, ...sirali(AMBLEM.harf, i) })),
    tek('o-ayi', AMBLEM.oAyi),
    tek('parilti', AMBLEM.parilti),
  ]
}

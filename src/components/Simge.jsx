// Çizgi simgeler (24 × 24 ızgara, yuvarlak uçlu çizgi): mobil uygulamanın simge diliyle aynı
// (saasBridgeMobil lib/bilesenler/simge.dart). Simge süstür; anlamı yanındaki yazı ya da
// kapsayan öğenin aria-label'ı taşır.
const CIZIMLER = {
  pano: { kalinlik: 1.8, govde: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" />
    </>
  ) },
  // Yaka kartı: askı yuvalı kart, içinde kişi.
  kart: { govde: (
    <>
      <rect x="5" y="6.5" width="14" height="14" rx="2.5" />
      <path d="M9.5 6.5V4.8a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.7M9 16.8c.5-1.6 1.6-2.4 3-2.4s2.5.8 3 2.4" />
      <circle cx="12" cy="11.4" r="1.7" />
    </>
  ) },
  // Kurulum: iki ayar sürgüsü.
  kurulum: { govde: (
    <>
      <path d="M4 8h7.5M16.5 8H20M4 16h3.5M12.5 16H20" />
      <circle cx="14" cy="8" r="2.5" />
      <circle cx="10" cy="16" r="2.5" />
    </>
  ) },
  rapor: { kalinlik: 2.4, govde: <path d="M5 20v-8M12 20V4M19 20v-5" /> },
  kisi: { govde: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ) },
}

export const SIMGELER = Object.keys(CIZIMLER)

export default function Simge({ ad, boyut = 20 }) {
  const cizim = CIZIMLER[ad]
  if (!cizim) return null
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={cizim.kalinlik ?? 1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {cizim.govde}
    </svg>
  )
}

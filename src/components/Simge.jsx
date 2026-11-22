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
  // Kurulum: iki ayar sürgüsü (mobildeki "ayar" simgesi).
  kurulum: { govde: (
    <>
      <path d="M4 8h7M17 8h3M4 16h3M13 16h7" />
      <circle cx="14" cy="8" r="2.6" />
      <circle cx="10" cy="16" r="2.6" />
    </>
  ) },
  eksi: { kalinlik: 2.2, govde: <path d="M6 12h12" /> },
  arti: { kalinlik: 2.2, govde: <path d="M12 6v12M6 12h12" /> },
  sinyal: { govde: <path d="M3 13h3.5l2.5-6 4 11 3-7.5 1.5 2.5H21" /> },
  salon: { govde: (
    <>
      <circle cx="9" cy="12" r="5" />
      <circle cx="15" cy="12" r="5" />
    </>
  ) },
  rapor: { kalinlik: 2.4, govde: <path d="M5 20v-8M12 20V4M19 20v-5" /> },
  kisi: { govde: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ) },
  sagOk: { kalinlik: 2, govde: <path d="M5 12h14M13 6l6 6-6 6" /> },
  onay: { kalinlik: 2.4, govde: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  zil: { govde: <path d="M6.5 16.5v-5.5a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14l1.5-2zM10.2 20.8a2 2 0 0 0 3.6 0" /> },
  uyari: { kalinlik: 2, govde: <path d="M12 4.5l8.5 14.5h-17L12 4.5zM12 10v4.5M12 17.2v.1" /> },
  goz: { govde: (
    <>
      <path d="M2.5 12c2.2-4.3 5.5-6.5 9.5-6.5s7.3 2.2 9.5 6.5c-2.2 4.3-5.5 6.5-9.5 6.5s-7.3-2.2-9.5-6.5z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ) },
  gozKapali: { govde: (
    <>
      <path d="M2.5 12c2.2-4.3 5.5-6.5 9.5-6.5s7.3 2.2 9.5 6.5c-2.2 4.3-5.5 6.5-9.5 6.5s-7.3-2.2-9.5-6.5z" />
      <circle cx="12" cy="12" r="3" />
      <path d="M4.5 4.5l15 15" />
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

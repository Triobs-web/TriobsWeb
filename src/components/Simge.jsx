// Çizgi simgeler (24 × 24 ızgara, yuvarlak uçlu, 1,6 kalınlık): tasarım tuvalindeki simge diliyle aynı.
// Simge süstür; anlamı yanındaki yazı ya da kapsayan öğenin aria-label'ı taşır.
const CIZIMLER = {
  pano: { govde: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </>
  ) },
  // Yaka kartı: kart, içinde kişi.
  kart: { govde: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <circle cx="12" cy="10.5" r="2.5" />
      <path d="M8.5 17c.8-1.6 2-2.4 3.5-2.4s2.7.8 3.5 2.4" />
    </>
  ) },
  grafik: { govde: <path d="M4 4.5V19.5H20M7.5 15l3.5-4.5 3 2.5 4.5-6.5" /> },
  // Ayar sürgüleri (eşik, kalibrasyon).
  kurulum: { govde: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ) },
  eksi: { kalinlik: 1.8, govde: <path d="M5 12h14" /> },
  arti: { kalinlik: 1.8, govde: <path d="M12 5v14M5 12h14" /> },
  sinyal: { govde: <path d="M3 13h3.5l2.5-6 4 11 3-7.5 1.5 2.5H21" /> },
  // Temassız okuma dalgaları (kart okutma).
  nfc: { kalinlik: 1.7, govde: <path d="M7 9a5 5 0 0 1 0 6M11 6.5a9 9 0 0 1 0 11M15 4a13 13 0 0 1 0 16" /> },
  salon: { govde: (
    <>
      <circle cx="9" cy="12" r="5" />
      <circle cx="15" cy="12" r="5" />
    </>
  ) },
  rapor: { govde: <path d="M5 20v-8M12 20V4M19 20v-5" /> },
  kisi: { govde: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c1.2-3.5 3.8-5.2 7-5.2s5.8 1.7 7 5.2" />
    </>
  ) },
  kisiEkle: { govde: (
    <>
      <circle cx="10" cy="8" r="3.5" />
      <path d="M3.5 20c1-3.4 3.4-5.2 6.5-5.2 1.3 0 2.5.3 3.5.9M18 14v6M15 17h6" />
    </>
  ) },
  sagOk: { kalinlik: 1.8, govde: <path d="M5 12h14M13 6l6 6-6 6" /> },
  solOk: { kalinlik: 1.8, govde: <path d="M19 12H5M11 6l-6 6 6 6" /> },
  ileri: { govde: <path d="m9 6 6 6-6 6" /> },
  daha: { kalinlik: 2.6, govde: <path d="M5.5 12h.01M12 12h.01M18.5 12h.01" /> }, // ⋯ (diğer eylemler menüsü)
  asagi: { kalinlik: 1.8, govde: <path d="m6 9 6 6 6-6" /> },
  onay: { kalinlik: 2, govde: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  kapat: { kalinlik: 1.7, govde: <path d="M6 6l12 12M18 6 6 18" /> },
  zil: { govde: <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0" /> },
  uyari: { kalinlik: 1.8, govde: <path d="M12 4.5l8.5 14.5h-17L12 4.5zM12 10v4.5M12 17.2v.1" /> },
  cikis: { govde: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10" /> },
  takvim: { govde: <path d="M5.5 5h13a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 3v4M16 3v4M3.5 10h17" /> },
  konum: { govde: (
    <>
      <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.5" r="2.5" />
    </>
  ) },
  saat: { govde: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ) },
  // Yeni sekmede açılır.
  disari: { kalinlik: 1.7, govde: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /> },
  degistir: { govde: <path d="M7 7h12l-3-3M17 17H5l3 3" /> },
  // Şifre: asma kilit.
  kilit: { govde: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </>
  ) },
  buyut: { govde: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /> },
  ara: { govde: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ) },
  yenile: { govde: <path d="M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7" /> },
  indir: { govde: <path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14" /> },
  yazdir: { govde: (
    <>
      <path d="M7 8V4h10v4" />
      <rect x="4" y="8" width="16" height="8" rx="2" />
      <path d="M7 14h10v6H7z" />
    </>
  ) },
  // Dönen yükleniyor yayı (CSS ile döndürülür: .simge-don).
  yukleniyor: { kalinlik: 1.8, govde: <path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5" /> },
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

export default function Simge({ ad, boyut = 20, className }) {
  const cizim = CIZIMLER[ad]
  if (!cizim) return null
  return (
    <svg width={boyut} height={boyut} viewBox="0 0 24 24" fill="none" stroke="currentColor" className={className}
      strokeWidth={cizim.kalinlik ?? 1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {cizim.govde}
    </svg>
  )
}

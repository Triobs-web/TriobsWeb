// Canlı veri bağlamı: uygulamada TEK pano bağlantısı (usePano) kurulur; Pano ve
// Grafik aynı veriyi okur (her ekranın ayrı bağlantı kurması yerine). Grafik ekranı açıkken bağlantı sinyal
// geçmişini de ister (grafik: true; değişince bağlantı yeniden kurulur).
// etkin: false → bağlantı yok, useCanli() null (görevli).
import { createContext, useContext, useMemo } from 'react'
import { usePano } from './usePano.js'

const CanliBaglam = createContext(null)

function Bagli({ grafik, children }) {
  const { durum, baglandi, hata, baglanti } = usePano({ grafik })
  const deger = useMemo(() => ({ durum, baglandi, hata, baglanti }), [durum, baglandi, hata, baglanti])
  return <CanliBaglam.Provider value={deger}>{children}</CanliBaglam.Provider>
}

export function CanliSaglayici({ etkin, grafik = false, children }) {
  if (!etkin) return children
  return <Bagli grafik={grafik}>{children}</Bagli>
}

/** {durum, baglandi, hata, baglanti} — bağlantı yoksa null. */
export const useCanli = () => useContext(CanliBaglam)

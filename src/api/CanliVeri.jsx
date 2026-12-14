// Canlı veri bağlamı: uygulamada TEK pano bağlantısı (usePano) kurulur; üst menüdeki bildirim zili, Pano ve
// Grafik aynı veriyi okur (her ekranın ayrı bağlantı kurması yerine). Grafik ekranı açıkken bağlantı sinyal
// geçmişini de ister (grafik: true; değişince bağlantı yeniden kurulur).
// Vurgulanan kişiler de buradadır: zildeki bir bildirime tıklayınca Pano açılır ve o kişiler parlar.
// etkin: false → bağlantı yok, useCanli() null (görevli, etkinlik seçilmemiş Yönetim).
import { createContext, useContext, useMemo, useState } from 'react'
import { usePano } from './usePano.js'

const CanliBaglam = createContext(null)

function Bagli({ grafik, children }) {
  const { durum, baglandi, hata, baglanti } = usePano({ grafik })
  const [vurgulanan, setVurgulanan] = useState([])
  const deger = useMemo(
    () => ({ durum, baglandi, hata, baglanti, vurgulanan, setVurgulanan }),
    [durum, baglandi, hata, baglanti, vurgulanan],
  )
  return <CanliBaglam.Provider value={deger}>{children}</CanliBaglam.Provider>
}

export function CanliSaglayici({ etkin, grafik = false, children }) {
  if (!etkin) return children
  return <Bagli grafik={grafik}>{children}</Bagli>
}

/** {durum, baglandi, hata, baglanti, vurgulanan, setVurgulanan} — bağlantı yoksa null. */
export const useCanli = () => useContext(CanliBaglam)

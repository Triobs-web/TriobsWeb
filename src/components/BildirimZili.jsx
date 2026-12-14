// Üst menüdeki bildirim zili: rozet okunmamış bildirimleri sayar (son açılıştan yeniler; 99+). Tıklayınca bildirim
// akışı açılır panelde görünür; bir bildirime tıklayınca Pano açılır ve ilgili kişiler parlar (vurgu CanliVeri'de).
// Canlı bağlantı yoksa (görevli, etkinlik seçilmemiş) çizilmez.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useCanli } from '../api/CanliVeri.jsx'
import { useKalici } from '../api/useKalici.js'
import { enYeniZaman, okunmamisSayisi, rozetYazisi } from '../api/bildirim.js'
import { useDisariKapat } from './useDisariKapat.js'
import BildirimAkisi from '../screens/Pano/BildirimAkisi.jsx'
import Simge from './Simge.jsx'

const BOS = []

export default function BildirimZili() {
  const canli = useCanli()
  const [acik, setAcik] = useState(false)
  const [sonGorulen, setSonGorulen] = useKalici('zil.sonGorulen', 0)
  const ref = useRef(null)
  const kapat = useCallback(() => setAcik(false), [])
  useDisariKapat(acik, kapat, ref)

  const alerts = canli?.durum?.alerts ?? BOS
  const enYeni = enYeniZaman(alerts)
  // Panel açıkken gelen bildirimler de görülmüş sayılır.
  useEffect(() => {
    if (acik && enYeni > sonGorulen) setSonGorulen(enYeni)
  }, [acik, enYeni, sonGorulen, setSonGorulen])

  const setVurgulanan = canli?.setVurgulanan
  const bildirimTikla = useCallback((b) => {
    setVurgulanan?.(b.people)
    setAcik(false)
    if (window.location.hash !== '#/' && window.location.hash !== '') window.location.hash = '#/'
  }, [setVurgulanan])

  if (!canli) return null
  const okunmamis = okunmamisSayisi(alerts, sonGorulen)
  const rozet = rozetYazisi(okunmamis)

  return (
    <div className="zil" ref={ref}>
      <button type="button" className="dugme dugme--hayalet dugme--ikon zil-dugme" data-test="zil"
        aria-label={okunmamis ? `Bildirimler, ${okunmamis > 99 ? '99’dan fazla' : okunmamis} okunmamış` : 'Bildirimler'}
        aria-haspopup="dialog" aria-expanded={acik} onClick={() => setAcik((a) => !a)}>
        <Simge ad="zil" boyut={20} />
        {rozet && <span className="zil-rozet sayi" aria-hidden="true" data-test="zil-rozet">{rozet}</span>}
      </button>
      {acik && (
        <div className="zil-panel acilir" role="dialog" aria-label="Bildirimler" data-test="zil-panel">
          <BildirimAkisi alerts={alerts} vurgulanan={canli.vurgulanan} onBildirimTikla={bildirimTikla} />
        </div>
      )}
    </div>
  )
}

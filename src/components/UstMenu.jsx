// Üst menü (tasarım tuvali): solda "Triobs" ve ekranlar (simgeli hap bağlantılar, seçili olan koyu lacivert);
// sağda bildirim zili, kullanıcı (baş harfli yuvarlak + ad + organizasyon) ve Çıkış.
// Telefonda (≤600) ekranlar ekranın altındaki sabit çubuğa iner (simge + ad, eşit sütunlar); ad, organizasyon ve
// Çıkış baş harfli yuvarlağın açtığı hesap menüsüne taşınır. Tek ekranlık rolde (görevli) alt çubuk çizilmez.
import { useCallback, useRef, useState } from 'react'
import Simge from './Simge.jsx'
import BildirimZili from './BildirimZili.jsx'
import { useDisariKapat } from './useDisariKapat.js'
import { rozetHarfleri } from '../api/ad.js'
import './UstMenu.css'

const SEKME_SIMGESI = { pano: 'pano', 'kart-ver': 'kart', kurulum: 'grafik', rapor: 'rapor', yonetim: 'kisi' }

function HesapMenusu({ kullanici, onCikis, harfler }) {
  const [acik, setAcik] = useState(false)
  const ref = useRef(null)
  const kapat = useCallback(() => setAcik(false), [])
  useDisariKapat(acik, kapat, ref)
  return (
    <div className="ust-menu-hesap" ref={ref}>
      <button type="button" className="dugme dugme--hayalet dugme--ikon" aria-label="Hesap menüsü" aria-haspopup="menu"
        aria-expanded={acik} onClick={() => setAcik((a) => !a)} data-test="hesap-menusu">
        <span className="ust-menu-avatar" aria-hidden="true">{harfler}</span>
      </button>
      {acik && (
        <div className="ust-menu-hesap-panel acilir" role="menu" aria-label="Hesap">
          <div className="ust-menu-hesap-kim">
            <strong>{kullanici.ad}</strong>
            {kullanici.orgAd && <span>{kullanici.orgAd}</span>}
          </div>
          <button type="button" role="menuitem" className="ust-menu-hesap-oge" onClick={() => { setAcik(false); onCikis() }}>
            <Simge ad="cikis" boyut={18} />
            <span>Çıkış yap</span>
          </button>
        </div>
      )}
    </div>
  )
}

export default function UstMenu({ menu, rota, kullanici, onCikis }) {
  const harfler = kullanici?.ad ? rozetHarfleri({ ad: kullanici.ad }) : ''
  const altCubuk = menu.length > 1
  return (
    <header className={`ust-menu ${altCubuk ? 'ust-menu--alt-cubuklu' : ''}`}>
      <div className="ust-menu-sol">
        <a className="ust-menu-marka" href={menu[0]?.yol ?? '#/'}>Triobs</a>
        <nav className="ust-menu-nav" aria-label="Ana menü">
          <ul role="list">
            {menu.map((s) => {
              const secili = rota === s.rota
              return (
                <li key={s.rota}>
                  <a href={s.yol} className={`ust-menu-bag ${secili ? 'ust-menu-bag--secili' : ''}`}
                    aria-current={secili ? 'page' : undefined} data-test={`menu-${s.rota}`}>
                    <Simge ad={SEKME_SIMGESI[s.rota]} boyut={16} />
                    <span>{s.etiket}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      <div className="ust-menu-sag">
        <BildirimZili />
        {kullanici && (
          <>
            <div className="ust-menu-kisi">
              <span className="ust-menu-avatar" aria-hidden="true">{harfler}</span>
              <span className="ust-menu-kisi-metin">
                <strong>{kullanici.ad}</strong>
                {kullanici.orgAd && <span>{kullanici.orgAd}</span>}
              </span>
            </div>
            <button type="button" className="dugme dugme--hayalet ust-menu-cikis" onClick={onCikis} data-test="cikis"
              title={kullanici.eposta}>
              <Simge ad="cikis" boyut={16} />
              <span>Çıkış</span>
            </button>
            <HesapMenusu kullanici={kullanici} onCikis={onCikis} harfler={harfler} />
          </>
        )}
      </div>
    </header>
  )
}

// Üst menü (tasarım tuvali): solda Triobs logosu (yazı logosu, components/Marka.jsx) ve ekranlar (simgeli hap
// bağlantılar, seçili olan koyu lacivert); sağda hesap düğmesi (baş harfli yuvarlak; genişte yanında ad ve
// organizasyon). Hesap menüsü: kim, açık etkinlik, "Etkinliği değiştir", "Şifreyi değiştir" ve "Çıkış yap" (mobil
// uygulamadaki Hesap gibi). Etkinlik yalnız buradan
// değiştirilir (Şevval, 20.12.2026; mobil uygulamayla aynı: sayfalardaki "Etkinlik değiştir" düğmeleri kalktı).
// Telefon ve tablette (≤900) ekranlar ekranın altındaki sabit çubuğa iner (simge + ad, eşit sütunlar). Tek ekranlık
// rolde (görevli) alt çubuk çizilmez; hesap menüsü onda da vardır.
import { useCallback, useEffect, useRef, useState } from 'react'
import Simge from './Simge.jsx'
import { MarkaYazisi } from './Marka.jsx'
import { useDisariKapat } from './useDisariKapat.js'
import { rozetHarfleri } from '../api/ad.js'
import './UstMenu.css'

const SEKME_SIMGESI = { pano: 'pano', 'kart-ver': 'kart', kurulum: 'grafik', rapor: 'rapor' }

// Menü öğeleri arasında ↑ ↓ (Home / End) ile gezilir; açılınca ilk öğe odaklanır.
function menuTusu(e, panel) {
  const ogeler = [...(panel?.querySelectorAll('[role="menuitem"]') ?? [])]
  if (!ogeler.length) return
  const i = ogeler.indexOf(document.activeElement)
  const hedef = { ArrowDown: (i + 1) % ogeler.length, ArrowUp: (i - 1 + ogeler.length) % ogeler.length,
    Home: 0, End: ogeler.length - 1 }[e.key]
  if (hedef === undefined) return
  e.preventDefault()
  ogeler[hedef].focus()
}

function HesapMenusu({ kullanici, etkinlik, onEtkinlikDegistir, onSifreDegistir, onCikis }) {
  const [acik, setAcik] = useState(false)
  const ref = useRef(null)
  const panelRef = useRef(null)
  const kapat = useCallback(() => setAcik(false), [])
  useDisariKapat(acik, kapat, ref)
  useEffect(() => { if (acik) panelRef.current?.querySelector('[role="menuitem"]')?.focus() }, [acik])
  const harfler = kullanici.ad ? rozetHarfleri({ ad: kullanici.ad }) : ''
  const sec = (islem) => () => { setAcik(false); islem() }
  return (
    <div className="ust-menu-hesap" ref={ref}>
      <button type="button" className="dugme dugme--hayalet ust-menu-hesap-dugme" aria-haspopup="menu"
        aria-expanded={acik} aria-label={`Hesap menüsü: ${kullanici.ad ?? kullanici.eposta ?? ''}`}
        onClick={() => setAcik((a) => !a)} data-test="hesap-menusu">
        <span className="ust-menu-avatar" aria-hidden="true">{harfler}</span>
        <span className="ust-menu-kisi-metin" aria-hidden="true">
          <strong>{kullanici.ad}</strong>
          {kullanici.orgAd && <span>{kullanici.orgAd}</span>}
        </span>
        <Simge ad="asagi" boyut={16} className="ust-menu-hesap-ok" />
      </button>
      {acik && (
        <div className="ust-menu-hesap-panel acilir" role="menu" aria-label="Hesap" ref={panelRef}
          onKeyDown={(e) => menuTusu(e, panelRef.current)} data-test="hesap-paneli">
          <div className="ust-menu-hesap-kim">
            <strong>{kullanici.ad}</strong>
            {kullanici.orgAd && <span>{kullanici.orgAd}</span>}
          </div>
          {etkinlik && (
            <div className="ust-menu-hesap-etkinlik" data-test="hesap-etkinlik">
              <span>Etkinlik</span>
              <strong>{etkinlik.ad}</strong>
            </div>
          )}
          {onEtkinlikDegistir && (
            <button type="button" role="menuitem" className="ust-menu-hesap-oge" onClick={sec(onEtkinlikDegistir)}
              data-test="etkinlik-degistir">
              <Simge ad="degistir" boyut={18} />
              <span>Etkinliği değiştir</span>
            </button>
          )}
          {onSifreDegistir && (
            <button type="button" role="menuitem" className="ust-menu-hesap-oge" onClick={sec(onSifreDegistir)}
              data-test="sifre-degistir-ac">
              <Simge ad="kilit" boyut={18} />
              <span>Şifreyi değiştir</span>
            </button>
          )}
          <button type="button" role="menuitem" className="ust-menu-hesap-oge" onClick={sec(onCikis)} data-test="cikis">
            <Simge ad="cikis" boyut={18} />
            <span>Çıkış yap</span>
          </button>
        </div>
      )}
    </div>
  )
}

export default function UstMenu({ menu, rota, kullanici, etkinlik = null, onEtkinlikDegistir, onSifreDegistir, onCikis }) {
  const altCubuk = menu.length > 1
  return (
    <header className={`ust-menu ${altCubuk ? 'ust-menu--alt-cubuklu' : ''}`}>
      <div className="ust-menu-sol">
        <a className="ust-menu-marka" href={menu[0]?.yol ?? '#/'}><MarkaYazisi /></a>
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
        {kullanici && (
          <HesapMenusu kullanici={kullanici} etkinlik={etkinlik} onEtkinlikDegistir={onEtkinlikDegistir}
            onSifreDegistir={onSifreDegistir} onCikis={onCikis} />
        )}
      </div>
    </header>
  )
}

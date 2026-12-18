// Büyük görünüm — tam ekran sayfa ("?clean=1"; eski sunum modu, brief §4.5): bütün salon büyük figürlerle.
// Pano'daki "Büyük görünüm" düğmesi açar; "Küçült" (ya da Esc) Pano'ya döndürür (Şevval, 16.12.2026: ayrı
// "Bütün salon" sayfası ve "Sunum modu" düğmesi kalktı, tek büyük görünüm bu sayfa). Menü, liste, bildirim yok;
// figürlere tıklanmaz. Takip listesindekiler kırmızı, diğerleri gri (liste Pano'dakiyle aynı yerden okunur).
// İsimli ya da isimsiz: salondaki ekrana verilecekse "İsimsiz". Figürlerin boyu sürgüyle ayarlanır (tarayıcıda saklanır).
import { useEffect, useState } from 'react'
import { usePano } from '../../api/usePano.js'
import { useKalici } from '../../api/useKalici.js'
import { ozetKutulari, veriCanli, beklemeMetni } from '../../api/durum.js'
import { takipAnahtari } from '../../api/takip.js'
import { FIGUR_BOYUTU, figurBoyutu, figurOlcegi } from '../../api/gruplar.js'
import { isimsizMi, sunumAdresi, SUNUMDAN_CIKIS } from '../../api/useRota.js'
import { useOturum } from '../Giris/OturumKapisi.jsx'
import CanliGruplar from '../../components/CanliGruplar.jsx'
import HataBantlari from '../../components/HataBantlari.jsx'
import '../../components/TemaSecici.css'
import './SunumEkrani.css'

export default function SunumEkrani() {
  const { durum, baglandi, hata } = usePano()
  const oturum = useOturum()
  // Başlık Pano'daki etkinlik kartıyla aynı addan: API modunda seçili etkinlik, değilse canlı verideki ad.
  const etkinlikAdi = oturum?.etkinlik?.ad
  // Takip listesi Pano'nun sakladığı yerden okunur (tarayıcıda, etkinlik başına); burada değiştirilmez.
  const [takip] = useKalici(takipAnahtari(oturum?.etkinlik?.id), [])
  const [isimsiz, setIsimsiz] = useState(() => isimsizMi(window.location.search))
  // Figür boyutu (yüzde): kullanıcı sürgüyle ayarlar; bu tarayıcıda kalır (salondaki ekran ile dizüstü ayrı ayarlanır).
  const [boyut, setBoyut] = useKalici('pano.buyukGorunumBoyut', FIGUR_BOYUTU.varsayilan)

  // Esc de küçültür (Pano'ya döner).
  useEffect(() => {
    const tus = (olay) => { if (olay.key === 'Escape') window.location.assign(SUNUMDAN_CIKIS) }
    window.addEventListener('keydown', tus)
    return () => window.removeEventListener('keydown', tus)
  }, [])

  // Seçim adreste durur: ekran yenilense de aynı görünüm gelir.
  function isimsizSec(deger) {
    setIsimsiz(deger)
    window.history.replaceState(null, '', sunumAdresi(deger))
  }

  const araclar = (
    <div className="sunum-araclar" data-test="sunum-araclar">
      <label className="sunum-boyut">
        <span>Figür boyutu</span>
        <input type="range" min={FIGUR_BOYUTU.enAz} max={FIGUR_BOYUTU.enCok} step={FIGUR_BOYUTU.adim} value={figurBoyutu(boyut)}
          onChange={(olay) => setBoyut(figurBoyutu(olay.target.value))} data-test="figur-boyutu" />
      </label>
      <div className="tema-secici" role="group" aria-label="Adlar">
        {[[false, 'İsimli'], [true, 'İsimsiz']].map(([deger, etiket]) => (
          <button key={etiket} type="button" className="tema-secici-dugme" data-test={`sunum-${deger ? 'isimsiz' : 'isimli'}`}
            aria-pressed={isimsiz === deger} onClick={() => isimsizSec(deger)}>
            {etiket}
          </button>
        ))}
      </div>
      <a className="dugme dugme--ikincil" href={SUNUMDAN_CIKIS} data-test="kucult" title="Pano'ya dön (Esc)">Küçült</a>
    </div>
  )

  if (!durum) {
    return (
      <main className="sunum sunum--bos">
        {araclar}
        <p className="sunum-bilgi">{beklemeMetni(hata)}</p>
      </main>
    )
  }

  return (
    <main className={`sunum ${veriCanli(durum, baglandi) ? '' : 'sunum--soluk'}`} data-test="sunum"
      style={{ '--figur-olcek': figurOlcegi(boyut) }}>
      <HataBantlari durum={durum} baglandi={baglandi} hata={hata} />
      {araclar}
      <header className="sunum-ust">
        <div>
          <h1 className="sunum-ad">{etkinlikAdi || durum.event.name}</h1>
          {durum.event.sub && <p className="sunum-alt">{durum.event.sub}</p>}
        </div>
        <time className="sunum-saat sayi">{durum.clock.slice(0, 5)}</time>
      </header>

      <CanliGruplar people={durum.people} live={durum.live} takip={takip} butunSalon isimsiz={isimsiz} />

      <footer className="sunum-alt-serit">
        <ul className="sunum-kutular">
          {ozetKutulari(durum).map((k) => (
            <li key={k.ad} className="sunum-kutu">
              <span className="sunum-deger sayi">{k.deger}</span>
              <span className="sunum-kutu-ad">{k.ad}</span>
            </li>
          ))}
        </ul>
        <p className="sunum-anahtar">
          Göğüsteki işaret: <span aria-hidden="true">○</span> yatırımcı · <span aria-hidden="true">□</span> girişimci ·{' '}
          <span aria-hidden="true">◇</span> misafir
        </p>
      </footer>
    </main>
  )
}

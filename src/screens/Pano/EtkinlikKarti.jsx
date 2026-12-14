// Pano'nun en üstündeki etkinlik kartı (tasarım tuvali "Pano"): solda durum hapı (Canlı), etkinliğin adı, tarih ve
// mekân, altında Sunum modu ve Etkinlik değiştir; sağda büyük saat, alıcı durumu ve eşik. Telefonda tek sütun:
// hap ile saat aynı satırda, düğmeler tam genişlik. Eski üst şeridin (UstSerit) ve selam satırının yerini alır.
import { aliciBagli } from '../../api/durum.js'
import { sunumAdresi } from '../../api/useRota.js'
import { sunumIzinli } from '../../api/rolMenusu.js'
import { tarihAraligi } from '../../api/etkinlik.js'
import { DurumHapi, EtkinlikDegistir, useAcikEtkinlik } from '../../components/SayfaBasligi.jsx'
import Simge from '../../components/Simge.jsx'
import './EtkinlikKarti.css'

// "-54" → "−54" (eksi işareti, kısa çizgi değil)
const eksiIsaretli = (n) => String(n).replace('-', '−')

export default function EtkinlikKarti({ durum, onEsikTikla, onSifirla }) {
  const { oturum, etkinlik, ad, durum: etkinlikDurumu } = useAcikEtkinlik()
  const bagli = aliciBagli(durum)
  const tarih = tarihAraligi(etkinlik) || durum.event.date || ''
  const mekan = etkinlik?.mekan ?? ''
  const sunum = sunumIzinli(oturum?.kullanici?.rol ?? null, oturum !== null)

  return (
    <section className="kart pano-etkinlik" aria-label="Etkinlik" data-bolge="ust">
      <div className="pe-sol">
        <div className="pe-hap">{etkinlikDurumu && <DurumHapi durum={etkinlikDurumu} />}</div>
        <h1 className="pe-ad">{ad || durum.event.name}</h1>
        {(tarih || mekan) && (
          <div className="pe-meta">
            {tarih && <span className="sayi"><Simge ad="takvim" boyut={16} /><span>{tarih}</span></span>}
            {mekan && <span><Simge ad="konum" boyut={16} /><span>{mekan}</span></span>}
          </div>
        )}
        <div className="pe-eylem">
          {sunum && (
            <a className="dugme dugme--ikincil" href={sunumAdresi()} target="_blank" rel="noreferrer" data-test="sunum-modu"
              title="Salon ekranı için sade görünüm (yeni sekmede)">
              <span>Sunum modu</span>
              <Simge ad="disari" boyut={15} />
            </a>
          )}
          <EtkinlikDegistir />
          {onSifirla && (
            <button type="button" className="dugme dugme--ikincil" onClick={onSifirla}>Sıfırla</button>
          )}
        </div>
      </div>
      <div className="pe-sag">
        <time className="pe-saat sayi"><span className="gorunmez">Saat </span>{durum.clock}</time>
        <div className="pe-durum">
          <span className={`hap hap--buyuk ${bagli ? 'hap--canli' : 'hap--ciddi'}`} role="status" data-test="alici-rozet">
            {bagli ? <span className="hap-nokta" aria-hidden="true" /> : <Simge ad="uyari" boyut={14} />}
            <span>{bagli ? 'Alıcı bağlı' : 'Alıcı bağlı değil'}</span>
          </span>
          <button type="button" className="hap hap--buyuk hap--notr pe-esik" onClick={onEsikTikla}
            title="Eşik ayarı — Grafik sayfasını aç">
            <span>Eşik</span>
            <strong className="sayi">{eksiIsaretli(durum.threshold)} dBm</strong>
          </button>
        </div>
      </div>
    </section>
  )
}

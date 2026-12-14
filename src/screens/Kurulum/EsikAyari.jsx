// Eşik kartı (brief §8): -95…-35 dBm. Görünüm mobildeki eşik kartıyla aynı (22.11.2026): kart başlığı ve
// açıklaması, ortada yay gösterge — içinde büyük değer ve "N çift üstünde" (yay eşik sıkılaştıkça dolar);
// altında − / kaydırıcı / + ve uçlarda "gevşek" / "sıkı". Durum useEsikAyari'dan (Canlı sinyal kartındaki
// küçük − / + ile ortak). `EsikMini`: grafiğin başlığındaki küçük − değer + (grafiğe bakarken eşik ayarı).
import { ESIK_ALT, ESIK_UST, esikUstuCiftSayisi } from '../../api/esik.js'
import YayGosterge from '../../components/YayGosterge.jsx'
import KartBasligi from '../../components/KartBasligi.jsx'
import Simge from '../../components/Simge.jsx'
import { dbm } from './useEsikAyari.js'

const KAYIT_YAZISI = (kayit, esik) => ({
  kaydediliyor: 'Kaydediliyor…',
  kaydedildi: '✓ Kaydedildi — pano ve eşleşmeler yeni eşikle çalışıyor.',
  hata: `⚠ Kaydedilemedi — eşik ${dbm(esik)} dBm olarak kaldı. Tekrar deneyin.`,
}[kayit] ?? '')

export default function EsikAyari({ ayar, signals }) {
  const { esik, gosterilen, kayit, kaydir, birak } = ayar
  const ustte = esikUstuCiftSayisi(signals, gosterilen)
  const oran = (gosterilen - ESIK_ALT) / (ESIK_UST - ESIK_ALT)

  return (
    <div className="esik">
      <KartBasligi simge="kurulum" baslik="Eşik" aciklama={'Bundan güçlü sinyal veren iki kart "yan yana" sayılır.'} />

      <div className="esik-gosterge">
        <YayGosterge boyut={200} oran={oran}>
          <div>
            <p className="esik-deger" aria-live="polite">
              <span className="sayi" data-test="esik-deger">{dbm(gosterilen)}</span>
              <span className="esik-birim">dBm</span>
            </p>
            <p className="esik-baglam"><span className="sayi" data-test="esik-ustu">{ustte}</span> çift üstünde</p>
          </div>
        </YayGosterge>
      </div>

      <div className="esik-kaydirici" style={{ '--oran': `${Math.round(oran * 1000) / 10}%` }}>
        <button type="button" className="dugme dugme--ikincil esik-adim" aria-label="Eşiği bir azalt"
          disabled={gosterilen <= ESIK_ALT} onClick={() => birak(gosterilen - 1)} data-test="esik-eksi"><Simge ad="eksi" /></button>
        <input
          type="range" min={ESIK_ALT} max={ESIK_UST} step={1}
          value={gosterilen}
          aria-label="Eşik (dBm)" aria-valuetext={`${dbm(gosterilen)} dBm`}
          onChange={(e) => kaydir(e.target.value)}
          onPointerUp={(e) => birak(e.currentTarget.value)}
          onKeyUp={(e) => birak(e.currentTarget.value)}
          onPointerCancel={(e) => birak(e.currentTarget.value)}
          onBlur={(e) => birak(e.currentTarget.value)}
          data-test="esik-kaydirici"
        />
        <button type="button" className="dugme dugme--ikincil esik-adim" aria-label="Eşiği bir artır"
          disabled={gosterilen >= ESIK_UST} onClick={() => birak(gosterilen + 1)} data-test="esik-arti"><Simge ad="arti" /></button>
      </div>
      <div className="esik-olcek sayi" aria-hidden="true">
        <span>{dbm(ESIK_ALT)} · gevşek</span>
        <span>sıkı · {dbm(ESIK_UST)}</span>
      </div>

      <p className={`esik-kayit esik-kayit--${kayit}`} role="status" data-test="esik-kayit">{KAYIT_YAZISI(kayit, esik)}</p>
    </div>
  )
}

// Canlı sinyal kartının başlığında: "Eşik  −  −72 dBm  +". Kayıt durumu büyük kartta okunur; burada yalnız simge.
export function EsikMini({ ayar }) {
  const { gosterilen, kayit, birak } = ayar
  return (
    <div className="esik-mini" role="group" aria-label="Eşik" data-test="esik-mini">
      <span className="esik-mini-etiket">Eşik</span>
      <button type="button" className="dugme dugme--ikon dugme--ikincil esik-mini-dugme" aria-label="Eşiği bir azalt"
        disabled={gosterilen <= ESIK_ALT} onClick={() => birak(gosterilen - 1)} data-test="esik-mini-eksi">
        <Simge ad="eksi" boyut={18} />
      </button>
      <span className="esik-mini-deger sayi" aria-live="polite" data-test="esik-mini-deger">
        {dbm(gosterilen)} <span className="esik-birim">dBm</span>
      </span>
      <button type="button" className="dugme dugme--ikon dugme--ikincil esik-mini-dugme" aria-label="Eşiği bir artır"
        disabled={gosterilen >= ESIK_UST} onClick={() => birak(gosterilen + 1)} data-test="esik-mini-arti">
        <Simge ad="arti" boyut={18} />
      </button>
      {kayit === 'kaydediliyor' && <Simge ad="yukleniyor" boyut={16} className="simge-don esik-mini-durum" />}
      {kayit === 'hata' && <span className="esik-mini-hata" role="status">Kaydedilemedi</span>}
    </div>
  )
}

// Etkinlik seçici (spec §10-4): süren, gelecek, sonra (organizatör/admin) biten etkinlikler — biten
// etkinliğin Rapor'u okunabilsin diye. Seçilince panel o etkinliğe bağlanır (OturumKapisi adresAyarla).
// Düzen mobildeki etkinlik seçim ekranıyla aynı: "Etkinlikler" başlığı, bölüm bölüm (Sürüyor · Yaklaşan · Biten)
// cam kartlar; süren kart vurgulu ve "Canlı" yazar.
// onYonetim (organizatör/admin): etkinlik seçmeden Yönetim'e — ilk etkinlik / organizasyon oradan açılır.
import Simge from '../../components/Simge.jsx'
import './Giris.css'

const BOLUMLER = [['suruyor', 'Sürüyor'], ['gelecek', 'Yaklaşan'], ['bitti', 'Biten']]
const DURUM_ETIKETI = { suruyor: 'Canlı', gelecek: 'Başlamadı', bitti: 'Bitti' }

function tarihAraligi(e) {
  const secenek = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }
  try {
    const bicim = new Intl.DateTimeFormat('tr-TR', e.saatDilimi ? { ...secenek, timeZone: e.saatDilimi } : secenek)
    return `${bicim.format(new Date(e.baslangic))} – ${bicim.format(new Date(e.bitis))}`
  } catch {
    return ''
  }
}

export default function EtkinlikSecici({ liste, kullanici, onSec, onYenile, onCikis, onYonetim }) {
  return (
    <main className="giris giris--ust" data-test="etkinlik-secici">
      <div className="giris-ic etkinlik-ic">
        <header className="etkinlik-bas">
          <div>
            <h1 className="etkinlik-baslik">Etkinlikler</h1>
            <p className="giris-alt etkinlik-alt">
              {kullanici?.ad ? `${kullanici.ad} · ` : ''}{liste.length ? 'Açmak istediğiniz etkinliği seçin.' : 'Size açık etkinlik yok.'}
            </p>
          </div>
          <button type="button" className="giris-hayalet etkinlik-cikis" onClick={onCikis} data-test="secici-cikis">Çıkış yap</button>
        </header>

        {liste.length === 0 && (
          <div className="giris-kart etkinlik-bos" data-test="etkinlik-yok">
            <strong>Şu an açabileceğiniz etkinlik yok.</strong>
            <span>{onYonetim ? 'Yeni etkinliği Yönetim\'den açabilirsiniz.' : 'Etkinlik başladığında burada görünür.'}</span>
          </div>
        )}

        {BOLUMLER.map(([durum, baslik]) => {
          const etkinlikler = liste.filter((e) => e.durum === durum)
          if (!etkinlikler.length) return null
          return (
            <section key={durum} className="etkinlik-bolum" aria-label={baslik}>
              <h2 className="etkinlik-bolum-baslik">{baslik} <span className="sayi">{etkinlikler.length}</span></h2>
              <ul className="etkinlik-liste">
                {etkinlikler.map((e) => (
                  <li key={e.id}>
                    <button type="button" className={`etkinlik-kart ${durum === 'suruyor' ? 'etkinlik-kart--canli' : ''}`}
                      onClick={() => onSec(e.id)} data-test="etkinlik-oge">
                      <span className="etkinlik-kart-metin">
                        <strong>{e.ad}</strong>
                        <span className="etkinlik-zaman sayi">{tarihAraligi(e)}</span>
                        {e.mekan && <span className="etkinlik-mekan">{e.mekan}</span>}
                      </span>
                      <span className={`etkinlik-durum etkinlik-durum--${durum}`} data-test="etkinlik-durum">
                        {DURUM_ETIKETI[durum]}
                      </span>
                      <Simge ad="sagOk" boyut={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}

        <div className="etkinlik-eylemler">
          <button type="button" className="kartver-geri" onClick={onYenile}>Listeyi yenile</button>
          {onYonetim && (
            <button type="button" className="kartver-geri" onClick={onYonetim} data-test="secici-yonetim">Yönetim</button>
          )}
        </div>
      </div>
    </main>
  )
}

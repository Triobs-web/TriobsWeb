// Etkinlik seçici (spec §10-4): süren, gelecek, sonra (organizatör/admin) biten etkinlikler — biten
// etkinliğin Rapor'u okunabilsin diye. Seçilince panel o etkinliğe
// bağlanır (OturumKapisi adresAyarla). Liste Kart Ver'in kişi listesi sınıflarıyla çizilir.
// onYonetim (organizatör/admin): etkinlik seçmeden Yönetim'e — ilk etkinlik / organizasyon oradan açılır.
import '../KartVer/KartVerEkrani.css'
import '../Kurulum/KurulumEkrani.css'

const DURUM_ETIKETI = { suruyor: 'Sürüyor', gelecek: 'Gelecek', bitti: 'Bitti' }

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
    <main className="kartver" data-test="etkinlik-secici">
      <header className="kartver-bas">
        <h1>Etkinlik seçin</h1>
        <p className="kartver-alt">{kullanici?.ad ? `${kullanici.ad} — ` : ''}panelin bağlanacağı etkinlik</p>
      </header>
      <section className="kurulum-kutu">
        <h2 className="kurulum-baslik">Etkinlikler <span className="kartsec-sayi">{liste.length}</span></h2>
        {liste.length === 0 ? (
          <p className="kartver-iskele" data-test="etkinlik-yok">
            Size açık etkinlik yok.{onYonetim ? ' Yeni etkinliği Yönetim\'den açabilirsiniz.' : ''}
          </p>
        ) : (
          <ul className="kisisec-liste">
            {liste.map((e) => (
              <li key={e.id}>
                <button type="button" className="kisisec-oge" onClick={() => onSec(e.id)} data-test="etkinlik-oge">
                  <span className="kisisec-ad">
                    <strong>{e.ad}</strong>
                    <span className="kisisec-durum">
                      <span className={e.durum === 'suruyor' ? 'kisisec-etiket-durum' : 'kisisec-etiket-durum kisisec-etiket-durum--ayrildi'}
                        data-test="etkinlik-durum">
                        {DURUM_ETIKETI[e.durum] ?? e.durum}
                      </span>
                      {' · '}{tarihAraligi(e)}{e.mekan ? ` · ${e.mekan}` : ''}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="kisisec-form-dugmeler">
          <button type="button" className="kartver-geri" onClick={onCikis} data-test="secici-cikis">Çıkış</button>
          <button type="button" className="kartver-geri" onClick={onYenile}>Listeyi yenile</button>
          {onYonetim && (
            <button type="button" className="kartver-geri" onClick={onYonetim} data-test="secici-yonetim">Yönetim</button>
          )}
        </div>
      </section>
    </main>
  )
}

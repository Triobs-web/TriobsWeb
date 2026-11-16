// Etkinlik seçici (spec §10-4): süren etkinlikler önce, sonra gelecekler. Seçilince panel o etkinliğe
// bağlanır (OturumKapisi adresAyarla). Liste Kart Ver'in kişi listesi sınıflarıyla çizilir.
import '../KartVer/KartVerEkrani.css'
import '../Kurulum/KurulumEkrani.css'

function tarihAraligi(e) {
  const secenek = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }
  try {
    const bicim = new Intl.DateTimeFormat('tr-TR', e.saatDilimi ? { ...secenek, timeZone: e.saatDilimi } : secenek)
    return `${bicim.format(new Date(e.baslangic))} – ${bicim.format(new Date(e.bitis))}`
  } catch {
    return ''
  }
}

export default function EtkinlikSecici({ liste, kullanici, onSec, onYenile, onCikis }) {
  return (
    <main className="kartver" data-test="etkinlik-secici">
      <header className="kartver-bas">
        <h1>Etkinlik seçin</h1>
        <p className="kartver-alt">{kullanici?.ad ? `${kullanici.ad} — ` : ''}panelin bağlanacağı etkinlik</p>
      </header>
      <section className="kurulum-kutu">
        <h2 className="kurulum-baslik">Süren ve gelecek etkinlikler <span className="kartsec-sayi">{liste.length}</span></h2>
        {liste.length === 0 ? (
          <p className="kartver-iskele" data-test="etkinlik-yok">Size açık, süren ya da gelecek etkinlik yok.</p>
        ) : (
          <ul className="kisisec-liste">
            {liste.map((e) => (
              <li key={e.id}>
                <button type="button" className="kisisec-oge" onClick={() => onSec(e.id)} data-test="etkinlik-oge">
                  <span className="kisisec-ad">
                    <strong>{e.ad}</strong>
                    <span className="kisisec-durum">
                      <span className={e.durum === 'suruyor' ? 'kisisec-etiket-durum' : 'kisisec-etiket-durum kisisec-etiket-durum--ayrildi'}>
                        {e.durum === 'suruyor' ? 'Sürüyor' : 'Gelecek'}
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
        </div>
      </section>
    </main>
  )
}

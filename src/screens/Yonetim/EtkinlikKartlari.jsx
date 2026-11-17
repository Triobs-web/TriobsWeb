// Etkinliğin kartları (spec §10-8): numara listesi; numara (tek tek ya da aralık, ör. "1-40, 45") ile
// ayır / çıkar. Ayırma tek istekte, ya hepsi ya hiçbiri: 409 kart_baska_etkinlikte sunucunun mesajıyla
// (hangi kart) gösterilir ve hiçbir kart ayrılmamıştır. Çıkarma iki adımlı (önce "N kartı çıkar — onayla");
// tek kartın × düğmesi etkinlik sürerken onay ister. Çıkarma kart kart (DELETE); geçmişi olan kart
// (birine verilmiş) çıkarılamaz, diğerleri çıkar.
import { useCallback, useEffect, useState } from 'react'
import { kartAraligiCoz } from '../../api/kartAraligi.js'
import { hataMetni } from '../../api/yonetimApi.js'

export default function EtkinlikKartlari({ api, etkinlik }) {
  const [kartlar, setKartlar] = useState(null)
  const [girdi, setGirdi] = useState('')
  const [hata, setHata] = useState(null)
  const [bilgi, setBilgi] = useState(null)
  const [mesgul, setMesgul] = useState(false)
  const [cikarOnay, setCikarOnay] = useState(null) // onay bekleyen kart numaraları
  const id = etkinlik?.id

  const yenile = useCallback(async () => {
    if (!id) return
    try {
      setKartlar(await api.kartlar(id))
    } catch (h) {
      setHata(hataMetni(h))
    }
  }, [api, id])
  useEffect(() => { yenile() }, [yenile])

  if (!etkinlik) {
    return (
      <section className="kurulum-kutu" data-test="yonetim-kartlar">
        <h2 className="kurulum-baslik">Etkinliğin kartları</h2>
        <p className="kartver-iskele">Kartlarını görmek için yukarıdan bir etkinlik seçin.</p>
      </section>
    )
  }

  async function calistir(is) {
    if (mesgul) return
    setMesgul(true)
    setHata(null)
    setBilgi(null)
    setCikarOnay(null)
    try {
      await is()
    } catch (h) {
      setHata(hataMetni(h, 'ayir'))
    } finally {
      setMesgul(false)
    }
  }

  function coz() {
    const { kartlar: secilen, hata: yanlis } = kartAraligiCoz(girdi)
    if (yanlis) { setHata(yanlis); setBilgi(null); return null }
    return secilen
  }

  function ayir() {
    const secilen = coz()
    if (!secilen) return
    calistir(async () => {
      const once = new Set((kartlar ?? []).map((k) => k.kart))
      const liste = await api.kartAyir(id, secilen)
      setKartlar(liste)
      const yeni = secilen.filter((k) => !once.has(k)).length
      setBilgi(yeni === 0 ? 'Bu kartlar zaten etkinlikteydi.' : `${yeni} kart ayrıldı.`)
      setGirdi('')
    })
  }

  const etkinliktekiler = (numaralar) => {
    const mevcut = new Set((kartlar ?? []).map((k) => k.kart))
    return numaralar.filter((k) => mevcut.has(k))
  }

  async function cikarHepsi(hedef) {
    let cikan = 0
    const sorunlar = []
    for (const no of hedef) {
      try {
        await api.kartCikar(id, no)
        cikan++
      } catch (h) {
        sorunlar.push(hataMetni(h))
        if (!h?.kod) break // ağ/oturum hatası: kalanları deneme
      }
    }
    await yenile()
    if (cikan) setBilgi(`${cikan} kart çıkarıldı.`)
    if (sorunlar.length) setHata(sorunlar.join(' '))
  }

  // 1. adım: girilen numaralardan etkinlikte olanlar onaya konur; 2. adım (onay düğmesi) çıkarır.
  function cikar() {
    const secilen = coz()
    if (!secilen) return
    const hedef = etkinliktekiler(secilen)
    setHata(null)
    if (hedef.length === 0) { setBilgi('Bu kartlar etkinlikte değil.'); setCikarOnay(null); return }
    setBilgi(null)
    setCikarOnay(hedef)
  }

  function teKart(no) {
    if (etkinlik.durum === 'suruyor') { setHata(null); setBilgi(null); setCikarOnay([no]); return }
    calistir(() => cikarHepsi([no]))
  }

  function onayla() {
    const hedef = cikarOnay
    calistir(async () => { await cikarHepsi(hedef); setGirdi('') })
  }

  const onayMetni = cikarOnay?.length === 1 ? `Kart ${cikarOnay[0]}'i çıkar — onayla` : `${cikarOnay?.length} kartı çıkar — onayla`

  return (
    <section className="kurulum-kutu yonetim-bolum" data-test="yonetim-kartlar">
      <h2 className="kurulum-baslik">
        Etkinliğin kartları {kartlar && <span className="kartsec-sayi">{kartlar.length}</span>}
      </h2>
      <p className="kurulum-not">{etkinlik.ad}</p>

      {kartlar === null && !hata && <p className="kartver-iskele">Yükleniyor…</p>}
      {kartlar?.length === 0 && <p className="kartver-iskele">Bu etkinliğe henüz kart ayrılmadı.</p>}
      {kartlar?.length > 0 && (
        <ul className="stok-liste yonetim-kart-liste" data-test="etkinlik-kart-liste">
          {kartlar.map((k) => (
            <li key={k.kart} className="stok-kart" data-test="etkinlik-kart">
              <span className="kartsec-no">{k.kart}</span>
              {k.durum === 'iptal' && <span className="kisisec-etiket-durum kisisec-etiket-durum--kayip">iptal</span>}
              <button type="button" className="kkal-sil" disabled={mesgul} aria-label={`Kart ${k.kart}'i çıkar`}
                title="Etkinlikten çıkar" onClick={() => teKart(k.kart)}>×</button>
            </li>
          ))}
        </ul>
      )}

      <form className="kisisec-form yonetim-form" onSubmit={(e) => { e.preventDefault(); ayir() }} noValidate>
        <label className="kisisec-etiket">Kart numaraları
          <input className="kisisec-girdi" value={girdi} inputMode="numeric" autoComplete="off" placeholder="ör. 1-40, 45"
            onChange={(e) => { setGirdi(e.target.value); setCikarOnay(null) }} data-test="kart-araligi" />
        </label>
        <p className="kurulum-not">Tek tek ya da aralık (1–98); virgül ya da boşlukla ayırın. Ayırma ya hepsi ya hiçbiri.</p>
        {hata && <p className="kartsec-uyari" role="alert" data-test="kart-hata">{hata}</p>}
        {bilgi && <p className="kkal-mesaj kkal-mesaj--tamam" role="status" data-test="kart-bilgi">{bilgi}</p>}
        {cikarOnay && (
          <div className="kontrol-uyari yonetim-eylemler" data-test="kart-cikar-onay-kutu">
            <button type="button" className="kural-sil-onay" disabled={mesgul} onClick={onayla}
              data-test="kart-cikar-onay">{onayMetni}</button>
            <button type="button" className="kartver-geri" onClick={() => setCikarOnay(null)}>Vazgeç</button>
          </div>
        )}
        <div className="kisisec-form-dugmeler">
          <button type="button" className="kartver-geri" disabled={mesgul || !girdi.trim()} onClick={cikar}
            data-test="kart-cikar">Çıkar</button>
          <button type="submit" className="kisisec-ekle" disabled={mesgul || !girdi.trim()} data-test="kart-ayir">
            {mesgul ? 'İşleniyor…' : 'Ayır'}
          </button>
        </div>
      </form>
    </section>
  )
}

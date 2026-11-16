// Görevliler (spec §10-8): liste; aç (ad, e-posta) / şifre sıfırla / askıya al / sil. Organizatör kendi
// organizasyonunun görevlilerini yönetir; admin seçili etkinliğin organizasyonununkileri. Geçici şifre
// GeciciSifre kutusunda bir kez. HesapListesi admin bölümündeki organizatör hesapları için de kullanılır.
import { useCallback, useEffect, useRef, useState } from 'react'
import { hataMetni } from '../../api/yonetimApi.js'
import GeciciSifre from './GeciciSifre.jsx'

export default function Gorevliler({ api, orgId, orgAdi, admin }) {
  if (admin && !orgId) {
    return (
      <section className="kurulum-kutu" data-test="yonetim-gorevliler">
        <h2 className="kurulum-baslik">Görevliler</h2>
        <p className="kartver-iskele">Görevlileri görmek için yukarıdan bir etkinlik seçin (görevliler etkinliğin organizasyonuna aittir).</p>
      </section>
    )
  }
  return (
    <HesapListesi
      key={orgId ?? 'kendi'}
      baslik="Görevliler"
      altBaslik={admin && orgAdi ? orgAdi : null}
      tur="görevli"
      yukle={() => api.gorevliler(admin ? orgId : undefined)}
      ac={(v) => api.gorevliAc(admin ? { ...v, orgId } : v)}
      api={api}
      dataTest="yonetim-gorevliler"
    />
  )
}

/** Hesap listesi + yeni hesap formu + satır eylemleri (şifre sıfırla, askıya al, sil). */
export function HesapListesi({ baslik, altBaslik, tur, yukle, ac, api, dataTest }) {
  const [hesaplar, setHesaplar] = useState(null)
  const [hata, setHata] = useState(null)
  const [mesgul, setMesgul] = useState(false)
  const [form, setForm] = useState(null) // null | {ad, eposta}
  const [onay, setOnay] = useState(null) // {id, eylem: 'sil' | 'sifirla'}
  const [sifre, setSifre] = useState(null) // {id, kime, deger} — yalnız bu state'te

  const yukleRef = useRef(yukle) // yukle her çizimde yeni; organizasyon değişince bileşen key ile baştan kurulur
  yukleRef.current = yukle
  const yenile = useCallback(async () => {
    try {
      setHesaplar(await yukleRef.current())
    } catch (h) {
      setHata(hataMetni(h))
    }
  }, [])
  useEffect(() => { yenile() }, [yenile])

  async function calistir(is) {
    if (mesgul) return
    setMesgul(true)
    setHata(null)
    try {
      await is()
    } catch (h) {
      setHata(hataMetni(h))
    } finally {
      setMesgul(false)
      setOnay(null)
    }
  }

  const gonder = (e) => {
    e.preventDefault()
    const ad = form.ad.trim(), eposta = form.eposta.trim()
    if (!ad || !eposta) return
    calistir(async () => {
      const cevap = await ac({ ad, eposta })
      setSifre({ id: cevap.kullanici?.id ?? null, kime: cevap.kullanici?.ad ?? ad, deger: cevap.geciciSifre })
      setForm(null)
      await yenile()
    })
  }

  const sifirla = (u) => calistir(async () => {
    const cevap = await api.sifreSifirla(u.id)
    setSifre({ id: u.id, kime: u.ad, deger: cevap.geciciSifre })
    await yenile()
  })
  const askiya = (u) => calistir(async () => { await api.askiya(u.id, !u.askida); await yenile() })
  const sil = (u) => calistir(async () => {
    await api.kullaniciSil(u.id)
    if (sifre?.id === u.id) setSifre(null)
    await yenile()
  })

  return (
    <section className="kurulum-kutu yonetim-bolum" data-test={dataTest}>
      <h2 className="kurulum-baslik">
        {baslik} {hesaplar && <span className="kartsec-sayi">{hesaplar.length}</span>}
      </h2>
      {altBaslik && <p className="kurulum-not">{altBaslik}</p>}

      {sifre && <GeciciSifre sifre={sifre.deger} kime={sifre.kime} onKapat={() => setSifre(null)} />}
      {hata && <p className="kartsec-uyari" role="alert" data-test="hesap-hata">{hata}</p>}

      {hesaplar === null && !hata && <p className="kartver-iskele">Yükleniyor…</p>}
      {hesaplar?.length === 0 && <p className="kartver-iskele">Henüz {tur} hesabı yok.</p>}
      {hesaplar?.length > 0 && (
        <ul className="kisisec-liste yonetim-liste">
          {hesaplar.map((u) => (
            <li key={u.id} className="kisisec-oge yonetim-satir" data-test="hesap-oge">
              <span className="kisisec-ad yonetim-satir-ad">
                <strong>{u.ad}</strong>
                <span className="kisisec-durum">
                  {u.eposta}
                  {u.askida && <>{' · '}<span className="kisisec-etiket-durum kisisec-etiket-durum--kayip">Askıda</span></>}
                  {!u.askida && u.sifreDegistirmeli && ' · ilk girişi bekliyor'}
                </span>
              </span>
              <span className="yonetim-eylemler">
                {onay?.id === u.id ? (
                  <>
                    <button type="button" className="kural-sil-onay" disabled={mesgul} data-test="hesap-onayla"
                      onClick={() => (onay.eylem === 'sil' ? sil(u) : sifirla(u))}>
                      {onay.eylem === 'sil' ? 'Silmeyi onayla' : 'Sıfırlamayı onayla'}
                    </button>
                    <button type="button" className="kartver-geri" onClick={() => setOnay(null)}>Vazgeç</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="kartver-geri" disabled={mesgul} data-test="hesap-sifirla"
                      title="Yeni geçici şifre üretir; kişinin açık oturumları kapanır"
                      onClick={() => setOnay({ id: u.id, eylem: 'sifirla' })}>Şifre sıfırla</button>
                    <button type="button" className="kartver-geri" disabled={mesgul} data-test="hesap-askiya"
                      onClick={() => askiya(u)}>{u.askida ? 'Askıdan çıkar' : 'Askıya al'}</button>
                    <button type="button" className="kartver-geri" disabled={mesgul} data-test="hesap-sil"
                      onClick={() => setOnay({ id: u.id, eylem: 'sil' })}>Sil</button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {form ? (
        <form className="kisisec-form yonetim-form" onSubmit={gonder} noValidate data-test="hesap-form">
          <label className="kisisec-etiket">Ad
            <input className="kisisec-girdi" value={form.ad} autoFocus autoComplete="off"
              onChange={(e) => setForm({ ...form, ad: e.target.value })} data-test="hesap-ad" />
          </label>
          <label className="kisisec-etiket">E-posta
            <input className="kisisec-girdi" type="email" value={form.eposta} autoComplete="off"
              onChange={(e) => setForm({ ...form, eposta: e.target.value })} data-test="hesap-eposta" />
          </label>
          <p className="kurulum-not">Sunucu geçici bir şifre üretir; bir kez burada gösterilir (e-posta gönderilmez).</p>
          <div className="kisisec-form-dugmeler">
            <button type="button" className="kartver-geri" onClick={() => setForm(null)}>Vazgeç</button>
            <button type="submit" className="kisisec-ekle" disabled={mesgul || !form.ad.trim() || !form.eposta.trim()}
              data-test="hesap-gonder">{mesgul ? 'Açılıyor…' : 'Hesabı aç'}</button>
          </div>
        </form>
      ) : (
        <button type="button" className="kisisec-yeni" onClick={() => { setForm({ ad: '', eposta: '' }); setHata(null) }}
          data-test="hesap-yeni">+ Yeni {tur}</button>
      )}
    </section>
  )
}

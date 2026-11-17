// Etkinlikler (spec §10-8): liste; aç / değiştir (ad, mekan, başlangıç–bitiş); "hemen bitir".
// Listeden seçilen etkinlik aşağıdaki "Etkinliğin kartları" (ve admin için Görevliler) bölümünü belirler.
// Saatler etkinliğin saat diliminde (yeni etkinlikte İstanbul) girilir ve gösterilir; tarayıcının saat dilimi
// kullanılmaz. Düzenlemede yalnız değişen alanlar gider.
// Uyarı süreleri ve motor ayarları bu sayfada yok (spec §10-8 kararı).
import { useState } from 'react'
import {
  VARSAYILAN_SAAT_DILIMI, duvardanIso, etkinlikGovdesi, hataMetni, isoDenDuvar, saatDilimiEtiketi, zamanAraligi,
} from '../../api/yonetimApi.js'

const DURUM_ETIKETI = { suruyor: 'Sürüyor', gelecek: 'Gelecek', bitti: 'Bitti' }

function bosForm(orgId) {
  return { id: null, ad: '', mekan: '', baslangic: '', bitis: '', orgId: orgId ?? '', durum: null,
    saatDilimi: VARSAYILAN_SAAT_DILIMI, ilk: null }
}

function formDenetle(f, admin) {
  if (!f.ad.trim()) return 'Etkinlik adı girin.'
  const bas = duvardanIso(f.baslangic, f.saatDilimi), bit = duvardanIso(f.bitis, f.saatDilimi)
  if (!bas || !bit) return 'Başlangıç ve bitiş saatini girin.'
  if (Date.parse(bit) <= Date.parse(bas)) return 'Bitiş, başlangıçtan sonra olmalı.'
  if (admin && !f.id && !f.orgId) return 'Organizasyon seçin.'
  return null
}

export default function Etkinlikler({ api, etkinlikler, seciliId, onSec, onDegisti, admin, organizasyonlar, varsayilanOrgId }) {
  const [form, setForm] = useState(null)
  const [hata, setHata] = useState(null)
  const [mesgul, setMesgul] = useState(false)
  const [bitirOnay, setBitirOnay] = useState(false)

  const orgAdi = (id) => organizasyonlar?.find((o) => o.id === id)?.ad
  const yaz = (alan, deger) => setForm((f) => ({ ...f, [alan]: deger }))

  function duzenle(e) {
    setHata(null)
    setBitirOnay(false)
    const tz = e.saatDilimi ?? VARSAYILAN_SAAT_DILIMI
    const alanlar = { ad: e.ad, mekan: e.mekan ?? '', baslangic: isoDenDuvar(e.baslangic, tz), bitis: isoDenDuvar(e.bitis, tz) }
    setForm({ id: e.id, ...alanlar, orgId: e.orgId, durum: e.durum, saatDilimi: tz, ilk: alanlar })
  }

  async function calistir(is) {
    if (mesgul) return
    setMesgul(true)
    setHata(null)
    try {
      const sonuc = await is()
      setForm(null)
      setBitirOnay(false)
      await onDegisti(sonuc?.id)
    } catch (h) {
      setHata(hataMetni(h, 'etkinlik'))
    } finally {
      setMesgul(false)
    }
  }

  function gonder(ev) {
    ev.preventDefault()
    const yanlis = formDenetle(form, admin)
    if (yanlis) { setHata(yanlis); return }
    const govde = etkinlikGovdesi(form, form.saatDilimi, form.ilk)
    if (form.id && Object.keys(govde).length === 0) { setForm(null); setHata(null); return } // değişiklik yok
    calistir(() => (form.id
      ? api.etkinlikDegistir(form.id, govde)
      : api.etkinlikAc(admin ? { ...govde, orgId: form.orgId } : govde)))
  }

  return (
    <section className="kurulum-kutu yonetim-bolum" data-test="yonetim-etkinlikler">
      <h2 className="kurulum-baslik">Etkinlikler <span className="kartsec-sayi">{etkinlikler.length}</span></h2>
      {etkinlikler.length === 0 && <p className="kartver-iskele">Henüz etkinlik yok.</p>}
      {etkinlikler.length > 0 && (
        <ul className="kisisec-liste yonetim-liste">
          {etkinlikler.map((e) => (
            <li key={e.id} className="kisisec-satir">
              <button type="button" className={`kisisec-oge ${e.id === seciliId ? 'yonetim-secili' : ''}`}
                aria-current={e.id === seciliId ? 'true' : undefined} onClick={() => onSec(e.id)} data-test="yonetim-etkinlik-oge">
                <span className="kisisec-ad">
                  <strong>{e.ad}</strong>
                  <span className="kisisec-durum">
                    <span className={e.durum === 'suruyor' ? 'kisisec-etiket-durum' : 'kisisec-etiket-durum kisisec-etiket-durum--ayrildi'}>
                      {e.arsiv ? 'Arşivde' : (DURUM_ETIKETI[e.durum] ?? e.durum)}
                    </span>
                    {' · '}{zamanAraligi(e)}{e.mekan ? ` · ${e.mekan}` : ''}
                    {admin && orgAdi(e.orgId) ? ` · ${orgAdi(e.orgId)}` : ''}
                  </span>
                </span>
              </button>
              <button type="button" className="kartver-geri kisisec-duzenle" onClick={() => duzenle(e)}
                aria-label={`${e.ad} etkinliğini düzenle`} data-test="yonetim-etkinlik-duzenle">Düzenle</button>
            </li>
          ))}
        </ul>
      )}

      {hata && !form && <p className="kartsec-uyari" role="alert">{hata}</p>}

      {form ? (
        <form className="kisisec-form yonetim-form" onSubmit={gonder} noValidate data-test="etkinlik-form">
          <h3 className="kurulum-baslik">{form.id ? 'Etkinliği değiştir' : 'Yeni etkinlik'}</h3>
          <label className="kisisec-etiket">Ad
            <input className="kisisec-girdi" value={form.ad} autoFocus maxLength={200}
              onChange={(e) => yaz('ad', e.target.value)} data-test="etkinlik-ad" />
          </label>
          <label className="kisisec-etiket">Mekan (isteğe bağlı)
            <input className="kisisec-girdi" value={form.mekan} maxLength={200}
              onChange={(e) => yaz('mekan', e.target.value)} data-test="etkinlik-mekan" />
          </label>
          <div className="kisisec-alt">
            <label className="kisisec-etiket">Başlangıç ({saatDilimiEtiketi(form.saatDilimi)})
              <input className="kisisec-girdi" type="datetime-local" value={form.baslangic}
                onChange={(e) => yaz('baslangic', e.target.value)} data-test="etkinlik-baslangic" />
            </label>
            <label className="kisisec-etiket">Bitiş ({saatDilimiEtiketi(form.saatDilimi)})
              <input className="kisisec-girdi" type="datetime-local" value={form.bitis}
                onChange={(e) => yaz('bitis', e.target.value)} data-test="etkinlik-bitis" />
            </label>
          </div>
          {admin && !form.id && (
            <label className="kisisec-etiket">Organizasyon
              <select className="kisisec-girdi" value={form.orgId} onChange={(e) => yaz('orgId', e.target.value)}
                data-test="etkinlik-org">
                <option value="">Seçin…</option>
                {(organizasyonlar ?? []).map((o) => <option key={o.id} value={o.id}>{o.ad}</option>)}
              </select>
            </label>
          )}
          {form.id && <p className="kurulum-not">Saat uzatılırsa kartlar bunu ≤10 sn içinde öğrenir.</p>}
          {hata && <p className="kartsec-uyari" role="alert" data-test="etkinlik-hata">{hata}</p>}

          {form.id && form.durum === 'suruyor' && (
            <div className="kontrol-uyari">
              <p>Hemen bitir, bitiş saatini şu ana çeker.</p>
              {bitirOnay ? (
                <div className="yonetim-eylemler">
                  <button type="button" className="kural-sil-onay" disabled={mesgul} data-test="etkinlik-bitir-onay"
                    onClick={() => calistir(() => api.etkinlikBitir(form.id))}>Evet, şimdi bitir</button>
                  <button type="button" className="kartver-geri" onClick={() => setBitirOnay(false)}>Vazgeç</button>
                </div>
              ) : (
                <button type="button" className="kartver-geri" onClick={() => setBitirOnay(true)}
                  data-test="etkinlik-bitir">Hemen bitir</button>
              )}
            </div>
          )}

          <div className="kisisec-form-dugmeler">
            <button type="button" className="kartver-geri" onClick={() => { setForm(null); setHata(null) }}>Vazgeç</button>
            <button type="submit" className="kisisec-ekle" disabled={mesgul} data-test="etkinlik-kaydet">
              {mesgul ? 'Kaydediliyor…' : (form.id ? 'Kaydet' : 'Etkinliği aç')}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="kisisec-yeni" onClick={() => { setHata(null); setForm(bosForm(varsayilanOrgId)) }}
          data-test="etkinlik-yeni">+ Yeni etkinlik</button>
      )}
    </section>
  )
}

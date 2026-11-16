// Yalnız admin (spec §8, §10-8): organizasyonlar + organizatör hesapları; kart envanteri (durum, son görülme,
// iptal / yeniden aktif, kalibrasyon_db). Kart ekleme API'de yok (hazırlama aracı yapar).
import { useCallback, useEffect, useState } from 'react'
import { hataMetni, kalibrasyonCoz, sonGorulmeMetni } from '../../api/yonetimApi.js'
import { HesapListesi } from './Gorevliler.jsx'

export default function AdminBolumu({ api, organizasyonlar, onOrgDegisti }) {
  return (
    <>
      <Organizasyonlar api={api} organizasyonlar={organizasyonlar} onOrgDegisti={onOrgDegisti} />
      <KartEnvanteri api={api} />
    </>
  )
}

function Organizasyonlar({ api, organizasyonlar, onOrgDegisti }) {
  const [secili, setSecili] = useState(null)
  const [yeniAd, setYeniAd] = useState(null) // null: form kapalı
  const [hata, setHata] = useState(null)
  const [mesgul, setMesgul] = useState(false)
  const org = organizasyonlar?.find((o) => o.id === secili) ?? null

  async function ac(e) {
    e.preventDefault()
    const ad = yeniAd.trim()
    if (!ad || mesgul) return
    setMesgul(true)
    setHata(null)
    try {
      const yeni = await api.organizasyonAc(ad)
      setYeniAd(null)
      await onOrgDegisti()
      setSecili(yeni.id)
    } catch (h) {
      setHata(hataMetni(h))
    } finally {
      setMesgul(false)
    }
  }

  return (
    <>
      <section className="kurulum-kutu yonetim-bolum" data-test="yonetim-organizasyonlar">
        <h2 className="kurulum-baslik">
          Organizasyonlar {organizasyonlar && <span className="kartsec-sayi">{organizasyonlar.length}</span>}
        </h2>
        <p className="kurulum-not">Yalnız admin. Organizatör hesaplarını görmek için bir organizasyon seçin.</p>
        {organizasyonlar === null && <p className="kartver-iskele">Yükleniyor…</p>}
        {organizasyonlar?.length === 0 && <p className="kartver-iskele">Henüz organizasyon yok.</p>}
        {organizasyonlar?.length > 0 && (
          <ul className="kisisec-liste yonetim-liste">
            {organizasyonlar.map((o) => (
              <li key={o.id}>
                <button type="button" className={`kisisec-oge ${o.id === secili ? 'yonetim-secili' : ''}`}
                  aria-current={o.id === secili ? 'true' : undefined}
                  onClick={() => setSecili(o.id === secili ? null : o.id)} data-test="org-oge">
                  <span className="kisisec-ad"><strong>{o.ad}</strong></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {hata && <p className="kartsec-uyari" role="alert">{hata}</p>}
        {yeniAd !== null ? (
          <form className="kisisec-form yonetim-form" onSubmit={ac} noValidate data-test="org-form">
            <label className="kisisec-etiket">Organizasyon adı
              <input className="kisisec-girdi" value={yeniAd} autoFocus maxLength={200} autoComplete="off"
                onChange={(e) => setYeniAd(e.target.value)} data-test="org-ad" />
            </label>
            <div className="kisisec-form-dugmeler">
              <button type="button" className="kartver-geri" onClick={() => setYeniAd(null)}>Vazgeç</button>
              <button type="submit" className="kisisec-ekle" disabled={mesgul || !yeniAd.trim()} data-test="org-gonder">
                {mesgul ? 'Açılıyor…' : 'Organizasyonu aç'}
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className="kisisec-yeni" onClick={() => { setYeniAd(''); setHata(null) }}
            data-test="org-yeni">+ Yeni organizasyon</button>
        )}
      </section>
      {org && (
        <HesapListesi
          key={org.id}
          baslik="Organizatörler"
          altBaslik={org.ad}
          tur="organizatör"
          yukle={() => api.organizatorler(org.id)}
          ac={(v) => api.organizatorAc({ ...v, orgId: org.id })}
          api={api}
          dataTest="yonetim-organizatorler"
        />
      )}
    </>
  )
}

const KALIBRASYON_ARALIGI = 'Kalibrasyon −30 ile 30 dB arası bir sayı olmalı.'

const dbMetni = (db) => (db == null ? '—' : `${db > 0 ? '+' : ''}${db} dB`)

function KartEnvanteri({ api }) {
  const [kartlar, setKartlar] = useState(null)
  const [arama, setArama] = useState('')
  const [hata, setHata] = useState(null)
  const [mesgul, setMesgul] = useState(false)
  const [onay, setOnay] = useState(null) // iptal onayı bekleyen kart no
  const [kalib, setKalib] = useState(null) // {no, deger}

  const yenile = useCallback(async () => {
    try {
      setKartlar(await api.envanter())
    } catch (h) {
      setHata(hataMetni(h))
    }
  }, [api])
  useEffect(() => { yenile() }, [yenile])

  async function guncelle(no, v) {
    if (mesgul) return
    setMesgul(true)
    setHata(null)
    try {
      const yeni = await api.kartGuncelle(no, v)
      setKartlar((liste) => liste.map((k) => (k.no === no ? yeni : k)))
      setOnay(null)
      setKalib(null)
    } catch (h) {
      setHata(hataMetni(h))
    } finally {
      setMesgul(false)
    }
  }

  function kalibKaydet(e) {
    e.preventDefault()
    const db = kalibrasyonCoz(kalib.deger)
    if (db === null) { setHata(KALIBRASYON_ARALIGI); return }
    guncelle(kalib.no, { kalibrasyonDb: db })
  }

  const ara = arama.trim()
  const gorunen = (kartlar ?? []).filter((k) => !ara || String(k.no).startsWith(ara))
  const iptalSayisi = (kartlar ?? []).filter((k) => k.durum === 'iptal').length

  return (
    <section className="kurulum-kutu yonetim-bolum" data-test="yonetim-envanter">
      <h2 className="kurulum-baslik">
        Kart envanteri {kartlar && <span className="kartsec-sayi">{kartlar.length}</span>}
      </h2>
      <p className="kurulum-not">
        Yalnız admin. İptal edilen kart alıcıdan 30 sn içinde KAPAN komutu alır.
        {iptalSayisi > 0 && ` İptalde: ${iptalSayisi}.`}
      </p>
      {kartlar?.length > 0 && (
        <input className="kisisec-arama" value={arama} inputMode="numeric" placeholder="Kart no ara"
          aria-label="Kart numarası ara" onChange={(e) => setArama(e.target.value)} data-test="envanter-ara" />
      )}
      {hata && <p className="kartsec-uyari" role="alert" data-test="envanter-hata">{hata}</p>}
      {kartlar === null && !hata && <p className="kartver-iskele">Yükleniyor…</p>}
      {kartlar?.length === 0 && <p className="kartver-iskele">Envanterde kart yok (kartları hazırlama aracı ekler).</p>}
      {gorunen.length > 0 && (
        <ul className="kisisec-liste yonetim-liste">
          {gorunen.map((k) => (
            <li key={k.no} className="kisisec-oge yonetim-satir" data-test="envanter-oge">
              <span className="kisisec-ad yonetim-satir-ad">
                <strong>Kart {k.no}</strong>
                <span className="kisisec-durum">
                  <span className={k.durum === 'iptal' ? 'kisisec-etiket-durum kisisec-etiket-durum--kayip' : 'kisisec-etiket-durum'}>
                    {k.durum === 'iptal' ? 'İptal' : 'Aktif'}
                  </span>
                  {' · '}{sonGorulmeMetni(k.sonGorulme)}
                  {' · kalibrasyon '}{dbMetni(k.kalibrasyonDb)}
                  {k.yazilim ? ` · ${k.yazilim}` : ''}
                </span>
              </span>
              {kalib?.no === k.no ? (
                <form className="yonetim-eylemler" onSubmit={kalibKaydet} noValidate>
                  <input className="kisisec-girdi yonetim-db" value={kalib.deger} autoFocus inputMode="decimal"
                    aria-label={`Kart ${k.no} kalibrasyonu (dB)`} placeholder="dB"
                    onChange={(e) => setKalib({ ...kalib, deger: e.target.value })} data-test="envanter-kalib-deger" />
                  <button type="submit" className="kisisec-ekle yonetim-kucuk" disabled={mesgul} data-test="envanter-kalib-kaydet">Kaydet</button>
                  <button type="button" className="kartver-geri" onClick={() => setKalib(null)}>Vazgeç</button>
                </form>
              ) : (
                <span className="yonetim-eylemler">
                  {onay === k.no ? (
                    <>
                      <button type="button" className="kural-sil-onay" disabled={mesgul} data-test="envanter-iptal-onay"
                        onClick={() => guncelle(k.no, { durum: 'iptal' })}>İptali onayla</button>
                      <button type="button" className="kartver-geri" onClick={() => setOnay(null)}>Vazgeç</button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="kartver-geri" disabled={mesgul}
                        onClick={() => { setHata(null); setKalib({ no: k.no, deger: k.kalibrasyonDb == null ? '' : String(k.kalibrasyonDb) }) }}
                        data-test="envanter-kalib">Kalibrasyon</button>
                      {k.durum === 'iptal' ? (
                        <button type="button" className="kartver-geri" disabled={mesgul}
                          onClick={() => guncelle(k.no, { durum: 'aktif' })} data-test="envanter-aktif">Yeniden aktif</button>
                      ) : (
                        <button type="button" className="kartver-geri" disabled={mesgul}
                          onClick={() => setOnay(k.no)} data-test="envanter-iptal">İptal et</button>
                      )}
                    </>
                  )}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {kartlar?.length > 0 && gorunen.length === 0 && <p className="kartver-iskele">Eşleşen kart yok.</p>}
    </section>
  )
}

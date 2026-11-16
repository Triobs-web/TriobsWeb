// Yönetim sayfası (spec §10-8, karar 10): organizatör/admin self-servis. Bölümler: Etkinlikler; Etkinliğin
// kartları; Görevliler; yalnız admin: Organizasyonlar + organizatör hesapları, Kart envanteri.
// Yalnız API modunda ve organizatör/admin için kurulur (App.jsx + rolMenusu.izinliRota). Uyarı süreleri ve
// motor ayarları burada yok (spec kararı; API ucu var). Görünüş mevcut Kart Ver / Kurulum sınıflarıyla.
//
// Sayfa içinde seçili etkinlik (başta panelin bağlı olduğu etkinlik) kartlar bölümünü ve admin için
// görevlilerin organizasyonunu belirler; panelin bağlı olduğu etkinliği değiştirmez.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useOturum } from '../Giris/OturumKapisi.jsx'
import { YonetimApi, hataMetni } from '../../api/yonetimApi.js'
import Etkinlikler from './Etkinlikler.jsx'
import EtkinlikKartlari from './EtkinlikKartlari.jsx'
import Gorevliler from './Gorevliler.jsx'
import AdminBolumu from './AdminBolumu.jsx'
import '../KartVer/KartVerEkrani.css'
import '../Kurulum/KurulumEkrani.css'
import './YonetimEkrani.css'

export default function YonetimEkrani() {
  const oturum = useOturum()
  const admin = oturum?.kullanici?.rol === 'admin'
  const api = useMemo(() => new YonetimApi(), [])
  const [etkinlikler, setEtkinlikler] = useState(null)
  const [organizasyonlar, setOrganizasyonlar] = useState(admin ? null : [])
  const [seciliId, setSeciliId] = useState(oturum?.etkinlik?.id ?? null)
  const [hata, setHata] = useState(null)

  const etkinlikleriYukle = useCallback(async (yeniId) => {
    try {
      const liste = await api.etkinlikler()
      setEtkinlikler(liste)
      setHata(null)
      if (yeniId) setSeciliId(yeniId)
    } catch (h) {
      setHata(hataMetni(h))
    }
  }, [api])

  const orgYukle = useCallback(async () => {
    if (!admin) return
    try {
      setOrganizasyonlar(await api.organizasyonlar())
    } catch (h) {
      setHata(hataMetni(h))
    }
  }, [api, admin])

  useEffect(() => { etkinlikleriYukle(); orgYukle() }, [etkinlikleriYukle, orgYukle])

  const secili = etkinlikler?.find((e) => e.id === seciliId) ?? null
  const orgAdi = organizasyonlar?.find((o) => o.id === secili?.orgId)?.ad

  return (
    <main className="kartver yonetim" data-test="yonetim">
      <header className="kartver-bas">
        <h1>Yönetim</h1>
        <p className="kartver-alt">Etkinlikler, kartlar ve görevliler</p>
      </header>
      {hata && (
        <div className="yonetim-bolum">
          <p className="kartsec-uyari" role="alert" data-test="yonetim-hata">{hata}</p>
          <div className="kisisec-form-dugmeler">
            <button type="button" className="kartver-geri" onClick={() => { etkinlikleriYukle(); orgYukle() }}>Yeniden dene</button>
          </div>
        </div>
      )}
      {etkinlikler === null ? (
        !hata && <p className="kartver-iskele">Yükleniyor…</p>
      ) : (
        <>
          <Etkinlikler api={api} etkinlikler={etkinlikler} seciliId={seciliId} onSec={setSeciliId}
            onDegisti={etkinlikleriYukle} admin={admin} organizasyonlar={organizasyonlar}
            varsayilanOrgId={secili?.orgId ?? oturum?.etkinlik?.orgId} />
          <EtkinlikKartlari key={secili?.id ?? 'yok'} api={api} etkinlik={secili} />
          <Gorevliler api={api} admin={admin} orgId={admin ? secili?.orgId ?? null : null}
            orgAdi={orgAdi ? `${orgAdi} organizasyonu` : null} />
          {admin && <AdminBolumu api={api} organizasyonlar={organizasyonlar} onOrgDegisti={orgYukle} />}
        </>
      )}
    </main>
  )
}

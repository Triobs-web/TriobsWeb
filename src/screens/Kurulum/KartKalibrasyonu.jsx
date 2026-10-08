// Kart kalibrasyonu — ALICIYA göre. Kartların yayın gücü ve kulağı üretimden üretime
// 10 dB'e kadar değişir; her kart alıcının önünde aynı yerde 15 sn ölçülür, sunucu
// gelen her ölçümü bu farka göre düzeltir (tek eşik bütün kartlara uyar).
// Sunucu: /state.kalibrasyon {aktif, sure, uygula, son, sonuclar[]};
// komutlar kal_basla {kart}, kal_iptal, kal_sil {kart}, kal_uygula {deger}.
import { useState } from 'react'

const gorunurMu = (k) => k.status !== 'away' && k.seenAgo != null

const isaret = (v) => (v > 0 ? '+' : '') + (Math.round(v * 10) / 10) + ' dB'
const ad = (p) => p.etiket || p.name

export default function KartKalibrasyonu({ kalibrasyon: K, people, onKomut }) {
  const [secim, setSecim] = useState('')
  const [hata, setHata] = useState(null)
  if (!K) return <p className="kartver-iskele">Kalibrasyon bilgisi okunuyor…</p>

  // alıcıya en yakın kart üstte: büyük ihtimalle ölçülecek olan
  const gorunen = people.filter(gorunurMu).sort((a, b) => (b.anchorRssi ?? -999) - (a.anchorRssi ?? -999))
  const secili = gorunen.some((p) => p.id === secim) ? secim : (gorunen[0]?.id ?? '')
  const A = K.aktif
  const olculen = new Set(K.sonuclar.map((r) => r.kart))
  const eksik = people.filter((p) => !olculen.has(p.id)).map(ad)

  async function olc() {
    setHata(null)
    const r = await onKomut({ cmd: 'kal_basla', kart: secili })
    if (!r.ok) setHata(r.hata || 'Ölçüm başlatılamadı.')
  }
  async function sil(r) {
    if (!window.confirm(`${r.etiket || r.kart} kartının ölçümü silinsin mi?`)) return
    await onKomut({ cmd: 'kal_sil', kart: r.kart })
  }

  let son = null
  if (A) son = { tur: 'surer', metin: `${A.etiket || A.kart} ölçülüyor… ${Math.ceil(A.kalan)} sn kaldı · alıcı onu ${A.n_tx} kez, o alıcıyı ${A.n_rx} kez duydu` }
  else if (hata) son = { tur: 'hata', metin: hata }
  else if (K.son?.hata) son = { tur: 'hata', metin: K.son.hata.replaceAll('S3', 'alıcı') }
  else if (K.son?.uyari) son = { tur: 'uyari', metin: `${K.son.etiket} ölçüldü, ama ${K.son.uyari.replaceAll('S3', 'alıcı')}. Yakındaki kartı uzaklaştırıp tekrar ölçün.` }
  else if (K.son) son = { tur: 'tamam', metin: `${K.son.etiket} ölçüldü: alıcı onu ${K.son.tx} dBm, o alıcıyı ${K.son.rx} dBm duydu.` }

  return (
    <div className="kkal" data-test="kart-kalibrasyonu">
      <ol className="kkal-adimlar">
        <li>Kartı alıcının önünde <strong>hep aynı yere</strong> (ör. bir kol boyu uzağa işaretli noktaya) ve aynı yöne koyun: anten (USB girişinin yanındaki parça) alıcıya baksın.</li>
        <li>Öbür kartları odanın öbür ucuna götürün ya da kapatın.</li>
        <li>Kartı seçip <strong>Ölç</strong>'e basın, {K.sure} saniye kıpırdatmayın.</li>
      </ol>

      <div className="kkal-calistir">
        <label className="perspektif-etiket">Ölçülecek kart
          <select value={secili} onChange={(e) => setSecim(e.target.value)} disabled={!!A} data-test="kkal-kart">
            {gorunen.length === 0 && <option value="">görünen kart yok</option>}
            {gorunen.map((p) => (
              <option key={p.id} value={p.id}>
                {ad(p)}{p.name !== ad(p) ? ` — ${p.name}` : ''}{p.anchorRssi != null ? `   (alıcı şu an ${Math.round(p.anchorRssi)} dBm duyuyor)` : ''}
              </option>
            ))}
          </select>
        </label>
        {A
          ? <button type="button" className="kartver-geri" onClick={() => onKomut({ cmd: 'kal_iptal' })} data-test="kkal-durdur">Durdur</button>
          : <button type="button" className="kisisec-ekle" disabled={!secili} onClick={olc} data-test="kkal-olc">Ölç ({K.sure} sn)</button>}
      </div>
      {A && (
        <div className="kkal-ilerleme" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * (1 - A.kalan / K.sure))}>
          <div style={{ width: `${(100 * (1 - A.kalan / K.sure)).toFixed(0)}%` }} />
        </div>
      )}
      {son && <p className={`kkal-mesaj kkal-mesaj--${son.tur}`} role="status" data-test="kkal-mesaj">{son.metin}</p>}

      <h3 className="ayar-grup-baslik">Ölçülen kartlar</h3>
      {K.sonuclar.length === 0 ? (
        <p className="kurulum-not">Henüz ölçülen kart yok. Düzeltme en az iki kart ölçülünce anlam kazanır.</p>
      ) : (
        <div className="cift-kaydir">
          <table className="cift-tablo" data-test="kkal-tablo">
            <thead>
              <tr>
                <th scope="col">Kart</th>
                <th scope="col" className="sag" title="Alıcının kartı duyduğu güç">Alıcı onu duydu</th>
                <th scope="col" className="sag" title="Kartın alıcıyı duyduğu güç">O alıcıyı duydu</th>
                <th scope="col" className="sag" title="Yayın gücü düzeltmesi (ortancaya göre)">Yayın</th>
                <th scope="col" className="sag" title="Kulak düzeltmesi (ortancaya göre)">Kulak</th>
                <th scope="col">Ne zaman</th>
                <th scope="col"><span className="gorunmez">Sil</span></th>
              </tr>
            </thead>
            <tbody>
              {K.sonuclar.map((r) => (
                <tr key={r.kart} title={r.uyari} data-test="kkal-satir">
                  <td><strong>{r.etiket || r.kart}</strong>{r.uyari ? ' ⚠' : ''}</td>
                  <td className="sag sayi">{r.tx} dBm</td>
                  <td className="sag sayi">{r.rx} dBm</td>
                  <td className="sag sayi">{K.sonuclar.length > 1 ? isaret(r.tx_duz) : '—'}</td>
                  <td className="sag sayi">{K.sonuclar.length > 1 ? isaret(r.rx_duz) : '—'}</td>
                  <td className="sayi kkal-zaman">{r.zaman}</td>
                  <td><button type="button" className="kkal-sil" onClick={() => sil(r)}>sil</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="kurulum-not">
        {K.sonuclar.length > 0 && (eksik.length ? `Ölçülmeyenler (düzeltme 0): ${eksik.join(', ')}` : 'Bütün kartlar ölçüldü.')}
      </p>
      {K.elle && Object.keys(K.elle).length > 0 && (
        <p className="kurulum-not" data-test="kkal-elle">
          Elle düzeltme (her ölçüme eklenir, yukarıdaki anahtardan bağımsız):{' '}
          {Object.entries(K.elle).map(([kart, db]) => {
            const p = people.find((x) => x.id === kart)
            return `${p ? ad(p) : kart} ${isaret(db)}`
          }).join(' · ')}
        </p>
      )}
      <label className="kkal-uygula">
        <input type="checkbox" checked={!!K.uygula} onChange={(e) => onKomut({ cmd: 'kal_uygula', deger: e.target.checked })} data-test="kkal-uygula" />
        Ölçümleri bu düzeltmelerle kullan
      </label>
    </div>
  )
}

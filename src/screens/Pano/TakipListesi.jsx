// Takip listesi (tasarım tuvali "Pano"): organizatör görmek istediği kişilerin adını yazıp ekler; tabloda her biri
// için durum (Grupta / Boşta / Görünmüyor), şu an kiminle olduğu ve ne kadar süredir birlikte oldukları görünür.
// Liste tarayıcıda etkinlik başına saklanır (useKalici). Mantık api/takip.js'te.
// Telefonda tablo satırları kart olur: ad + süre + çıkar, altında durum ve kiminle.
import { useState } from 'react'
import {
  takipOnerileri, takibeEkle, takiptenCikar, takipSatirlari, takipOzeti, takipSuresi, sureBasamagi,
  DURUM_ADI, satirAdi, satirKurumu, satirHarfleri,
} from '../../api/takip.js'
import { SURE_RENKLERI } from '../../api/gruplar.js'
import Simge from '../../components/Simge.jsx'
import './TakipListesi.css'

const DURUM_HAPI = { grup: 'hap--mavi', bosta: 'hap--pasif', yok: 'hap--notr' }

function Avatar({ kisi, kucuk = false }) {
  return <span className={`takip-avatar ${kucuk ? 'takip-avatar--kucuk' : ''}`} aria-hidden="true">{satirHarfleri(kisi)}</span>
}

// Ad yazdıkça açılan öneri listesi (combobox): ↑ ↓ ile seçilir, Enter ile eklenir, Esc temizler.
function KisiEkle({ people, takip, onEkle }) {
  const [metin, setMetin] = useState('')
  const [isaret, setIsaret] = useState(0)
  const [odakta, setOdakta] = useState(false)
  const { oneriler, zatenTakipte } = takipOnerileri(people, takip, metin)
  const yazili = metin.trim()
  const acik = odakta && yazili.length > 0
  const hi = Math.max(0, Math.min(isaret, oneriler.length - 1))
  const ekle = (k) => { onEkle(k); setMetin(''); setIsaret(0) }
  const tus = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIsaret(Math.min(hi + 1, oneriler.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIsaret(Math.max(hi - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (oneriler.length) ekle(oneriler[hi]) }
    else if (e.key === 'Escape') { setMetin(''); setIsaret(0) }
  }
  return (
    <div className="takip-ekle arama-kutu">
      <label htmlFor="takip-ara" className="gorunmez">Takip listesine kişi ekle</label>
      <Simge ad="kisiEkle" boyut={18} />
      <input id="takip-ara" className="arama" type="text" role="combobox" aria-autocomplete="list"
        aria-controls="takip-oneriler" aria-expanded={acik && oneriler.length > 0}
        aria-activedescendant={acik && oneriler.length ? `takip-oneri-${oneriler[hi].id}` : undefined}
        autoComplete="off" spellCheck={false} placeholder="İsim yazın, ör. Zeynep Arslan" value={metin}
        onChange={(e) => { setMetin(e.target.value); setIsaret(0) }} onKeyDown={tus}
        onFocus={() => setOdakta(true)} onBlur={() => setOdakta(false)} data-test="takip-ara" />
      {acik && (
        <div className="takip-oneriler acilir" data-test="takip-oneriler">
          {oneriler.length > 0 ? (
            <>
              <ul id="takip-oneriler" role="listbox" aria-label="Eşleşen kişiler">
                {oneriler.map((k, i) => (
                  <li key={k.id} id={`takip-oneri-${k.id}`} role="option" aria-selected={i === hi}
                    className={`takip-oneri ${i === hi ? 'takip-oneri--isaretli' : ''}`}
                    onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setIsaret(i)} onClick={() => ekle(k)}
                    data-test="takip-oneri">
                    <Avatar kisi={k} />
                    <span className="takip-oneri-metin">
                      <strong>{satirAdi(k)}</strong>
                      <span>{satirKurumu(k)}</span>
                    </span>
                    <span className="takip-oneri-ekle">Ekle</span>
                  </li>
                ))}
              </ul>
              <p className="takip-oneri-ipucu" aria-hidden="true">↑ ↓ ile seçin, Enter ile ekleyin</p>
            </>
          ) : (
            <p className="takip-oneri-yok" role="status">
              {zatenTakipte ? `“${yazili}” zaten takip listenizde.` : `“${yazili}” adında bir katılımcı bulunamadı. Yazımı kontrol edin.`}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function Kiminle({ kisiler }) {
  if (!kisiler.length) return <span className="takip-kimse">Şu an kimseyle değil</span>
  return (
    <ul className="takip-kiminle" aria-label="Birlikte olduğu kişiler">
      {kisiler.map((k) => (
        <li key={k.id}>
          <Avatar kisi={k} kucuk />
          <span className="takip-kiminle-ad"><strong>{satirAdi(k)}</strong>{k.org && <span> · {k.org}</span>}</span>
        </li>
      ))}
    </ul>
  )
}

export default function TakipListesi({ people, live, takip, onTakip, onKisiSec, onBuyukGorunum }) {
  const [mesaj, setMesaj] = useState('')
  const satirlar = takipSatirlari(people, live, takip)
  const ozet = takipOzeti(satirlar)

  const ekle = (k) => { onTakip((t) => takibeEkle(t, k.id)); setMesaj(`${satirAdi(k)} takip listesine eklendi`) }
  const cikar = (k) => { onTakip((t) => takiptenCikar(t, k.id)); setMesaj(`${satirAdi(k)} takip listesinden çıkarıldı`) }
  const temizle = () => { onTakip([]); setMesaj('Takip listesi temizlendi') }

  return (
    <section className="takip" aria-labelledby="takip-baslik" data-test="takip">
      <div className="takip-bas">
        <div className="takip-bas-metin">
          <h2 id="takip-baslik">Takip listesi</h2>
          <p>Görmek istediğiniz kişilerin adını yazıp ekleyin. Listede yalnız eklediğiniz kişiler ve şu an yanlarında olanlar görünür.</p>
        </div>
        <button type="button" className="dugme dugme--ikincil" onClick={onBuyukGorunum} data-test="buyuk-gorunum">
          <Simge ad="buyut" boyut={16} />
          <span>Büyük görünüm</span>
        </button>
      </div>

      <KisiEkle people={people} takip={takip} onEkle={ekle} />
      <span className="gorunmez" aria-live="polite">{mesaj}</span>

      {satirlar.length > 0 ? (
        <div className="takip-liste">
          <div className="takip-ozet">
            <p className="sayi yalniz-genis">
              <span><strong>{ozet.toplam}</strong> kişi takipte</span>
              <span className="takip-ozet-nokta" aria-hidden="true" />
              <span>Grupta <strong>{ozet.grupta}</strong></span>
              <span className="takip-ozet-nokta" aria-hidden="true" />
              <span>Boşta <strong>{ozet.bosta}</strong></span>
            </p>
            <p className="sayi yalniz-dar">
              <span><strong>{ozet.toplam}</strong> kişi · grupta <strong>{ozet.grupta}</strong> · boşta <strong>{ozet.bosta}</strong></span>
            </p>
            <button type="button" className="dugme dugme--metin" onClick={temizle} data-test="takip-temizle">
              <span className="yalniz-genis">Listeyi temizle</span><span className="yalniz-dar">Temizle</span>
            </button>
          </div>
          <div className="tablo-kart">
            <table className="tablo takip-tablo">
              <thead>
                <tr>
                  <th scope="col" className="tk-kisi">Kişi</th>
                  <th scope="col" className="tk-durum">Durum</th>
                  <th scope="col" className="tk-kiminle">Kiminle</th>
                  <th scope="col" className="tk-sure">Süre</th>
                  <th scope="col" className="tk-islem"><span className="gorunmez">İşlem</span></th>
                </tr>
              </thead>
              <tbody>
                {satirlar.map(({ kisi, durum, kiminle, saniye }) => (
                  <tr key={kisi.id} data-test="takip-satir">
                    <th scope="row" className="tk-kisi">
                      <button type="button" className="takip-kisi" onClick={() => onKisiSec(kisi.id)}
                        title="Ayrıntıyı aç">
                        <Avatar kisi={kisi} />
                        <span className="takip-kisi-metin">
                          <strong>{satirAdi(kisi)}</strong>
                          <span>{satirKurumu(kisi)}</span>
                        </span>
                      </button>
                    </th>
                    <td className="tk-durum">
                      <span className={`hap ${DURUM_HAPI[durum]}`}><span className="takip-durum-nokta" aria-hidden="true" />{DURUM_ADI[durum]}</span>
                    </td>
                    <td className="tk-kiminle"><Kiminle kisiler={kiminle} /></td>
                    <td className="tk-sure">
                      <span className={`takip-sure takip-sure--${sureBasamagi(saniye)} sayi`}>{takipSuresi(saniye)}</span>
                    </td>
                    <td className="tk-islem">
                      <button type="button" className="dugme dugme--hayalet dugme--ikon takip-cikar"
                        aria-label={`Takip listesinden çıkar: ${satirAdi(kisi)}`} onClick={() => cikar(kisi)}>
                        <Simge ad="kapat" boyut={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="kart takip-bos" data-test="takip-bos">
          <Simge ad="kisiEkle" boyut={24} />
          <h3>Henüz kimseyi eklemediniz</h3>
          <p>Yukarıdaki alana bir isim yazın ve listeden seçin. Eklediğiniz her kişinin şu an kiminle olduğunu ve ne kadar süredir birlikte olduklarını burada görürsünüz.</p>
        </div>
      )}
    </section>
  )
}

/** Süre renklerinin açıklaması (Pano'nun altında). */
export function SureLejanti() {
  return (
    <div className="sure-lejant">
      <p className="sure-lejant-satir">
        <strong>Süre</strong>
        {SURE_RENKLERI.map((r, i) => (
          <span key={r.ad}><i className={`sure-nokta sure-nokta--${i + 1}`} aria-hidden="true" />{r.etiket}</span>
        ))}
      </p>
      <p className="sure-lejant-not">Grupların yeri salondaki yeri göstermez; yalnız şu an kimlerin birlikte olduğunu gösterir.</p>
    </div>
  )
}

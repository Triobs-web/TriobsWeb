// Takip listesi (tasarım tuvali "Pano"; sadeleşme Şevval 16.12.2026) — Pano'nun tek görünümü.
// · Kişi ekleme (yalnız isim ve şirket): arama kutusu + şirket seçimi; kutuya tıklayınca liste yazmadan da açılır.
// · Figür kutusu: takip edilenlerin şu anki grupları, canlı (takip edilen kırmızı ve ortada, yanındakiler gri;
//   yalnız kalan takip kişisi çizilmez). Süre renkle söylenmez; 5 dk'yı geçen görüşmede yazılı uyarı çıkar.
//   "Gün boyu" görünümü burada yok (Şevval, 16.12.2026: bu sayfa canlı veriyi gösterir).
// · Tablo: her takip edilen için durum (Grupta / Boşta / Görünmüyor), şu an kiminle ve ne kadar süredir.
//   Telefonda satırlar kart olur: ad + süre + çıkar, altında durum ve kiminle.
// · "Büyük görünüm": bütün salonu tam ekran sayfada açar (eski sunum modu, ?clean=1).
// Liste tarayıcıda etkinlik başına saklanır (useKalici, PanoEkrani). Mantık api/takip.js'te.
import { useCallback, useMemo, useRef, useState } from 'react'
import {
  takipOnerileri, oneriYokYazisi, takibeEkle, takiptenCikar, takipSatirlari, takipOzeti, takipSuresi,
  DURUM_ADI, satirAdi, satirKurumu, satirHarfleri,
} from '../../api/takip.js'
import { kurumlar } from '../../api/filtre.js'
import CanliGruplar from '../../components/CanliGruplar.jsx'
import Simge from '../../components/Simge.jsx'
import { useDisariKapat } from '../../components/useDisariKapat.js'
import './TakipListesi.css'

const DURUM_HAPI = { grup: 'hap--mavi', bosta: 'hap--pasif', yok: 'hap--notr' }
const DAR_EKRAN = '(max-width: 600px), (max-height: 500px)' // telefon (dik ya da yan)
const BOS = []

function Avatar({ kisi, kucuk = false }) {
  return <span className={`takip-avatar ${kucuk ? 'takip-avatar--kucuk' : ''}`} aria-hidden="true">{satirHarfleri(kisi)}</span>
}

// Kişi ekleme: öneri listeli arama (combobox) + şirket seçimi. Kutuya tıklayınca herkes listelenir; yazdıkça ya da
// şirket seçince liste daralır. ↑ ↓ ile gezilir, Enter ile eklenir, Esc kapatır ve yazıyı temizler.
// Biri eklenince liste kapanır (Şevval, 20.12.2026; mobil uygulamayla aynı): başka biri için kutuya yeniden dokunulur.
// Dokunarak / tıklayarak eklenince kutu da odağı bırakır (telefonda klavye kapanır); Enter'la eklenince odak kutuda
// kalır, yazmaya devam edilebilir.
function KisiEkle({ people, takip, onEkle }) {
  const [metin, setMetin] = useState('')
  const [kurum, setKurum] = useState('')
  const [isaret, setIsaret] = useState(0)
  const [acik, setAcik] = useState(false)
  const kutuRef = useRef(null)
  const girdiRef = useRef(null)
  const kapat = useCallback(() => setAcik(false), [])
  useDisariKapat(acik, kapat, kutuRef)
  const kurumListesi = useMemo(() => kurumlar(people), [people])
  const { oneriler, zatenTakipte } = takipOnerileri(people, takip, metin, kurum)
  const hi = Math.max(0, Math.min(isaret, oneriler.length - 1))

  const ekle = (k, { klavyeyle = false } = {}) => {
    onEkle(k)
    setMetin('')
    setIsaret(0)
    setAcik(false)
    if (!klavyeyle) girdiRef.current?.blur()
  }
  // Klavyeyle gezerken işaretli satır listenin görünen yerinde kalsın (fareyle üzerine gelince kaydırılmaz).
  const klavyeyleIsaretle = (i) => {
    setIsaret(i)
    document.getElementById(`takip-oneri-${oneriler[i]?.id}`)?.scrollIntoView({ block: 'nearest' })
  }
  const tus = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (acik) klavyeyleIsaretle(Math.min(hi + 1, oneriler.length - 1))
      else setAcik(true)
    } else if (e.key === 'ArrowUp') { e.preventDefault(); klavyeyleIsaretle(Math.max(hi - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (acik && oneriler.length) ekle(oneriler[hi], { klavyeyle: true }) }
    else if (e.key === 'Escape') { setMetin(''); setIsaret(0) }
  }
  // Şirket seçilince o şirketin kişileri aramanın altında listelenir. Odak seçimde kalır: klavyeyle şirketler
  // arasında gezilirken (ok tuşu her basışta değer değiştirir) odak kaçmasın.
  // Telefonda kutuya dokununca kutu ekranın üstüne kayar: öneri listesi klavyenin üstünde kalan yerde görünsün.
  const odaklandi = (e) => {
    setAcik(true)
    if (window.matchMedia?.(DAR_EKRAN).matches) e.currentTarget.scrollIntoView({ block: 'start' })
  }
  const kurumSec = (deger) => {
    setKurum(deger)
    setIsaret(0)
    setAcik(true)
  }

  return (
    <div className="takip-ekle" ref={kutuRef}
      onBlur={(e) => { if (!kutuRef.current?.contains(e.relatedTarget)) setAcik(false) }}>
      <div className="takip-ara arama-kutu">
        <label htmlFor="takip-ara" className="gorunmez">Takip listesine kişi ekle: isim ya da şirket</label>
        <Simge ad="kisiEkle" boyut={18} />
        <input id="takip-ara" ref={girdiRef} className="arama" type="text" role="combobox" aria-autocomplete="list"
          aria-controls="takip-oneriler" aria-expanded={acik}
          aria-activedescendant={acik && oneriler.length ? `takip-oneri-${oneriler[hi].id}` : undefined}
          autoComplete="off" spellCheck={false} placeholder="İsim ya da şirket yazın" value={metin}
          onChange={(e) => { setMetin(e.target.value); setIsaret(0); setAcik(true) }} onKeyDown={tus}
          onFocus={odaklandi} onClick={() => setAcik(true)} data-test="takip-ara" />
        {acik && (
          <div className="takip-oneriler acilir" data-test="takip-oneriler">
            {oneriler.length > 0 ? (
              <>
                <ul id="takip-oneriler" role="listbox" aria-label="Eklenebilecek kişiler">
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
              <p className="takip-oneri-yok" role="status">{oneriYokYazisi({ metin, kurum, zatenTakipte })}</p>
            )}
          </div>
        )}
      </div>
      <label className="takip-kurum">
        <span>Şirket</span>
        <span className="secim-kutu">
          <select className="secim" value={kurum} onChange={(e) => kurumSec(e.target.value)} data-test="takip-kurum">
            <option value="">Hepsi</option>
            {kurum && !kurumListesi.includes(kurum) && <option value={kurum}>{kurum}</option>}
            {kurumListesi.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <Simge ad="asagi" boyut={16} />
        </span>
      </label>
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

export default function TakipListesi({ people, live, takip, onTakip, onKisiSec, vurgulanan = BOS, buyukGorunumAdresi }) {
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
          <p>Görmek istediğiniz kişileri isim ya da şirketle arayıp ekleyin. Yalnız eklediğiniz kişiler ve şu an yanlarında olanlar görünür.</p>
        </div>
        <a className="dugme dugme--ikincil" href={buyukGorunumAdresi} data-test="buyuk-gorunum"
          title="Bütün salonu tam ekranda göster">
          <Simge ad="buyut" boyut={16} />
          <span>Büyük görünüm</span>
        </a>
      </div>

      <KisiEkle people={people} takip={takip} onEkle={ekle} />
      <span className="gorunmez" aria-live="polite">{mesaj}</span>

      {satirlar.length > 0 && (
        <section className="kart takip-sahne" aria-labelledby="takip-sahne-baslik" data-test="takip-sahne">
          <h3 id="takip-sahne-baslik">Şu an birlikte olanlar</h3>
          <CanliGruplar people={people} live={live} takip={takip} vurgulanan={vurgulanan} onKisiSec={onKisiSec} />
        </section>
      )}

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
                  <tr key={kisi.id} className={vurgulanan.includes(kisi.id) ? 'takip-satir--vurgulu' : undefined}
                    data-test="takip-satir">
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
                      <span className={`takip-sure ${saniye == null ? 'takip-sure--yok' : ''} sayi`}>{takipSuresi(saniye)}</span>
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
          <p>Yukarıdaki alana bir isim ya da şirket yazın, ya da alana tıklayıp listeden seçin. Eklediğiniz her kişinin şu an kiminle olduğunu ve ne kadar süredir birlikte olduklarını burada görürsünüz.</p>
        </div>
      )}
    </section>
  )
}

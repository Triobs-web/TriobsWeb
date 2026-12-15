// Karşılama masası, tek sayfa (tasarım tuvali "Kart ver"): solda kişi listesi (arama, Tümü / Bekliyor / Verildi
// süzgeci, KİŞİ · MESLEK · İŞ · KART tablosu), sağda panel. Panel varsayılanda "Kişi ekle"dir; listeden biri
// seçilince "Kart ver", ayrıca "Kişiyi düzenle", "CSV ile toplu yükle" ve "Kartı kontrol et" olur.
// Dar ekranda (≤900) panel alttan açılan pencere olur; liste kart görünümüne geçer (≤600).
// Kart, üstündeki numarayla verilir (NFC yok): masadaki açık ve boş kartlar çip olarak önerilir.
// Panel durumu üst bileşende tutulur (Pano kısayolu, kayıp kart uyarısı ve "Kart değiştirildi" de panel açar).
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Simge from '../../components/Simge.jsx'
import { useMedya, DAR_EKRAN } from '../../components/useMedya.js'
import { apiModuMu } from '../../api/oturum.js'
import {
  MASA_SUZGECLERI, masaSuz, masaSayilari, masaSirala, masaBosMetni, katilimciAra, kisiMetasi, rolAdi,
  kartDurumu, kartSatiri, bostakiKartlar, acikEsikSn, kartOner, ayniAdliKisi, BOS_KISI_FORMU, kisiGonderimi,
  duzenlemeFarki,
} from '../../api/masaYardim.js'
import KisiFormu from './KisiFormu.jsx'
import CsvYukle from './CsvYukle.jsx'
import { KartKontrol } from './KayipKartlar.jsx'
import './KartMasasi.css'

const ROLLER = [
  { deger: 'investor', etiket: 'Yatırımcı' },
  { deger: 'founder', etiket: 'Girişimci' },
  { deger: 'guest', etiket: 'Misafir' },
]
const CIP_EN_COK = 10
const ODAKLANIR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
const SUNUCU_YOK = 'Sunucuya ulaşılamıyor. Tekrar deneyin.'

/**
 * panel: { tur: 'ekle'|'ver'|'duzenle'|'csv'|'kontrol', kisi?, kayip?, kart?, ad?, hata?, acik, surum, odak? }
 * onPanelAc(p) yeni paneli açar; onPanelKapat() "Kişi ekle"ye döner (dar ekranda pencere kapanır).
 */
export default function KartMasasi({
  api, katilimcilar, kartlar, kayiplar, kontrolEdildi, kopuk, panel, onPanelAc, onPanelKapat,
  hedefKart, onHedefBirak, sonAtama, geriAliniyor, onGeriAl, onAtandi, onEklendi, onDuzenlendi, onYenile,
  onKontrolEdildi, onKartDegisti,
}) {
  const dar = useMedya(DAR_EKRAN)
  const esikSn = acikEsikSn(apiModuMu())
  const [arama, setArama] = useState('')
  const [suzgec, setSuzgec] = useState('tumu')
  const aramaRef = useRef(null)

  const pencereAcik = dar && panel.acik
  const seciliId = panel.tur === 'ver' || panel.tur === 'duzenle' ? panel.kisi?.kisiId : null
  const panelRef = useRef(null)
  const seciliRef = useRef(seciliId)
  seciliRef.current = seciliId

  // İş bitince (kart verildi / kişi eklendi) geniş ekranda imleç aramaya döner ve yazı seçili gelir: sıradaki kişinin
  // adı yazılınca eskisinin yerine geçer (aynı kurumdan birkaç kişiye kart verilirken liste de korunur).
  useEffect(() => {
    if (panel.odak !== 'arama' || dar) return
    aramaRef.current?.focus()
    aramaRef.current?.select()
  }, [panel.surum, panel.odak, dar])

  // Alttan açılan pencere açıkken sayfa kaymasın; Esc pencereyi / seçimi kapatır.
  useEffect(() => {
    if (!pencereAcik) return undefined
    document.documentElement.classList.add('kv-kilit')
    return () => document.documentElement.classList.remove('kv-kilit')
  }, [pencereAcik])
  // Pencere açıkken Tab pencerenin içinde döner (arkadaki sayfa örtünün altında); kapanınca odak pencereyi açan
  // düğmeye döner. Satırdaki "Kart ver" düğmesi pencere açıkken "Seçili" yazısına dönüştüğü için o durumda aynı
  // kişinin satırına (Kart ver düğmesi, yoksa adı) döner.
  // useLayoutEffect: açan öğe, panelin kendi odak efekti (ad / kart alanı) çalışmadan önce alınır.
  useLayoutEffect(() => {
    if (!pencereAcik) return undefined
    const acan = document.activeElement
    const kisiId = seciliRef.current
    const tus = (e) => {
      if (e.key !== 'Tab' || !panelRef.current) return
      const odaklanir = [...panelRef.current.querySelectorAll(ODAKLANIR)].filter((el) => el.getClientRects().length > 0)
      if (!odaklanir.length) return
      const ilk = odaklanir[0], son = odaklanir.at(-1)
      if (!panelRef.current.contains(document.activeElement)) { e.preventDefault(); ilk.focus() }
      else if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus() }
      else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus() }
    }
    document.addEventListener('keydown', tus)
    return () => {
      document.removeEventListener('keydown', tus)
      let hedef = acan instanceof HTMLElement && acan.isConnected && acan !== document.body ? acan : null
      if (!hedef && kisiId) {
        const satir = [...document.querySelectorAll('[data-test="masa-satir"]')].find((tr) => tr.dataset.kisi === kisiId)
        hedef = satir?.querySelector('[data-test="kart-ver-satir"]') ?? satir?.querySelector('[data-test="masa-ad"]') ?? null
      }
      hedef?.focus({ preventScroll: true })
    }
  }, [pencereAcik])
  useEffect(() => {
    if (panel.tur === 'ekle' && !pencereAcik) return undefined
    const tus = (e) => { if (e.key === 'Escape') onPanelKapat() }
    window.addEventListener('keydown', tus)
    return () => window.removeEventListener('keydown', tus)
  }, [panel.tur, pencereAcik, onPanelKapat])

  function kisiSec(kisi) {
    onPanelAc({ tur: 'ver', kisi, kart: hedefKart ?? '' })
    if (hedefKart) onHedefBirak()
  }
  const kontrolEt = (kayip) => onPanelAc({ tur: 'kontrol', kayip })
  const adlaEkle = (ad) => onPanelAc({ tur: 'ekle', ad })

  const not = sonAtama && (
    <SonAtamaNotu atama={sonAtama} geriAliniyor={geriAliniyor} onGeriAl={onGeriAl} />
  )

  return (
    <div className="kv" data-test="kart-masasi">
      <div className="kv-sol">
        <MasaListesi
          dar={dar} katilimcilar={katilimcilar} kayiplar={kayiplar} kontrolEdildi={kontrolEdildi}
          arama={arama} setArama={setArama} suzgec={suzgec} setSuzgec={setSuzgec} aramaRef={aramaRef}
          seciliId={seciliId} tazeKart={sonAtama?.kart} hedefKart={hedefKart} onHedefBirak={onHedefBirak}
          not={dar ? not : null} onSec={kisiSec} onKontrol={kontrolEt} onAdlaEkle={adlaEkle}
          onEkle={() => onPanelAc({ tur: 'ekle' })} onCsv={() => onPanelAc({ tur: 'csv' })}
        />
      </div>

      {pencereAcik && <div className="kv-perde" aria-hidden="true" onClick={onPanelKapat} />}
      <section
        ref={panelRef}
        className={`kv-panel ${panel.acik ? 'kv-panel--acik' : ''}`}
        aria-labelledby="kv-panel-baslik"
        role={pencereAcik ? 'dialog' : undefined}
        aria-modal={pencereAcik ? 'true' : undefined}
        data-test="kv-panel"
      >
        {!dar && not}
        <Panel
          key={`${panel.tur}-${panel.surum}`}
          panel={panel} dar={dar} api={api} kopuk={kopuk} katilimcilar={katilimcilar} kartlar={kartlar}
          esikSn={esikSn} hedefKart={hedefKart} onHedefBirak={onHedefBirak} onPanelAc={onPanelAc}
          onPanelKapat={onPanelKapat} onAtandi={onAtandi} onEklendi={onEklendi} onDuzenlendi={onDuzenlendi}
          onYenile={onYenile} onKisiSec={kisiSec} onKontrolEdildi={onKontrolEdildi} onKartDegisti={onKartDegisti}
        />
      </section>
    </div>
  )
}

// --- Son atama notu: yeşil kutu, "Geri al" (birkaç dakika) ---
function SonAtamaNotu({ atama, geriAliniyor, onGeriAl }) {
  const metin = atama.yeni
    ? `${atama.ad} eklendi, kartı ${atama.kart}.`
    : `${atama.ad} kartını aldı: ${atama.kart}${atama.eskiKart ? ` (Kart ${atama.eskiKart} yerine)` : ''}.`
  return (
    <div className="kv-not" role="status" data-test="verildi">
      <Simge ad="onay" boyut={18} />
      <span className="kv-not-metin">{metin}</span>
      <button type="button" className="kv-not-geri" disabled={geriAliniyor} onClick={onGeriAl}
        aria-label={`Geri al: ${atama.ad}, Kart ${atama.kart}`} data-test="geri-al">
        {geriAliniyor ? 'Geri alınıyor…' : 'Geri al'}
      </button>
    </div>
  )
}

// --- Sol: arama, süzgeç, liste ---
function MasaListesi({
  dar, katilimcilar, kayiplar, kontrolEdildi, arama, setArama, suzgec, setSuzgec, aramaRef, seciliId, tazeKart,
  hedefKart, onHedefBirak, not, onSec, onKontrol, onAdlaEkle, onEkle, onCsv,
}) {
  const yukleniyor = katilimcilar === null
  const sayilar = yukleniyor ? null : masaSayilari(katilimcilar)
  const liste = yukleniyor ? [] : masaSirala(katilimciAra(masaSuz(katilimcilar, suzgec), arama))
  const kayipKart = new Map((kayiplar ?? []).filter((k) => !kontrolEdildi.has(k.kart)).map((k) => [k.kisi.kisiId, k]))
  const q = arama.trim()

  return (
    <>
      <div className="kv-araclar">
        <div className={`arama-kutu kv-arama ${arama ? 'kv-arama--dolu' : ''}`}>
          <Simge ad="ara" boyut={18} />
          {/* Enter: listedeki ilk kişi açılır (kart numarası alanına geçilir) — klavyeyle en hızlı yol. */}
          <input ref={aramaRef} type="search" className="arama arama--zeminde" value={arama}
            onChange={(e) => setArama(e.target.value)} placeholder="Ad ya da kurum"
            onKeyDown={(e) => { if (e.key === 'Enter' && q && liste.length) { e.preventDefault(); onSec(liste[0]) } }}
            aria-label="Kişi ara" aria-describedby="kv-arama-ipucu" autoComplete="off" enterKeyHint="search"
            data-test="masa-ara" />
          <span id="kv-arama-ipucu" className="gorunmez">Enter ile listedeki ilk kişiye kart verilir.</span>
          {arama && (
            <button type="button" className="kv-arama-sil" aria-label="Aramayı temizle"
              onClick={() => { setArama(''); aramaRef.current?.focus() }}>
              <Simge ad="kapat" boyut={16} />
            </button>
          )}
        </div>
        <div className="bolmeli kv-suzgec" role="group" aria-label="Süzgeç">
          {MASA_SUZGECLERI.map((s) => (
            <button key={s.deger} type="button" className="bolmeli-dugme" aria-pressed={suzgec === s.deger}
              onClick={() => setSuzgec(s.deger)} data-test={`suzgec-${s.deger}`}>
              {s.etiket}
              {sayilar && <span className="bolmeli-sayi">{sayilar[s.deger]}</span>}
            </button>
          ))}
        </div>
        {dar && (
          <button type="button" className="dugme dugme--birincil kv-dar-ekle" onClick={onEkle} data-test="kisi-ekle-ac">
            <Simge ad="kisiEkle" boyut={18} /> Kişi ekle
          </button>
        )}
      </div>

      {hedefKart && (
        <div className="kv-hedef" role="status" data-test="hedef-kart">
          <span>Kart <strong>{hedefKart}</strong> için kişi seçin: “Kart ver”e basınca numara hazır gelir.</span>
          <button type="button" className="dugme dugme--hayalet" onClick={onHedefBirak}>Vazgeç</button>
        </div>
      )}

      {not}

      {yukleniyor ? (
        <ListeIskeleti />
      ) : katilimcilar.length === 0 ? (
        <div className="kart kv-bos" data-test="masa-bos">
          <h2>Henüz kişi yok</h2>
          <p>Hazır liste yüklendiğinde kişiler burada görünür. Listede olmayanları {dar ? 'kendiniz' : 'sağdaki formdan'} ekleyebilirsiniz.</p>
          <div className="kv-bos-dugmeler">
            {dar && <button type="button" className="dugme dugme--birincil dugme--buyuk" onClick={onEkle}>Kişi ekle</button>}
            <button type="button" className="dugme dugme--ikincil" onClick={onCsv} data-test="csv-ac">CSV ile toplu yükle</button>
          </div>
        </div>
      ) : liste.length === 0 ? (
        <div className="kart kv-bos" data-test="masa-sonuc-yok">
          <h2>{masaBosMetni(suzgec, arama)}</h2>
          <div className="kv-bos-dugmeler">
            {q && (
              <button type="button" className="dugme dugme--ikincil" onClick={() => onAdlaEkle(q)} data-test="adla-ekle">
                <Simge ad="arti" boyut={18} /> “{q}” adıyla ekle
              </button>
            )}
            {suzgec !== 'tumu' && (
              <button type="button" className="dugme dugme--ikincil" onClick={() => setSuzgec('tumu')}>Tümünü göster</button>
            )}
          </div>
        </div>
      ) : (
        <div className="tablo-kart kv-tablo-kart">
          <table className="tablo kv-tablo" data-test="masa-liste">
            <caption className="gorunmez">Katılımcılar: {liste.length} kişi</caption>
            <thead>
              <tr>
                <th scope="col">Kişi</th>
                <th scope="col" className="kv-sutun-genis">Meslek</th>
                <th scope="col" className="kv-sutun-genis">İş</th>
                <th scope="col" className="kv-sutun-kart">Kart</th>
              </tr>
            </thead>
            <tbody>
              {liste.map((k) => (
                <MasaSatiri key={k.kisiId} kisi={k} secili={k.kisiId === seciliId} taze={k.atananKart && k.atananKart === tazeKart}
                  kayip={kayipKart.get(k.kisiId)} onSec={onSec} onKontrol={onKontrol} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function MasaSatiri({ kisi: k, secili, taze, kayip, onSec, onKontrol }) {
  let kartHucresi
  if (kayip) {
    kartHucresi = (
      <button type="button" className="kv-kayip" onClick={() => onKontrol(kayip)} data-test="kayip-kontrol-satir">
        <Simge ad="uyari" boyut={16} /> Kart {k.atananKart} · Kontrol et
      </button>
    )
  } else if (secili) {
    kartHucresi = <span className="hap hap--mavi" data-test="secili">Seçili</span>
  } else if (k.atananKart) {
    kartHucresi = (
      <span className={`kv-num ${taze ? 'kv-num--taze' : ''}`} aria-label={`Kart ${k.atananKart}`}>{k.atananKart}</span>
    )
  } else {
    kartHucresi = (
      <button type="button" className="dugme dugme--ikincil kv-ver" onClick={() => onSec(k)}
        aria-label={`${k.ad}: kart ver`} data-test="kart-ver-satir">
        Kart ver
      </button>
    )
  }
  return (
    <tr className={secili ? 'kv-secili' : undefined} data-test="masa-satir" data-kisi={k.kisiId}>
      <th scope="row" className="kv-kisi">
        <span className="kv-ad-satir">
          <button type="button" className="kv-ad" onClick={() => onSec(k)} data-test="masa-ad"
            title={k.atananKart ? 'Kartı değiştir ya da bilgileri düzenle' : 'Kart ver ya da bilgileri düzenle'}>
            {k.ad}
          </button>
          {k.ayrildi && !k.atananKart && <span className="hap hap--pasif">Ayrıldı</span>}
        </span>
        <span className="kv-meta">{kisiMetasi(k)}</span>
      </th>
      <td className="kv-sutun-genis kv-meslek">
        {rolAdi(k.rol) || '—'}
        {k.rol === 'investor' && k.yildiz > 0 && (
          <>{' '}<span className="kv-yildiz" aria-label={`${k.yildiz} yıldız`}>{'★'.repeat(k.yildiz)}</span></>
        )}
      </td>
      <td className="kv-sutun-genis kv-hucre">{k.kurum || <span className="kv-soluk">—</span>}</td>
      <td className="kv-sutun-kart">{kartHucresi}</td>
    </tr>
  )
}

function ListeIskeleti() {
  return (
    <div className="tablo-kart kv-iskelet" aria-busy="true" aria-label="Kişiler yükleniyor">
      <div className="kv-iskelet-bas" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="kv-iskelet-satir"><span className="iskelet" /><span className="iskelet" /></div>
      ))}
    </div>
  )
}

// --- Sağ: panel içeriği (her açılışta yeniden kurulur: key = tür + sürüm) ---
function Panel(p) {
  const { panel, dar, onPanelKapat } = p
  const kapat = (
    <button type="button" className="dugme dugme--ikon dugme--hayalet kv-kapat" onClick={onPanelKapat}
      aria-label={panel.tur === 'ekle' ? 'Kapat' : 'Vazgeç'} data-test="panel-kapat">
      <Simge ad="kapat" boyut={18} />
    </button>
  )
  // Geniş ekranda "Kişi ekle" hep açıktır (kapatılacak bir şey yok); diğer türler × ile Kişi ekle'ye döner.
  const kapatGoster = dar || panel.tur !== 'ekle'

  if (panel.tur === 'ver') return <VerPaneli {...p} kapat={kapatGoster && kapat} />
  if (panel.tur === 'duzenle') return <DuzenlePaneli {...p} kapat={kapatGoster && kapat} />
  if (panel.tur === 'csv') {
    return (
      <>
        <div className="kv-panel-bas">
          <h2 id="kv-panel-baslik">CSV ile toplu yükle</h2>
          {kapatGoster && kapat}
        </div>
        <CsvYukle api={p.api} onYuklendi={() => p.onYenile()} onKapat={onPanelKapat} />
      </>
    )
  }
  if (panel.tur === 'kontrol') {
    return (
      <>
        <div className="kv-panel-bas">
          <h2 id="kv-panel-baslik">Kartı kontrol et</h2>
          {kapatGoster && kapat}
        </div>
        <KartKontrol kayip={panel.kayip} onKontrolEdildi={p.onKontrolEdildi} onKartDegisti={p.onKartDegisti}
          onKapat={onPanelKapat} />
      </>
    )
  }
  return <EklePaneli {...p} kapat={kapatGoster && kapat} />
}

// Kart numarası alanı: solda kart simgesi, sağda sil; altında durum satırı ve masadaki boş kartlar (çip).
function KartAlani({ id, deger, onDeger, satir, gosterHata, sahip, geriAlindi, onGeriAlindi, kartlar, katilimcilar, esikSn, istegeBagli, girdiRef, onEnter }) {
  const bostaki = kartlar ? bostakiKartlar(kartlar, esikSn, katilimcilar) : null
  const cipler = bostaki ? kartOner(bostaki, deger).slice(0, CIP_EN_COK) : []
  const hataGorunur = gosterHata && satir.engel
  const tur = hataGorunur ? 'hata' : satir.tur
  return (
    <div className="kv-alan">
      <div className="kv-etiket-satir">
        <label htmlFor={id}>Kart no</label>
        {istegeBagli && <span className="kv-istege">isteğe bağlı</span>}
      </div>
      <div className="kv-kart-kutu">
        <Simge ad="kart" boyut={18} />
        <input id={id} ref={girdiRef} className="girdi kv-kart-girdi" inputMode="numeric" autoComplete="off"
          enterKeyHint="done" value={deger} placeholder="Örn. 14"
          onChange={(e) => onDeger(e.target.value.replace(/\D/g, '').slice(0, 3))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter?.() } }}
          aria-invalid={hataGorunur ? 'true' : undefined} aria-describedby={`${id}-durum`} data-test="kart-numara" />
        {deger && (
          <button type="button" className="kv-alan-sil" aria-label="Kart numarasını sil"
            onClick={() => { onDeger(''); girdiRef?.current?.focus() }}>
            <Simge ad="kapat" boyut={16} />
          </button>
        )}
      </div>
      <p id={`${id}-durum`} className={`kv-durum kv-durum--${tur}`} aria-live="polite" data-test="kart-durum">
        {tur === 'tamam' ? <Simge ad="onay" boyut={16} /> : tur === 'bilgi' ? <span className="kv-durum-nokta" aria-hidden="true" />
          : <Simge ad="uyari" boyut={16} />}
        <span>{hataGorunur ? satir.engel : satir.metin}</span>
      </p>
      {sahip && (
        <label className="kv-onay-kutu" data-test="zaten-atanmis">
          <input type="checkbox" checked={geriAlindi} onChange={(e) => onGeriAlindi(e.target.checked)} data-test="geri-alindi" />
          Evet, kart {sahip.ad} adından geri alındı (eski atama kapanacak)
        </label>
      )}
      {bostaki && (
        <div className="kv-cipler-blok">
          <p className="kv-cipler-bas" id={`${id}-cipler`}>
            Masadaki boş kartlar <span className="bolmeli-sayi" data-test="bostaki-sayi">{bostaki.length}</span>
          </p>
          {bostaki.length === 0 ? (
            <p className="kv-soluk kv-kucuk">Masada açık, boş kart yok.</p>
          ) : cipler.length === 0 ? (
            <p className="kv-soluk kv-kucuk">Bu numarayla başlayan boş kart yok.</p>
          ) : (
            <div className="kv-cipler" role="group" aria-labelledby={`${id}-cipler`}>
              {cipler.map((k) => (
                <button key={k.kart} type="button" className="kv-cip" aria-pressed={deger === k.kart}
                  onClick={() => { onDeger(k.kart); girdiRef?.current?.focus() }} data-test="kart-oneri">
                  {k.kart}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function EklePaneli({ panel, api, kopuk, katilimcilar, kartlar, esikSn, hedefKart, onHedefBirak, onPanelAc, onAtandi, onEklendi, onYenile, onKisiSec, kapat }) {
  const [form, setForm] = useState(() => ({ ad: panel.ad ?? '', rol: BOS_KISI_FORMU.rol, kurum: '' }))
  const [kart, setKart] = useState(() => panel.kart ?? hedefKart ?? '')
  const [geriAlindi, setGeriAlindi] = useState(false)
  const [denendi, setDenendi] = useState(false)
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState(null)
  const adRef = useRef(null)
  const kartRef = useRef(null)
  const yaz = (alan, deger) => setForm((f) => ({ ...f, [alan]: deger }))

  // Açıkça açıldıysa (dar ekranda "Kişi ekle", "“x” adıyla ekle") imleç ad alanına.
  useEffect(() => { if (panel.acik || panel.ad) adRef.current?.focus() }, [panel.acik, panel.ad])

  const durum = kartDurumu(kart, { kisiId: null, kartlar: kartlar ?? [], katilimcilar: katilimcilar ?? [], geriAlindi, esikSn })
  const satir = kartSatiri(kart, durum, { istegeBagli: true })
  const adEksik = !form.ad.trim()
  const ayni = ayniAdliKisi(katilimcilar, form.ad)

  function temizle() {
    setForm({ ad: '', rol: BOS_KISI_FORMU.rol, kurum: '' })
    setKart('')
    setGeriAlindi(false)
    setDenendi(false)
    setHata(null)
    adRef.current?.focus()
  }

  async function ekle(e) {
    e?.preventDefault()
    if (gonderiliyor || kopuk) return
    setDenendi(true)
    if (adEksik) { adRef.current?.focus(); return }
    if (satir.engel) { kartRef.current?.focus(); return }
    setGonderiliyor(true)
    setHata(null)
    let kisi
    try {
      kisi = await api.kisiEkle(kisiGonderimi({ ...BOS_KISI_FORMU, ad: form.ad.trim(), rol: form.rol, kurum: form.kurum.trim() }))
    } catch {
      setHata(`Kişi eklenemedi. ${SUNUCU_YOK}`)
      setGonderiliyor(false)
      return
    }
    if (!durum.kart) { onEklendi(kisi); return }
    try {
      await api.ata(kisi.kisiId, durum.kart)
      if (hedefKart === durum.kart) onHedefBirak()
      onAtandi({ ad: kisi.ad, kart: durum.kart, eskiKart: null, yeni: true })
    } catch {
      // Kişi eklendi ama kart verilemedi: aynı kişi ikinci kez eklenmesin diye "Kart ver"e geçilir.
      await onYenile()
      onPanelAc({ tur: 'ver', kisi, kart: durum.kart, hata: `${kisi.ad} eklendi ama kart verilemedi. ${SUNUCU_YOK}` })
    }
  }

  return (
    <form className="kv-form" onSubmit={ekle} noValidate data-test="kisi-ekle-formu">
      <div className="kv-panel-bas">
        <div>
          <h2 id="kv-panel-baslik">Kişi ekle</h2>
          <p className="kv-panel-alt">Listede olmayan biri için.</p>
        </div>
        {kapat}
      </div>

      <div className="kv-alan">
        <label htmlFor="kv-ad">Ad soyad</label>
        <input id="kv-ad" ref={adRef} className="girdi" value={form.ad} autoComplete="off" autoCapitalize="words"
          onChange={(e) => yaz('ad', e.target.value)} aria-invalid={denendi && adEksik ? 'true' : undefined}
          aria-describedby={denendi && adEksik ? 'kv-ad-hata' : undefined} data-test="form-ad" />
        {denendi && adEksik && <p id="kv-ad-hata" className="kv-hata">Adı yazın.</p>}
        {ayni && (
          <p className="kv-ipucu" data-test="ayni-ad">
            Listede aynı adla biri var: <strong>{ayni.ad}</strong>{ayni.kurum ? ` · ${ayni.kurum}` : ''}.{' '}
            <button type="button" className="dugme dugme--metin kv-ipucu-dugme" onClick={() => onKisiSec(ayni)}>
              {ayni.atananKart ? 'Onu aç' : 'Ona kart ver'}
            </button>
          </p>
        )}
      </div>

      <fieldset className="kv-fieldset">
        <legend>Meslek</legend>
        <div className="bolmeli bolmeli--kartta kv-rol" role="group" aria-label="Meslek">
          {ROLLER.map((r) => (
            <button key={r.deger} type="button" className="bolmeli-dugme" aria-pressed={form.rol === r.deger}
              onClick={() => yaz('rol', r.deger)} data-test={`form-rol-${r.deger}`}>
              {r.etiket}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="kv-alan">
        <div className="kv-etiket-satir">
          <label htmlFor="kv-is">İş</label>
          <span className="kv-istege">isteğe bağlı</span>
        </div>
        <input id="kv-is" className="girdi" value={form.kurum} autoComplete="off" placeholder="Kurum ya da şirket"
          onChange={(e) => yaz('kurum', e.target.value)} data-test="form-kurum" />
      </div>

      <KartAlani id="kv-ekle-kart" deger={kart} onDeger={(d) => { setKart(d); setGeriAlindi(false) }} satir={satir}
        gosterHata={denendi} sahip={durum.sahip} geriAlindi={geriAlindi} onGeriAlindi={setGeriAlindi}
        kartlar={kartlar} katilimcilar={katilimcilar} esikSn={esikSn} istegeBagli girdiRef={kartRef} onEnter={ekle} />

      {hata && <p className="kv-hata kv-hata--kutu" role="alert">{hata}</p>}

      <div className="kv-dugmeler">
        <button type="submit" className="dugme dugme--birincil dugme--buyuk" disabled={gonderiliyor || kopuk}
          data-test="form-ekle">
          {gonderiliyor ? 'Ekleniyor…' : durum.kart && !satir.engel ? 'Ekle ve kartı ver' : 'Ekle'}
        </button>
        <button type="button" className="dugme dugme--hayalet" onClick={temizle} disabled={gonderiliyor}>Temizle</button>
      </div>
      <p className="kv-panel-dip">
        Hazır liste mi var?{' '}
        <button type="button" className="dugme dugme--metin" onClick={() => onPanelAc({ tur: 'csv' })} data-test="csv-ac-panel">
          CSV ile toplu yükleyin
        </button>
      </p>
    </form>
  )
}

function VerPaneli({ panel, api, kopuk, katilimcilar, kartlar, esikSn, onPanelAc, onPanelKapat, onAtandi, kapat }) {
  // Liste yenilenince kişinin güncel hâli (ör. kartı değişti) kullanılır.
  const kisi = katilimcilar?.find((k) => k.kisiId === panel.kisi.kisiId) ?? panel.kisi
  const [kart, setKart] = useState(() => panel.kart ?? '')
  const [geriAlindi, setGeriAlindi] = useState(false)
  const [denendi, setDenendi] = useState(false)
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState(panel.hata ?? null)
  const kartRef = useRef(null)

  useEffect(() => { kartRef.current?.focus() }, [])

  const durum = kartDurumu(kart, { kisiId: kisi.kisiId, kartlar: kartlar ?? [], katilimcilar: katilimcilar ?? [], geriAlindi, esikSn })
  const satir = kartSatiri(kart, durum, { kisi })
  const eskiKart = kisi.atananKart && durum.kart && durum.kart !== kisi.atananKart ? kisi.atananKart : null
  const degisim = Boolean(kisi.atananKart)

  async function ver(e) {
    e?.preventDefault()
    if (gonderiliyor || kopuk) return
    setDenendi(true)
    if (satir.engel) { kartRef.current?.focus(); return }
    setGonderiliyor(true)
    setHata(null)
    try {
      await api.ata(kisi.kisiId, durum.kart)
      onAtandi({ ad: kisi.ad, kart: durum.kart, eskiKart })
    } catch {
      setHata(`Kart verilemedi. ${SUNUCU_YOK}`)
      setGonderiliyor(false)
    }
  }

  return (
    <form className="kv-form" onSubmit={ver} noValidate data-test="kart-ver-formu">
      <div className="kv-panel-bas">
        <h2 id="kv-panel-baslik">{degisim ? 'Kartı değiştir' : 'Kart ver'}</h2>
        {kapat}
      </div>

      <div className="kv-kisi-ozet" style={{ '--kisi-renk': kisi.renk }}>
        <span className="kv-kisi-renk" aria-hidden="true" />
        <div className="kv-kisi-metin">
          <strong data-test="secili-ad">{kisi.ad}</strong>
          <span className="kv-soluk">{kisiMetasi(kisi)}</span>
          {kisi.atananKart && <span className="kv-kucuk">Şu an <strong>Kart {kisi.atananKart}</strong> bu kişide.</span>}
          {kisi.ayrildi && !kisi.atananKart && <span className="kv-kucuk">Ayrıldı olarak işaretli; kart verilince yeniden etkinlikte.</span>}
        </div>
        <button type="button" className="dugme dugme--metin kv-duzenle" onClick={() => onPanelAc({ tur: 'duzenle', kisi })}
          data-test="kisi-duzenle">
          Bilgileri düzenle
        </button>
      </div>

      <KartAlani id="kv-ver-kart" deger={kart} onDeger={(d) => { setKart(d); setGeriAlindi(false) }} satir={satir}
        gosterHata={denendi} sahip={durum.sahip} geriAlindi={geriAlindi} onGeriAlindi={setGeriAlindi}
        kartlar={kartlar} katilimcilar={katilimcilar} esikSn={esikSn} girdiRef={kartRef} onEnter={ver} />

      {eskiKart && (
        <p className="kv-ipucu" data-test="kart-degisimi">
          <strong>Kart değişimi:</strong> Kart {eskiKart} bırakılır, Kart {durum.kart} verilir. Kişinin bugünkü süreleri
          yeni kartta birleşir.
        </p>
      )}

      {hata && <p className="kv-hata kv-hata--kutu" role="alert">{hata}</p>}

      <div className="kv-dugmeler">
        <button type="submit" className="dugme dugme--birincil dugme--buyuk" disabled={gonderiliyor || kopuk} data-test="onayla">
          {gonderiliyor ? 'Veriliyor…' : degisim ? 'Kartı değiştir' : 'Kartı ver'}
        </button>
        <button type="button" className="dugme dugme--hayalet" onClick={onPanelKapat}>Vazgeç</button>
      </div>
    </form>
  )
}

function DuzenlePaneli({ panel, api, katilimcilar, onPanelAc, onDuzenlendi, onYenile, kapat }) {
  const kisi = katilimcilar?.find((k) => k.kisiId === panel.kisi.kisiId) ?? panel.kisi
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState(null)
  const geri = () => onPanelAc({ tur: 'ver', kisi })

  async function kaydet(veri) {
    if (gonderiliyor) return
    const fark = duzenlemeFarki(kisi, veri)
    if (Object.keys(fark).length === 0) { geri(); return }
    setGonderiliyor(true)
    setHata(null)
    try {
      const guncel = await api.kisiGuncelle(kisi.kisiId, fark)
      await onYenile()
      onDuzenlendi(guncel)
      onPanelAc({ tur: 'ver', kisi: guncel })
    } catch {
      setHata(`Kaydedilemedi. ${SUNUCU_YOK}`)
      setGonderiliyor(false)
    }
  }

  // Eski (sürüm 1) kayıtta profil alanı yoksa boş başlar.
  const baslangic = {
    ...BOS_KISI_FORMU, ad: kisi.ad, rol: kisi.rol, kurum: kisi.kurum ?? '', yildiz: kisi.yildiz ?? 0, not: kisi.not ?? '',
    sektor: kisi.sektor ?? '', asama: kisi.asama ?? '', tanitim: kisi.tanitim ?? '', web: kisi.web ?? '',
    eposta: kisi.eposta ?? '', paylasim: Boolean(kisi.paylasim),
  }
  return (
    <>
      <div className="kv-panel-bas">
        <div>
          <h2 id="kv-panel-baslik">Kişiyi düzenle</h2>
          <p className="kv-panel-alt">{kisi.ad}</p>
        </div>
        {kapat}
      </div>
      <KisiFormu baslangic={baslangic} renk={kisi.renk} kaydetEtiket="Kaydet" gonderiliyor={gonderiliyor}
        hata={hata} onKaydet={kaydet} onIptal={geri} />
    </>
  )
}

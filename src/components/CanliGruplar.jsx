// Canlı gruplar — figür sahnesi (Şevval, 2026-10-06; sadeleşme 16.12.2026): şu an yan yana olanlar karikatür
// figürlerle, grup grup. İki kullanım:
//  · Pano "Takip listesi" (varsayılan): yalnız içinde takip edilen kişi olan gruplar; figüre tıklanır (ayrıntı paneli).
//  · Büyük görünüm (`butunSalon`; tam ekran sayfa, eski sunum modu): salondaki bütün gruplar, büyük figürler,
//    tıklanmaz, istenirse isimsiz; altında kaç kişinin boşta olduğu (adları yazılmaz).
// İkisinde de takip edilen kişi kırmızı, ortada ve biraz büyük; diğerleri gri. Süre renkle söylenmez: 5 dk'yı geçen
// görüşmede grubun altında yazılı uyarı çıkar. Gruplar ekranda yer değiştirmez (api/gruplar.js yerlestir); yerleri
// salondaki yeri DEĞİLDİR.
import { memo, useMemo, useRef } from 'react'
import { bostakiler, canliGruplar, siluetGecikmesi, siluetPozu, yerlestir } from '../api/gruplar.js'
import { sureYazisi } from '../api/format.js'
import {
  sahneRolu, sahneSirasi, salonGruplari, satirAdi, takipGruplari, UZUN_GORUSME_YAZISI, uzunGorusmeMi,
} from '../api/takip.js'
import Siluet from './Siluet.jsx'
import Simge from './Simge.jsx'
import './CanliGruplar.css'

const GRUPTA_EN_COK = 6 // daha kalabalık grupta ilk 5 kişi + "+N"
const BOS = []
const KIMSE = { bosta: BOS, gorunmeyen: BOS }
const kisaSure = (dk) => sureYazisi(dk).replace(/ \d+ sn$/, '')

// Bir kişi: figür ve (isimsiz değilse) altında adı. Rengi sınıftan gelir: takip edilen kırmızı, diğerleri gri.
// Grubun ortasına dönük durur (`i`, `n`: gruptaki sırası). `rol`: renk dışında yazıyla da söylenir.
function Figur({ k, i, n, takipte, rol, vurgulu, isimsiz, onSec }) {
  const ad = satirAdi(k)
  const icerik = (
    <>
      <Siluet poz={siluetPozu(k.id)} rol={k.role} ayna={i > (n - 1) / 2} gecikme={siluetGecikmesi(k.id)} />
      {!isimsiz && <span className="figur-ad">{ad}</span>}
      {rol && <span className="gorunmez"> ({rol})</span>}
    </>
  )
  const sinif = `figur ${takipte ? 'figur--takipte' : 'figur--yaninda'} ${vurgulu ? 'figur--vurgulu' : ''}`
  if (!onSec) return <li className={sinif}>{icerik}</li>
  return (
    <li className="figur-kap">
      <button type="button" className={sinif} title={[ad, rol].filter(Boolean).join(' · ')}
        data-test="grup-uye" data-id={k.id} onClick={() => onSec(k.id)}>
        {icerik}
      </button>
    </li>
  )
}

const Grup = memo(function Grup({ g, vurguSet, isimsiz, onKisiSec }) {
  const n = g.uyeler.length
  // Takip edilenler ortada; kalabalık grupta önce diğerleri kırpılır (api/takip.js sahneSirasi).
  const gorunen = sahneSirasi(g.uyeler, g.takipte, n > GRUPTA_EN_COK ? GRUPTA_EN_COK - 1 : n)
  const takipVar = g.takipte.size > 0
  const etiket = `${n} kişi · ${kisaSure(g.dakika)}`
  const uzun = uzunGorusmeMi(g.dakika)
  return (
    <div className={`grup grup--n${Math.min(n, 5)}`} role="listitem" data-test="grup"
      aria-label={uzun ? `${etiket}, ${UZUN_GORUSME_YAZISI}` : etiket}>
      <div className="grup-sahne">
        <ul className="grup-sira">
          {gorunen.map((u, i) => (
            <Figur key={u.id} k={u} i={i} n={gorunen.length} takipte={g.takipte.has(u.id)}
              rol={sahneRolu(g.takipte.has(u.id), takipVar)} vurgulu={vurguSet.has(u.id)} isimsiz={isimsiz} onSec={onKisiSec} />
          ))}
          {n > gorunen.length && <li className="grup-fazla sayi">+{n - gorunen.length}</li>}
        </ul>
      </div>
      <div className="grup-etiket sayi">{etiket}</div>
      {uzun && (
        <div className="grup-uyari" data-test="uzun-gorusme"><Simge ad="uyari" boyut={14} />{UZUN_GORUSME_YAZISI}</div>
      )}
    </div>
  )
})

// Kırmızı / gri ne demek (renk tek başına bilgi değildir).
function Anahtar({ butunSalon }) {
  return (
    <p className="sahne-anahtari" data-test="takip-anahtari">
      <span className="sahne-anahtari-oge">
        <span className="sahne-anahtari-renk sahne-anahtari-renk--takip" aria-hidden="true" />Takip ettiğiniz
      </span>
      <span className="sahne-anahtari-oge">
        <span className="sahne-anahtari-renk sahne-anahtari-renk--diger" aria-hidden="true" />{butunSalon ? 'Diğerleri' : 'Yanındakiler'}
      </span>
    </p>
  )
}

export default function CanliGruplar({
  people, live = BOS, takip = BOS, butunSalon = false, isimsiz = false, vurgulanan = BOS, onKisiSec,
}) {
  const tumGruplar = useMemo(() => canliGruplar(people, live), [people, live])
  const gruplar = useMemo(
    () => (butunSalon ? salonGruplari(tumGruplar, takip) : takipGruplari(tumGruplar, takip)),
    [tumGruplar, takip, butunSalon],
  )
  const imza = gruplar.map((g) => g.anahtar).join('|')
  // Önceki çizimin yerleri: grup büyüyüp küçülse de aynı yerde kalır, yeni grup boş yere çıkar.
  const yerRef = useRef({ yerler: [], atama: new Map() })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- gruplar yerine üyelik imzası izlenir
  const { yerler, atama } = useMemo(() => (yerRef.current = yerlestir(yerRef.current.yerler, gruplar)), [imza])
  const yerdeki = new Map(gruplar.map((g) => [atama.get(g.anahtar), g]))
  const { bosta, gorunmeyen } = useMemo(
    () => (butunSalon ? bostakiler(people, tumGruplar) : KIMSE), [people, tumGruplar, butunSalon],
  )
  const vurguSet = useMemo(() => new Set(vurgulanan), [vurgulanan])
  const takipliVar = gruplar.some((g) => g.takipte.size > 0)

  return (
    <div className={`gruplar ${butunSalon ? 'gruplar--salon' : ''}`}>
      <div className="salon">
        {gruplar.length === 0
          ? <p className="gruplar-yok">{butunSalon ? 'Şu an birlikte olan kimse yok.' : 'Takip ettikleriniz şu an kimseyle birlikte değil.'}</p>
          : (
            <div className="gruplar-alan" role="list" aria-label="Şu an birlikte olanlar">
              {yerler.map((_, yi) => {
                const g = yerdeki.get(yi)
                return g
                  ? <Grup key={g.anahtar} g={g} vurguSet={vurguSet} isimsiz={isimsiz} onKisiSec={butunSalon ? undefined : onKisiSec} />
                  : <div key={`bos-${yi}`} className="grup grup--bos" aria-hidden="true" />
              })}
            </div>
          )}

        {/* Bütün salonda boştakilerin yalnız sayısı yazılır (salondaki ekranda kimin boşta olduğu söylenmez). */}
        {butunSalon && (
          <p className="bosta-ozet" data-test="bosta">
            Boşta · <span className="sayi">{bosta.length}</span> kişi
            {gorunmeyen.length > 0 && <span className="bosta-gorunmeyen"> · görünmüyor <span className="sayi">{gorunmeyen.length}</span></span>}
          </p>
        )}
      </div>

      {takipliVar && <Anahtar butunSalon={butunSalon} />}

      {gruplar.length > 0 && (
        <p className="ag-not">Grupların yeri salondaki yeri göstermez; yalnız şu an kimlerin birlikte olduğunu gösterir.</p>
      )}
    </div>
  )
}

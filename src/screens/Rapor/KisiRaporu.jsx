// Kişiye özel rapor: her katılımcıya verilebilecek tek sayfa. Yalnız o kişinin kendi görüşmeleri; başka
// katılımcıların kiminle görüştüğü yer almaz. Yazdırılır / PDF alınır (her kişi ayrı sayfa). Rolden bağımsız
// (Şevval kararı, 14.12.2026): görüştüğü herkes tek listede. Dil dürüst: kartlar konuşmayı değil yakınlığı
// ölçer → "birlikte geçen süre".
import { raporAdi, kisaAd } from '../../api/rapor.js'
import { sureYazisi } from '../../api/format.js'

const dk = (sn) => sureYazisi(sn / 60).replace(/ \d+ sn$/, '')
const ASAMA = { fikir: 'Fikir', mvp: 'MVP', gelir: 'Gelir', buyume: 'Büyüme' }

// Karşı tarafın profili: girişimde sektör · aşama · tanıtım; yatırımcıda ilgi alanları. İletişim (web, e-posta)
// yalnız o kişi paylaşım izni verdiyse (rapor 2. adım, KVKK).
function Profil({ kisi }) {
  const bilgi = kisi.rol === 'founder'
    ? [kisi.sektor, ASAMA[kisi.asama], kisi.tanitim].filter(Boolean).join(' · ')
    : kisi.sektor ? `İlgi alanı: ${kisi.sektor}` : ''
  const iletisim = kisi.paylasim ? [kisi.web, kisi.eposta].filter(Boolean).join(' · ') : ''
  if (!bilgi && !iletisim) return null
  return (
    <span className="kr-profil" data-test="kr-profil">
      {bilgi && <span>{bilgi}</span>}
      {iletisim && <span className="kr-iletisim" data-test="kr-iletisim">{iletisim}</span>}
    </span>
  )
}

function Ad({ kisi }) {
  return (
    <span className="rp-ad">
      <span className="rp-renk" style={kisi.renk ? { background: kisi.renk } : undefined} aria-hidden="true" />
      {raporAdi(kisi)}
    </span>
  )
}

export default function KisiRaporu({ r, etkinlik }) {
  const { kisi, tanistiklari, kacirilan, ozet } = r
  const enUzun = tanistiklari[0]
  return (
    <article className="kr" data-test="kisi-raporu" data-kisi={kisi.kisiId}>
      <header className="kr-bas">
        <p className="rp-ust">{[etkinlik.name, etkinlik.date].filter(Boolean).join(' · ')}</p>
        <h1>{raporAdi(kisi)}</h1>
        {kisi.kurum && kisi.rol !== 'founder' && <p className="rp-alt">{kisi.kurum}</p>}
        <p className="kr-giris">
          Bu sayfa yalnız size aittir. Etkinlik boyunca kartınızın kimlerle ne kadar yan yana kaldığını gösterir;
          görüşmelerinizi hatırlamanız ve dönüş yapmanız için.
        </p>
      </header>

      <div className="rp-izgara-kart kr-ozet-kap">
        <dl className="rp-ozet kr-ozet">
          <div className="rp-ozet-hucre"><dt>Tanıştığınız kişi</dt><dd className="rp-ozet-deger sayi">{ozet.kisiSayisi}</dd></div>
          <div className="rp-ozet-hucre"><dt>Birlikte geçen süre</dt><dd className="rp-ozet-deger sayi">{dk(ozet.toplamSn)}</dd></div>
          <div className="rp-ozet-hucre"><dt>En uzun</dt><dd className="rp-ozet-deger kr-en-uzun">{enUzun ? <>{kisaAd(enUzun.kisi)} <span className="sayi">· {dk(enUzun.toplamSn)}</span></> : '—'}</dd></div>
          {ozet.anlasma > 0 && (
            <div className="rp-ozet-hucre"><dt>Öne çıkan</dt><dd className="rp-ozet-deger sayi">{ozet.anlasma}</dd><dd className="rp-not">uzun ve verimli görüşme</dd></div>
          )}
        </dl>
      </div>

      <section className="rp-bolum">
        <h2>Tanıştıklarınız</h2>
        {tanistiklari.length === 0
          ? <p className="rp-soluk">Etkinlikte kimseyle 1 dakikadan uzun yan yana kalmadınız.</p>
          : (
            <div className="rp-kaydir">
            <table className="rp-tablo kr-tablo" data-test="kisi-raporu-tanistiklari">
              <thead><tr><th>Kişi</th><th className="sag">Süre</th><th className="sag">Kaç kez</th><th className="sag">İlk</th><th className="kr-takip">Dönüş yapacağım</th></tr></thead>
              <tbody>
                {tanistiklari.map((x) => (
                  <tr key={x.kisi.kisiId} className={x.anlasma ? 'kr-one-cikan' : ''}>
                    <td>
                      <Ad kisi={x.kisi} />{x.anlasma && <span className="kr-yildiz" title="Uzun ve verimli görüşme"> ★ öne çıkan</span>}
                      <Profil kisi={x.kisi} />
                    </td>
                    <td className="sag sayi">{dk(x.toplamSn)}</td>
                    <td className="sag sayi">{x.adet}</td>
                    <td className="sag sayi">{x.ilkSaat ?? '—'}</td>
                    <td className="kr-takip"><span className="kr-kutu" aria-hidden="true" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
      </section>

      {kacirilan.length > 0 && (
        <section className="rp-bolum" data-test="kisi-raporu-kacirilan">
          <h2>İlgi alanınızdan kaçırdıklarınız <span className="rp-sayi">{kacirilan.length}</span></h2>
          <p className="rp-aciklama">
            Etkinlikteydiler, alanınız ortaktı ama yan yana gelmediniz. Organizatör aracılığıyla ulaşabilirsiniz.
          </p>
          <ul className="kr-kacirilan">
            {kacirilan.map((x) => (
              <li key={x.kisiId}>
                <Ad kisi={x} />
                <Profil kisi={x} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rp-bolum kr-notlar">
        <h2>Notlarım</h2>
        <div className="kr-not-alani" aria-hidden="true" />
      </section>

      <p className="rp-dipnot">
        Süreler kartların birbirini duymasına göre ölçülen yaklaşık yan yana kalma süresidir; konuşmalar kaydedilmez.
        Bir eşleşme ancak 1 dakika yakın kalınca sayılır. Bu sayfada başka katılımcıların görüşmeleri yer almaz.
      </p>
    </article>
  )
}

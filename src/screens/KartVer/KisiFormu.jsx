// Kişi bilgisi formu — kişi düzenleme (2.11; Kart ver panelinde "Bilgileri düzenle"):
// Ad, Meslek (serbest yazı; rol ondan çıkar, api/masaYardim.js), İş (kurum), yatırımcıysa Yıldız, Not. Renk burada
// değiştirilemez (brief §6); yalnız gösterilir.
// Rapor bilgileri (isteğe bağlı; kişiye özel rapor 2. adım): girişimcide sektör, aşama, tanıtım, web; yatırımcıda
// ilgi alanları; herkes için e-posta ve paylaşım izni (izin yoksa iletişim kimsenin raporunda görünmez).
// Stil: KartMasasi.css (kv-*) ve ortak .girdi / .bolmeli / .dugme.
import { useId, useState } from 'react'
import { formGecerli, kisiGonderimi, meslekYaz, MESLEK_EN_COK } from '../../api/masaYardim.js'

const ASAMALAR = [
  { deger: 'fikir', etiket: 'Fikir' },
  { deger: 'mvp', etiket: 'MVP' },
  { deger: 'gelir', etiket: 'Gelir' },
  { deger: 'buyume', etiket: 'Büyüme' },
]

/**
 * Meslek kutusu (Kişi ekle ve Kişiyi düzenle ortak): serbest yazılır; öneriler tarayıcının kendi listesinde çıkar.
 * `ipucu` verilirse kutunun altında açıklama olarak durur.
 */
export function MeslekAlani({ id, deger, onDeger, oneriler, ipucu }) {
  return (
    <div className="kv-alan">
      <div className="kv-etiket-satir">
        <label htmlFor={id}>Meslek</label>
        <span className="kv-istege">isteğe bağlı</span>
      </div>
      <input id={id} className="girdi" value={deger} list={`${id}-oneri`} maxLength={MESLEK_EN_COK} autoComplete="off"
        autoCapitalize="words" placeholder="Örn. Avukat, Mühendis" aria-describedby={ipucu ? `${id}-ipucu` : undefined}
        onChange={(e) => onDeger(e.target.value)} data-test="form-meslek" />
      <datalist id={`${id}-oneri`} data-test="meslek-oneri">
        {oneriler.map((m) => <option key={m} value={m} />)}
      </datalist>
      {ipucu && <p id={`${id}-ipucu`} className="kv-aciklama">{ipucu}</p>}
    </div>
  )
}

const MESLEK_IPUCU = '“Yatırımcı” yazılırsa yıldız, “Girişimci” yazılırsa sektör ve aşama alanları açılır.'

export default function KisiFormu({ baslangic, renk, meslekler, kaydetEtiket, gonderiliyor, hata, onKaydet, onIptal }) {
  const [form, setForm] = useState(baslangic)
  const yaz = (alan, deger) => setForm((f) => ({ ...f, [alan]: deger }))
  const id = useId()
  const gecerli = formGecerli(form)

  function kaydet(e) {
    e.preventDefault()
    if (gecerli && !gonderiliyor) onKaydet(kisiGonderimi(form))
  }

  return (
    <form className="kv-form kisiform" onSubmit={kaydet} noValidate data-test="kisisec-form">
      {renk && (
        <p className="kisiform-renk">
          <span className="kisiform-renk-nokta" style={{ background: renk }} aria-hidden="true" />
          Kişinin rengi değişmez.
        </p>
      )}

      <div className="kv-alan">
        <label htmlFor={`${id}-ad`}>Ad soyad</label>
        <input id={`${id}-ad`} className="girdi" value={form.ad} autoFocus autoComplete="off"
          aria-invalid={!form.ad.trim() ? 'true' : undefined}
          onChange={(e) => yaz('ad', e.target.value)} data-test="form-ad" />
        {!form.ad.trim() && <p className="kv-hata">Adı yazın.</p>}
      </div>

      <MeslekAlani id={`${id}-meslek`} deger={form.meslek ?? ''} oneriler={meslekler ?? []} ipucu={MESLEK_IPUCU}
        onDeger={(deger) => setForm((f) => meslekYaz(f, deger))} />

      <div className="kv-alan">
        <div className="kv-etiket-satir">
          <label htmlFor={`${id}-kurum`}>İş</label>
          <span className="kv-istege">isteğe bağlı</span>
        </div>
        <input id={`${id}-kurum`} className="girdi" value={form.kurum} autoComplete="off" placeholder="Kurum ya da şirket"
          onChange={(e) => yaz('kurum', e.target.value)} data-test="form-kurum" />
      </div>

      {form.rol === 'investor' && (
        <fieldset className="kv-fieldset">
          <legend>Yıldız</legend>
          <div className="kisiform-yildizlar" role="group" aria-label={`Yıldız: ${form.yildiz || 0} / 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button"
                className={`kisiform-yildiz ${form.yildiz >= n ? 'kisiform-yildiz--dolu' : ''}`}
                aria-label={`${n} yıldız`} aria-pressed={form.yildiz === n}
                onClick={() => yaz('yildiz', form.yildiz === n ? 0 : n)}>★</button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="kisiform-rapor">
        <legend>Rapor bilgileri <span className="kv-istege">isteğe bağlı</span></legend>
        {form.rol === 'founder' && (
          <>
            <div className="kv-alan">
              <label htmlFor={`${id}-sektor`}>Sektör</label>
              <input id={`${id}-sektor`} className="girdi" value={form.sektor ?? ''} placeholder="ör. Sağlık"
                onChange={(e) => yaz('sektor', e.target.value)} data-test="form-sektor" />
            </div>
            <div className="kv-alan">
              <span className="kv-etiket" id={`${id}-asama`}>Aşama</span>
              <div className="bolmeli bolmeli--kartta kv-rol" role="group" aria-labelledby={`${id}-asama`}>
                {ASAMALAR.map((a) => (
                  <button key={a.deger} type="button" className="bolmeli-dugme" aria-pressed={form.asama === a.deger}
                    data-test={`form-asama-${a.deger}`} onClick={() => yaz('asama', form.asama === a.deger ? '' : a.deger)}>
                    {a.etiket}
                  </button>
                ))}
              </div>
            </div>
            <div className="kv-alan">
              <label htmlFor={`${id}-tanitim`}>Tanıtım (tek cümle)</label>
              <input id={`${id}-tanitim`} className="girdi" value={form.tanitim ?? ''} maxLength={200}
                onChange={(e) => yaz('tanitim', e.target.value)} data-test="form-tanitim" />
            </div>
            <div className="kv-alan">
              <label htmlFor={`${id}-web`}>Web sitesi</label>
              <input id={`${id}-web`} className="girdi" value={form.web ?? ''} placeholder="ornek.com" inputMode="url"
                onChange={(e) => yaz('web', e.target.value)} data-test="form-web" />
            </div>
          </>
        )}
        {form.rol === 'investor' && (
          <div className="kv-alan">
            <label htmlFor={`${id}-ilgi`}>İlgi alanları</label>
            <input id={`${id}-ilgi`} className="girdi" value={form.sektor ?? ''} placeholder="virgülle: Sağlık, Enerji"
              onChange={(e) => yaz('sektor', e.target.value)} data-test="form-ilgi" />
          </div>
        )}
        <div className="kv-alan">
          <label htmlFor={`${id}-eposta`}>E-posta</label>
          <input id={`${id}-eposta`} className="girdi" type="email" value={form.eposta ?? ''} autoComplete="off"
            onChange={(e) => yaz('eposta', e.target.value)} data-test="form-eposta" />
        </div>
        <label className="kisiform-izin">
          <input type="checkbox" checked={Boolean(form.paylasim)} onChange={(e) => yaz('paylasim', e.target.checked)}
            data-test="form-paylasim" />
          İletişim bilgisi diğer katılımcıların raporunda görünebilir (kişinin izni alındı)
        </label>
      </fieldset>

      <div className="kv-alan">
        <div className="kv-etiket-satir">
          <label htmlFor={`${id}-not`}>Not</label>
          <span className="kv-istege">isteğe bağlı</span>
        </div>
        <input id={`${id}-not`} className="girdi" value={form.not} onChange={(e) => yaz('not', e.target.value)} />
      </div>

      {hata && <p className="kv-hata kv-hata--kutu" role="alert">{hata}</p>}

      <div className="kv-dugmeler">
        <button type="submit" className="dugme dugme--birincil dugme--buyuk" data-test="form-ekle"
          disabled={!gecerli || gonderiliyor}>
          {gonderiliyor ? 'Kaydediliyor…' : kaydetEtiket}
        </button>
        <button type="button" className="dugme dugme--hayalet" onClick={onIptal}>İptal</button>
      </div>
    </form>
  )
}

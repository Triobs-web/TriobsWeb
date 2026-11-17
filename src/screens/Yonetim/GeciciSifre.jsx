// Geçici şifre kutusu (spec §10-8): sunucunun bir kez döndürdüğü şifre burada bir kez gösterilir, "Kopyala"
// ile panoya alınır. Şifre yalnız çağıran bileşenin state'indedir: sayfadan çıkınca (bileşen sökülünce) ya da
// "Kapat" ile kaybolur; hiçbir depoya (localStorage, URL) ya da konsola yazılmaz.
import { useRef, useState } from 'react'

export default function GeciciSifre({ sifre, kime, onKapat }) {
  const girdi = useRef(null)
  const [kopyalandi, setKopyalandi] = useState(null) // null | true | false (pano yok: elle seçilir)

  async function kopyala() {
    try {
      await navigator.clipboard.writeText(sifre)
      setKopyalandi(true)
    } catch {
      girdi.current?.select()
      setKopyalandi(false)
    }
  }

  return (
    <div className="kontrol-uyari yonetim-sifre" role="status" data-test="gecici-sifre">
      <p><strong>{kime}</strong> için geçici şifre. Yalnız şimdi görünür; kişiye iletin. İlk girişte kendi şifresini belirler.</p>
      <div className="yonetim-sifre-satir">
        <input ref={girdi} className="kisisec-girdi yonetim-sifre-deger" readOnly value={sifre} aria-label="Geçici şifre"
          autoComplete="off" spellCheck={false} onFocus={(e) => e.target.select()} data-test="gecici-sifre-deger" />
        <button type="button" className="kisisec-ekle" onClick={kopyala} data-test="gecici-sifre-kopyala">Kopyala</button>
      </div>
      {kopyalandi === true && <p className="kontrol-not">Panoya kopyalandı.</p>}
      {kopyalandi === false && <p className="kontrol-not">Kopyalanamadı; şifre seçildi, elle kopyalayın.</p>}
      <div className="kisisec-form-dugmeler">
        <button type="button" className="kartver-geri" onClick={onKapat} data-test="gecici-sifre-kapat">Kapat</button>
      </div>
    </div>
  )
}

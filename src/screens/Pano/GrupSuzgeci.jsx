// Canlı grup dairelerinin süzgeç çubuğu (Pano "Şimdi"). Seçim üst bileşende tutulur; süzme api/grupSuzgeci.js'te.
import { YILDIZ_SECENEKLERI } from '../../api/filtre.js'
import { BOS_SUZGEC, ROL_SECENEKLERI, SURE_SECENEKLERI, suzgecAktif } from '../../api/grupSuzgeci.js'

export default function GrupSuzgeci({ suzgec, onDegis, kurumListesi = [] }) {
  const s = { ...BOS_SUZGEC, ...suzgec }
  const ayarla = (alan, deger) => onDegis({ ...s, [alan]: deger })
  return (
    <div className="grup-suzgec" data-test="grup-suzgec" role="group" aria-label="Grupları süz">
      <input type="search" className="grup-suzgec-ara" placeholder="İsim ya da şirket" value={s.arama}
        onChange={(e) => ayarla('arama', e.target.value)} aria-label="Gruplarda kişi ara" />
      <label className="filtre-sirala">Rol
        <select value={s.rol} onChange={(e) => ayarla('rol', e.target.value)} data-test="grup-rol">
          {ROL_SECENEKLERI.map((o) => <option key={o.deger} value={o.deger}>{o.etiket}</option>)}
        </select>
      </label>
      <label className="filtre-sirala">Yıldız
        <select value={s.enAzYildiz} onChange={(e) => ayarla('enAzYildiz', Number(e.target.value))} data-test="grup-yildiz">
          {YILDIZ_SECENEKLERI.map((o) => <option key={o.deger} value={o.deger}>{o.etiket}</option>)}
        </select>
      </label>
      <label className="filtre-sirala">Şirket
        <select value={s.kurum} onChange={(e) => ayarla('kurum', e.target.value)} data-test="grup-kurum">
          <option value="">Hepsi</option>
          {s.kurum && !kurumListesi.includes(s.kurum) && <option value={s.kurum}>{s.kurum}</option>}
          {kurumListesi.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
      </label>
      <label className="filtre-sirala">Süre
        <select value={s.enAzDakika} onChange={(e) => ayarla('enAzDakika', Number(e.target.value))} data-test="grup-sure">
          {SURE_SECENEKLERI.map((o) => <option key={o.deger} value={o.deger}>{o.etiket}</option>)}
        </select>
      </label>
      <label className="grup-suzgec-karma">
        <input type="checkbox" checked={s.yalnizKarma} onChange={(e) => ayarla('yalnizKarma', e.target.checked)} data-test="grup-karma" />
        Yalnız yatırımcı–girişimci grupları
      </label>
      {suzgecAktif(s) && (
        <button type="button" className="kartver-geri grup-suzgec-temizle" onClick={() => onDegis(BOS_SUZGEC)} data-test="grup-temizle">
          Temizle
        </button>
      )}
    </div>
  )
}

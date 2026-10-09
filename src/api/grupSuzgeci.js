// Canlı grup dairelerinin süzgeci (Pano "Şimdi" görünümü; Muhittin 2026-10-09). Saf: ekran yalnız seçimi tutar.
// Kişi ölçütleri (rol, en az yıldız, şirket, isim): grupta en az bir kişi uyarsa daire kalır; dairede uymayanlar
// soluk çizilir. Grup ölçütleri (en az süre, yalnız yatırımcı–girişimci) daireye bakar. Boştakiler kişi ölçütleriyle süzülür.

export const BOS_SUZGEC = { rol: 'hepsi', enAzYildiz: 0, kurum: '', enAzDakika: 0, yalnizKarma: false, arama: '' }

export const ROL_SECENEKLERI = [
  { deger: 'hepsi', etiket: 'Hepsi' },
  { deger: 'investor', etiket: 'Yatırımcı' },
  { deger: 'founder', etiket: 'Girişimci' },
  { deger: 'guest', etiket: 'Misafir' },
]

export const SURE_SECENEKLERI = [
  { deger: 0, etiket: 'Hepsi' },
  { deger: 5, etiket: '5 dk ve üstü' },
  { deger: 10, etiket: '10 dk ve üstü' },
  { deger: 20, etiket: '20 dk ve üstü' },
]

const tr = (s) => (s ?? '').toLocaleLowerCase('tr')
const s_ = (s) => ({ ...BOS_SUZGEC, ...(s || {}) })

/** Süzgeçte en az bir seçim var mı (Temizle düğmesi ve "süzülüyor" yazısı için). */
export function suzgecAktif(s) {
  const x = s_(s)
  return x.rol !== 'hepsi' || x.enAzYildiz > 0 || Boolean(x.kurum) || x.enAzDakika > 0 || x.yalnizKarma || Boolean(x.arama.trim())
}

function kisiOlcutuVar(x) {
  return x.rol !== 'hepsi' || x.enAzYildiz > 0 || Boolean(x.kurum) || Boolean(x.arama.trim())
}

/** Kişi ölçütleri: rol, en az yıldız, şirket (tam ad), isim/şirket araması. */
export function kisiUyar(k, s) {
  const x = s_(s)
  if (x.rol !== 'hepsi' && k.role !== x.rol) return false
  if (x.enAzYildiz > 0 && (k.tier ?? 0) < x.enAzYildiz) return false
  if (x.kurum && (k.org ?? '').trim() !== x.kurum) return false
  const q = tr(x.arama).trim()
  if (q && !tr(`${k.name} ${k.org}`).includes(q)) return false
  return true
}

/** Gruplar → süzülmüş gruplar; her birine `eslesen` (uyan kişi kimlikleri) eklenir. */
export function gruplariSuz(gruplar, s) {
  const x = s_(s)
  const kisiyeBak = kisiOlcutuVar(x)
  return gruplar
    .filter((g) => (g.dakika ?? 0) >= x.enAzDakika && (!x.yalnizKarma || g.karma))
    .map((g) => ({ ...g, eslesen: new Set(g.uyeler.filter((u) => !kisiyeBak || kisiUyar(u, x)).map((u) => u.id)) }))
    .filter((g) => g.eslesen.size > 0)
}

/** Boştaki ya da görünmeyen kişiler: yalnız kişi ölçütleri. */
export const kisileriSuz = (liste, s) => liste.filter((k) => kisiUyar(k, s))

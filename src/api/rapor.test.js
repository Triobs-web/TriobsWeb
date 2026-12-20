// Rapor: kişi/çift toplamları, kim kimle (rolden bağımsız), en uzunlar, ayrılanlar, saat.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { raporHesapla, kisiOturumlari, oturumSuresiSn, oturumBitisSn, etkinlikSaati, raporAdi, kisaAd, kisiDurumYazisi, cizelgeAraligi, cizelgeYuzde, kisiMatrisi, kisiRaporu, ortakAlanVar,
  raporKisileri, gunIciYogunluk, gucluEslesmeler, aralikYogunlugu, gunBasiSn, yogunlukSaatleri, yogunlukDilimSn, YOGUNLUK_EN_COK_DILIM, yogunlukYazici } from './rapor.js'

const K = [
  { kisiId: 'k1', ad: 'Ayşe Demir', rol: 'investor', kurum: 'Atlas', atananKart: '10', ayrildi: false },
  { kisiId: 'k2', ad: 'Cem Erdem', rol: 'founder', kurum: 'Nova Robotik', atananKart: null, ayrildi: true }, // ayrıldı
  { kisiId: 'k3', ad: 'Deniz Koç', rol: 'founder', kurum: 'Peak', atananKart: '12', ayrildi: false },
  { kisiId: 'k4', ad: 'Ece Şen', rol: 'guest', kurum: '', atananKart: '13', ayrildi: false },
  { kisiId: 'k5', ad: 'Onur Tan', rol: 'founder', kurum: 'Gök', atananKart: null, ayrildi: false },   // kart almadı
]
const O = [
  { a: 'k1', b: 'k2', start: 100, end: 400 },     // 300 sn, karma
  { a: 'k2', b: 'k1', start: 900, end: 1000 },    // 100 sn, aynı çift (ters yön)
  { a: 'k1', b: 'k3', start: 1000, end: null },   // sürüyor: simdi 1600 → 600 sn, karma
  { a: 'k3', b: 'k4', start: 200, end: 260 },     // 60 sn, karma değil
  { a: 'kart:14', b: 'k4', start: 300, end: 330 },// kayıtsız kart
]
const SIMDI = 1600

test('oturumSuresiSn: sürmekte olan şimdiye kadar', () => {
  assert.equal(oturumSuresiSn(O[0], SIMDI), 300)
  assert.equal(oturumSuresiSn(O[2], SIMDI), 600)
})

// API modunda sunucu açık görüşmeye liveEnd verir (Pano'nun süre formülü: filigrana kadar). Rapor onu kullanır,
// duvar saatini (simdi = /state.elapsed) değil; böylece Rapor'un dakikaları Pano'yla aynı (e2e D2).
const O_API = O.map((o) => (o.end === null ? { ...o, liveEnd: 1557.2 } : o)) // filigran 42.8 sn geride

test('oturumBitisSn / oturumSuresiSn: açıkta sunucunun liveEnd\'i, yoksa (eski yol) şimdi', () => {
  assert.equal(oturumBitisSn(O_API[0], SIMDI), 400)
  assert.equal(oturumBitisSn(O_API[2], SIMDI), 1557.2)
  assert.equal(oturumBitisSn(O[2], SIMDI), SIMDI)
  assert.equal(oturumSuresiSn(O_API[2], SIMDI), 557.2)
})

test('raporHesapla / kisiOturumlari API modunda liveEnd ile sayar (Pano edges.min ile aynı)', () => {
  const r = raporHesapla(K, O_API, SIMDI)
  const eski = raporHesapla(K, O, SIMDI)
  assert.equal(r.ozet.suren, 1, 'liveEnd olsa da görüşme sürüyor sayılır')
  assert.equal(r.ozet.toplamSn, eski.ozet.toplamSn - 42.8)
  const k1 = kisiOturumlari('k1', O_API, K, SIMDI).find((o) => o.suruyor)
  assert.equal(k1.sureSn, 557.2)
  assert.equal(k1.suruyor, true)
  // Pano'daki edges.min (k1–k3, dakika) = (liveEnd − start) / 60
  const panoMin = (1557.2 - 1000) / 60
  const cift = r.ciftler.find((c) => c.a.kisiId === 'k1' && c.b.kisiId === 'k3')
  assert.ok(Math.abs(cift.toplamSn / 60 - panoMin) < 1e-9)
})

test('raporHesapla: özet rolden bağımsız; ayrılan kişi raporda; hiç görüşmeyen de listede', () => {
  const r = raporHesapla(K, O, SIMDI)
  // toplamSn: bütün görüşmelerin toplamı (300+100+600+60+30); gelen: kart almış ya da ayrılmış (k5 gelmedi);
  // görüşen: en az bir görüşmesi olan.
  assert.deepEqual(r.ozet, { gorusme: 5, suren: 1, toplamSn: 1090, gelen: 4, gorusen: 4, kisi: 5, ayrilan: 1, ortalamaSn: 218 })
  const cem = r.kisiSatirlari.find((x) => x.kisi.kisiId === 'k2')
  assert.equal(cem.toplamSn, 400, 'ayrılan kişinin süresi silinmez')
  assert.equal(cem.gorusmeSayisi, 2); assert.equal(cem.kisiSayisi, 1)
  const ayse = r.kisiSatirlari[0]
  assert.equal(ayse.kisi.kisiId, 'k1', 'en uzun toplam üstte'); assert.equal(ayse.toplamSn, 1000)
  assert.equal(r.kisiSatirlari.find((x) => x.kisi.kisiId === 'k5').toplamSn, 0)
  assert.equal(r.kisiSatirlari.length, K.length, 'katılımcı tablosu yalnız kayıtlılar (özetle aynı sayı)')
  assert.ok(r.ciftler.some((c) => c.a.ad === 'Kart 14 (kayıtsız)' || c.b.ad === 'Kart 14 (kayıtsız)'), 'kayıtsız kartın görüşmesi çiftlerde kalır')
})

test('raporHesapla: çift toplamları yönden bağımsız; herkesin görüştükleri (rol ayrımı yok); en uzunlar', () => {
  const r = raporHesapla(K, O, SIMDI)
  const ac = r.ciftler.find((c) => [c.a.kisiId, c.b.kisiId].sort().join() === 'k1,k2')
  assert.equal(ac.toplamSn, 400); assert.equal(ac.adet, 2)
  assert.equal(r.ciftler[0].toplamSn, 600)
  const esler = (id) => r.kisiSatirlari.find((x) => x.kisi.kisiId === id).esler.map((e) => [e.kisi.kisiId, e.toplamSn])
  assert.deepEqual(esler('k1'), [['k3', 600], ['k2', 400]])
  assert.deepEqual(esler('k3'), [['k1', 600], ['k4', 60]], 'misafirle görüşme de sayılır')
  assert.deepEqual(esler('k4'), [['k3', 60], ['kart:14', 30]], 'kayıtsız kart da görüştükleri arasında')
  assert.deepEqual(esler('k5'), [])
  assert.deepEqual(r.enUzun.map((x) => x.sureSn), [600, 300, 100, 60, 30])
  assert.equal(r.enUzun[0].suruyor, true)
})

test('kisiOturumlari: başlangıca göre, karşı kişi ve süre', () => {
  const l = kisiOturumlari('k1', O, K, SIMDI)
  assert.deepEqual(l.map((x) => [x.karsi.kisiId, x.sureSn, x.suruyor]), [['k2', 300, false], ['k2', 100, false], ['k3', 600, true]])
  assert.equal(kisiOturumlari('k4', O, K, SIMDI)[1].karsi.ad, 'Kart 14 (kayıtsız)')
})

test('etkinlikSaati: şimdiki saat − elapsed + sn; gece yarısını sarar', () => {
  assert.equal(etkinlikSaati(0, '14:05:30', 3600), '13:05')
  assert.equal(etkinlikSaati(1800, '14:05:30', 3600), '13:35')
  assert.equal(etkinlikSaati(0, '00:30:00', 3600), '23:30')
})

test('raporAdi / kisiDurumYazisi', () => {
  assert.equal(raporAdi(K[1]), 'Cem Erdem', 'kurum öne geçmez')
  assert.equal(raporAdi(K[0]), 'Ayşe Demir')
  assert.equal(kisaAd(K[1]), 'Cem Erdem')
  assert.equal(kisaAd(K[0]), 'Ayşe Demir')
  assert.equal(kisiDurumYazisi(K[0]), 'Kart 10')
  assert.equal(kisiDurumYazisi(K[1]), 'ayrıldı')
  assert.equal(kisiDurumYazisi(K[4]), 'kart almadı')
})

test('cizelgeAraligi / cizelgeYuzde: ilk görüşme → şimdi; boşta en az 1 dk', () => {
  const a = cizelgeAraligi(O, SIMDI)
  assert.deepEqual(a, { bas: 100, son: 1600 })
  assert.equal(cizelgeYuzde(100, a), 0)
  assert.equal(cizelgeYuzde(1600, a), 100)
  assert.equal(cizelgeYuzde(850, a), 50)
  assert.deepEqual(cizelgeAraligi([], 10), { bas: 0, son: 60 })
})

test('kisiMatrisi: kişi × kişi, iki yönde aynı; yalnız kayıtlı biriyle görüşmüş kayıtlılar, toplam süreye göre', () => {
  const kisiler = [...K, { kisiId: 'k6', ad: 'Fuat Ak', rol: 'investor', kurum: 'Fon', atananKart: '15', ayrildi: false }]
  const m = kisiMatrisi(raporHesapla(kisiler, O, SIMDI))
  assert.deepEqual(m.kisiler.map((k) => k.kisiId), ['k1', 'k3', 'k2', 'k4'], 'k5 ve k6 kimseyle görüşmedi: matriste yok')
  assert.equal(m.hucre.get('k1|k2'), 400)
  assert.equal(m.hucre.get('k2|k1'), 400)
  assert.equal(m.hucre.get('k3|k4'), 60, 'misafirle görüşme de hücrede')
  assert.equal(m.hucre.get('k4|kart:14'), undefined, 'kayıtsız kart matriste yok')
  assert.equal(m.enCok, 600)
})

test('kisiRaporu: görüştüğü herkes süreye göre (rol ayrımı yok), ilk saat, anlaşma', () => {
  const kisiler = [...K, { kisiId: 'k7', ad: 'Gül Ay', rol: 'founder', kurum: 'Mavi', atananKart: '20', ayrildi: false }]
  const alerts = [{ kind: 'deal', kisiler: ['k3', 'k1'] }, { kind: 'repeat', kisiler: ['k2', 'k1'] }]
  const r = kisiRaporu('k1', kisiler, O, SIMDI, { saat: '10:00:00', elapsed: SIMDI, alerts })

  assert.equal(r.kisi.kisiId, 'k1')
  assert.deepEqual(r.tanistiklari.map((x) => [x.kisi.kisiId, x.toplamSn, x.adet, x.ilkSaat, x.anlasma]),
    [['k3', 600, 1, '09:50', true], ['k2', 400, 2, '09:35', false]])
  assert.deepEqual(r.kacirilan, [], 'sektör / ilgi alanı girilmemiş: kaçırılan önerilmez')
  assert.deepEqual(r.ozet, { kisiSayisi: 2, toplamSn: 1000, anlasma: 1 })
})

test('kisiRaporu: misafirle görüşme de aynı listede', () => {
  const r = kisiRaporu('k3', K, O, SIMDI, { saat: '10:00:00', elapsed: SIMDI, alerts: [] })
  assert.deepEqual(r.tanistiklari.map((x) => [x.kisi.kisiId, x.toplamSn]), [['k1', 600], ['k4', 60]])
})

test('kisiRaporu: kayıtsız kart ("kart:N") katılımcıya gösterilmez', () => {
  const r = kisiRaporu('k4', K, O, SIMDI, {})
  assert.deepEqual(r.tanistiklari.map((x) => x.kisi.kisiId), ['k3'])
})

test('ortakAlanVar: iki listede (virgül / noktalı virgül) ortak alan; büyük-küçük ve Türkçe harf farkı yok', () => {
  assert.equal(ortakAlanVar('Sağlık, Enerji', 'sağlık'), true)
  assert.equal(ortakAlanVar('SAĞLIK;Enerji', 'Enerji'), true)
  assert.equal(ortakAlanVar('Sağlık, Enerji', 'Tarım; enerji'), true)
  assert.equal(ortakAlanVar('Fintek', 'Sağlık'), false)
  assert.equal(ortakAlanVar('', 'Sağlık'), false)
  assert.equal(ortakAlanVar('Sağlık', undefined), false)
})

test('kisiRaporu kaçırılanlar: gelmiş, hiç yan yana gelinmemiş ve alanı örtüşen herkes (rolü ne olursa olsun)', () => {
  const kisiler = [
    { ...K[0], sektor: 'Sağlık, Enerji' },
    { ...K[1], sektor: 'Enerji' }, // görüştü: kaçırılan değil
    ...K.slice(2, 4),
    { ...K[4], sektor: 'Sağlık' }, // kart almadı (gelmedi): kaçırılan değil
    { kisiId: 'k7', ad: 'Gül Ay', rol: 'founder', kurum: 'Ağaç', sektor: 'Tarım', atananKart: '20', ayrildi: false },
    { kisiId: 'k8', ad: 'Ali Su', rol: 'founder', kurum: 'Zirve', sektor: 'Sağlık', atananKart: '21', ayrildi: false },
    { kisiId: 'k9', ad: 'Can Er', rol: 'investor', kurum: 'Fon', sektor: 'Enerji', atananKart: '22', ayrildi: false },
  ]
  const r = kisiRaporu('k1', kisiler, O, SIMDI, {})
  assert.deepEqual(r.kacirilan.map((k) => k.kisiId), ['k8', 'k9'], 'ad sırasıyla (Ali Su, Can Er); Tarım (k7) örtüşmüyor')
})

test('raporKisileri: etkinliğe gelmiş (kart almış ya da ayrılmış) kişiler, ad sırasıyla', () => {
  assert.deepEqual(raporKisileri(K).map((k) => k.kisiId), ['k1', 'k2', 'k3', 'k4'], 'k5 kart almadı')
})

test('gunIciYogunluk: dilim başına süren görüşme sayısı; en yoğun dilim; boşta boş', () => {
  const y = gunIciYogunluk(O, SIMDI)
  assert.equal(y.dilimSn, 300, '25 dk aralık → 5 dk dilim')
  assert.deepEqual(y.dilimler.map((d) => [d.bas, d.son, d.adet]),
    [[100, 400, 3], [400, 700, 0], [700, 1000, 1], [1000, 1300, 1], [1300, 1600, 1]])
  assert.deepEqual(y.enYogun, { bas: 100, son: 400, adet: 3 })
  assert.deepEqual(gunIciYogunluk([], 50), { dilimSn: 300, dilimler: [], enYogun: null })
})

test('gunIciYogunluk: açık görüşme liveEnd\'de biter (API modu); grafik son görüşmede biter', () => {
  const y = gunIciYogunluk([{ a: 'k1', b: 'k3', start: 1000, end: null, liveEnd: 1250 }], 1600)
  assert.deepEqual(y.dilimler.map((d) => [d.bas, d.son, d.adet]), [[1000, 1300, 1]], 'liveEnd sonrası (1250 → 1600) çizilmez')
  const iki = gunIciYogunluk([{ a: 'k1', b: 'k3', start: 0, end: 300 }, { a: 'k1', b: 'k2', start: 900, end: 1250 }], 1600)
  assert.equal(iki.dilimler.at(-1).son, 1500, 'son dilim son görüşmeyi (1250) kapsar, şimdiye (1600) uzamaz')
})

test('gunIciYogunluk: günlere yayılmış etkinlikte çubuk sayısı sınırlı (ekrandan taşmaz)', () => {
  // 14:00'te başlayan etkinlik sistemde açık kalmış: görüşmeler ertesi gece 00:30'a kadar, "şimdi" 20 gün sonra.
  const gun = 86400
  const oturumlar = [
    { a: 'k1', b: 'k2', start: 0, end: 3600 },
    { a: 'k1', b: 'k3', start: 10 * 3600, end: 10.5 * 3600 }, // 00:00–00:30
  ]
  const y = gunIciYogunluk(oturumlar, 20 * gun, { saat: '10:00:00', elapsed: 20 * gun - 4 * 3600 })
  assert.ok(y.dilimler.length <= YOGUNLUK_EN_COK_DILIM + 1, `${y.dilimler.length} dilim`)
  assert.ok(y.dilimler.at(-1).son <= 12 * 3600, 'son görüşmeden sonra boş günler çizilmez')
  // Sürmekte olan görüşme 20 gün açık kalmışsa: grafik şimdiye uzar ama dilim büyür.
  const acik = gunIciYogunluk([{ a: 'k1', b: 'k2', start: 0, end: null }], 20 * gun)
  assert.equal(acik.dilimSn, gun)
  assert.ok(acik.dilimler.length <= YOGUNLUK_EN_COK_DILIM + 1)
  // Dilim boyları: 12 sa'e kadar eski kurallar, sonra yuvarlak boylar.
  assert.deepEqual([3600, 3 * 3600, 6 * 3600, 12 * 3600, 16 * 3600, 30 * 3600, 60 * 3600, 10 * gun, 30 * gun].map(yogunlukDilimSn),
    [300, 600, 900, 1800, 3600, 7200, 10800, 43200, 2 * gun])
})

test('gunIciYogunluk: dilimler saatin katlarına hizalanır; uzun etkinlikte dilim büyür', () => {
  const y = gunIciYogunluk(O, SIMDI, { saat: '10:00:10', elapsed: SIMDI })
  assert.equal(y.dilimler[0].bas, 90, 'etkinlik 0. sn = 09:33:30 → ilk görüşme (100) 09:35:10; dilim 09:35:00 başlar')
  assert.ok(y.dilimler.at(-1).son >= SIMDI)
  assert.equal(gunIciYogunluk([{ a: 'k1', b: 'k2', start: 0, end: 4 * 3600 }], 4 * 3600).dilimSn, 900)
  assert.equal(gunIciYogunluk([{ a: 'k1', b: 'k2', start: 0, end: 8 * 3600 }], 8 * 3600).dilimSn, 1800)
})

test('gucluEslesmeler: kayıtlı her çift (rol ayrımı yok), toplam süreye göre; kayıtsız kart yok; anlaşma işareti', () => {
  const r = raporHesapla(K, O, SIMDI)
  const e = gucluEslesmeler(r, [{ kind: 'deal', kisiler: ['k3', 'k1'] }])
  assert.deepEqual(e.map((x) => [x.a.kisiId, x.b.kisiId, x.toplamSn, x.adet, x.anlasma]),
    [['k1', 'k3', 600, 1, true], ['k1', 'k2', 400, 2, false], ['k3', 'k4', 60, 1, false]])
  assert.equal(gucluEslesmeler(r, [], 1).length, 1)
})

test('gunIciYogunluk: tam şimdi başlayan (sıfır süreli) görüşme de sayılır', () => {
  const y = gunIciYogunluk([{ a: 'k1', b: 'k2', start: 500, end: null }], 500)
  assert.equal(y.dilimler.reduce((t, d) => t + d.adet, 0), 1)
  assert.equal(y.enYogun.adet, 1)
})

test('saat çipleri: yoğunluğun kapsadığı saat başları; seçilen saat 5 dk dilimlerle', () => {
  // Etkinlik 0. sn = 09:30:00 (saat 10:30:00, elapsed 3600). Görüşmeler 09:40–09:50 ve 10:10–10:20.
  const oturumlar = [{ a: 'k1', b: 'k2', start: 600, end: 1200 }, { a: 'k1', b: 'k3', start: 2400, end: 3000 }]
  const gunBasi = gunBasiSn('10:30:00', 3600)
  assert.equal(gunBasi, 9.5 * 3600)
  assert.equal(gunBasiSn(null, 3600), 0)
  const y = gunIciYogunluk(oturumlar, 3600, { saat: '10:30:00', elapsed: 3600 })
  // 09:00 ve 10:00 saatleri: etkinlik saniyesiyle −1800 ve 1800.
  assert.deepEqual(yogunlukSaatleri(y, gunBasi), [-1800, 1800])
  assert.deepEqual(yogunlukSaatleri({ dilimler: [] }, gunBasi), [])
  const saat10 = aralikYogunlugu(oturumlar, 3600, { bas: 1800, son: 5400, dilimSn: 300 })
  assert.equal(saat10.dilimler.length, 12)
  assert.deepEqual(saat10.dilimler.filter((d) => d.adet).map((d) => d.bas), [2400, 2700])
  assert.deepEqual(saat10.enYogun, { bas: 2400, son: 2700, adet: 1 })
  // Boş aralık da en az bir dilim döner, en yoğun yoktur.
  assert.deepEqual(aralikYogunlugu([], 10, { bas: 0, son: 0, dilimSn: 300 }), { dilimSn: 300, dilimler: [{ bas: 0, son: 300, adet: 0 }], enYogun: null })
})

test('yogunlukYazici: bir günde saat; günlere yayılmışta gün numarası; günlük dilimde yalnız gün', () => {
  const saatYaz = (t) => `${String(Math.floor((((t + 14 * 3600) % 86400) + 86400) % 86400 / 3600)).padStart(2, '0')}:00`
  const gunBasi = 14 * 3600 // etkinlik 0. sn = 14:00
  const tekGun = { dilimSn: 1800, dilimler: [{ bas: 0, son: 1800 }, { bas: 36000, son: 37800 }] }
  assert.equal(yogunlukYazici(tekGun, gunBasi, saatYaz).an(36000), '00:00')
  const uzun = { dilimSn: 7200, dilimler: [{ bas: 0, son: 7200 }, { bas: 36 * 3600, son: 38 * 3600 }] }
  const y = yogunlukYazici(uzun, gunBasi, saatYaz)
  assert.equal(y.an(0), '1. gün 14:00')
  assert.equal(y.an(10 * 3600), '2. gün 00:00')
  assert.equal(y.aralik(10 * 3600, 12 * 3600), '2. gün 00:00–02:00')
  const gunluk = { dilimSn: 86400, dilimler: [{ bas: -gunBasi, son: 86400 - gunBasi }, { bas: 19 * 86400 - gunBasi, son: 20 * 86400 - gunBasi }] }
  const g = yogunlukYazici(gunluk, gunBasi, saatYaz)
  assert.equal(g.an(-gunBasi), '1. gün')
  assert.equal(g.aralik(19 * 86400 - gunBasi, 20 * 86400 - gunBasi), '20. gün')
  assert.equal(yogunlukYazici({ dilimSn: 2 * 86400, dilimler: gunluk.dilimler }, gunBasi, saatYaz).aralik(-gunBasi, 2 * 86400 - gunBasi), '1–2. gün')
})

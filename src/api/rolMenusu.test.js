// Rol menüsü ve rota koruması (spec §10-4): görevli yalnız Kart Ver; organizatör/admin + Yönetim.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sekmeler, izinliRota, kayitliEtkinlikGecerli, secilebilirEtkinlikler, kapiAsamasi, sunumIzinli, yonetimeGirebilir } from './rolMenusu.js'

const DORT = [
  { rota: 'pano', yol: '#/', etiket: 'Pano' },
  { rota: 'kart-ver', yol: '#/kart-ver', etiket: 'Kart Ver' },
  { rota: 'kurulum', yol: '#/kurulum', etiket: 'Kurulum' },
  { rota: 'rapor', yol: '#/rapor', etiket: 'Rapor' },
]

test('sekmeler: apiModu kapalı → bugünkü dört sekme aynen (rol ne olursa olsun)', () => {
  assert.deepEqual(sekmeler(null, false), DORT)
  assert.deepEqual(sekmeler('gorevli', false), DORT)
})

test('sekmeler: görevli → yalnız kart-ver', () => {
  assert.deepEqual(sekmeler('gorevli', true), [DORT[1]])
})

test('sekmeler: organizatör ve admin → dört sekme, yönetim sonda', () => {
  for (const rol of ['organizator', 'admin']) {
    assert.deepEqual(sekmeler(rol, true), [...DORT, { rota: 'yonetim', yol: '#/yonetim', etiket: 'Yönetim' }])
  }
})

test('sekmeler: bilinmeyen rol → yalnız kart-ver (en dar)', () => {
  assert.deepEqual(sekmeler(null, true), [DORT[1]])
  assert.deepEqual(sekmeler('baska', true), [DORT[1]])
})

test('izinliRota: görevli pano/rapor/kurulum/yonetim → kart-ver', () => {
  for (const rota of ['pano', 'rapor', 'kurulum', 'yonetim']) assert.equal(izinliRota(rota, 'gorevli', true), 'kart-ver')
  assert.equal(izinliRota('kart-ver', 'gorevli', true), 'kart-ver')
})

test('izinliRota: organizatör ve admin yonetim kalır', () => {
  assert.equal(izinliRota('yonetim', 'organizator', true), 'yonetim')
  assert.equal(izinliRota('yonetim', 'admin', true), 'yonetim')
  assert.equal(izinliRota('pano', 'organizator', true), 'pano')
})

test('izinliRota: apiModu kapalı → rota aynen; #/yonetim bugünkü gibi pano', () => {
  for (const rota of ['pano', 'kart-ver', 'kurulum', 'rapor']) assert.equal(izinliRota(rota, null, false), rota)
  assert.equal(izinliRota('yonetim', null, false), 'pano')
})

const KULLANICI = { id: 'u1', rol: 'organizator' }
const ADMIN = { id: 'u1', rol: 'admin' }
const GOREVLI = { id: 'u1', rol: 'gorevli' }
const LISTE = [
  { id: 'e1', arsiv: false, durum: 'suruyor', baslangic: '2026-11-16T09:00:00+03:00', bitis: '2026-11-17T18:00:00+03:00' },
  { id: 'e2', arsiv: true, durum: 'suruyor', baslangic: '2026-11-16T08:00:00+03:00', bitis: '2026-11-17T18:00:00+03:00' },
  { id: 'e3', arsiv: false, durum: 'bitti', baslangic: '2026-11-10T09:00:00+03:00', bitis: '2026-11-10T18:00:00+03:00' },
  { id: 'e4', arsiv: false, durum: 'gelecek', baslangic: '2026-12-01T09:00:00+03:00', bitis: '2026-12-01T18:00:00+03:00' },
  { id: 'e5', arsiv: false, durum: 'gelecek', baslangic: '2026-11-20T09:00:00+03:00', bitis: '2026-11-20T18:00:00+03:00' },
  { id: 'e6', arsiv: false, durum: 'suruyor', baslangic: '2026-11-15T09:00:00+03:00', bitis: '2026-11-18T18:00:00+03:00' },
  { id: 'e7', arsiv: false, durum: 'bitti', baslangic: '2026-11-01T09:00:00+03:00', bitis: '2026-11-12T18:00:00+03:00' },
  { id: 'e8', arsiv: true, durum: 'bitti', baslangic: '2026-11-02T09:00:00+03:00', bitis: '2026-11-14T18:00:00+03:00' },
]

test('kayitliEtkinlikGecerli: bu kullanıcının ve listede süren/gelecek etkinlik → true (her rol)', () => {
  for (const k of [KULLANICI, ADMIN, GOREVLI]) {
    assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e1' }, k, LISTE), true)
    assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e4' }, k, LISTE), true)
  }
})

test('kayitliEtkinlikGecerli: biten etkinlik organizatör/admin için kalır (Rapor), görevli için geçersiz', () => {
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e3' }, KULLANICI, LISTE), true)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e3' }, ADMIN, LISTE), true)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e3' }, GOREVLI, LISTE), false)
})

test('kayitliEtkinlikGecerli: başka kullanıcı / listede yok (404) / arşivli / kayıt yok → false (her rol)', () => {
  for (const k of [KULLANICI, ADMIN, GOREVLI]) {
    assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u2', etkinlikId: 'e1' }, k, LISTE), false)
    assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'yok' }, k, LISTE), false)
    assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e2' }, k, LISTE), false)
    assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e8' }, k, LISTE), false)
    assert.equal(kayitliEtkinlikGecerli(null, k, LISTE), false)
    assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e1' }, k, null), false)
  }
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e1' }, null, LISTE), false)
})

test('secilebilirEtkinlikler: organizatör/admin → süren, gelecek, sonra biten (en son biten önce); arşivli yok', () => {
  assert.deepEqual(secilebilirEtkinlikler(LISTE, 'organizator').map((e) => e.id), ['e6', 'e1', 'e5', 'e4', 'e7', 'e3'])
  assert.deepEqual(secilebilirEtkinlikler(LISTE, 'admin').map((e) => e.id), ['e6', 'e1', 'e5', 'e4', 'e7', 'e3'])
})

test('secilebilirEtkinlikler: görevli → yalnız süren ve gelecek', () => {
  assert.deepEqual(secilebilirEtkinlikler(LISTE, 'gorevli').map((e) => e.id), ['e6', 'e1', 'e5', 'e4'])
})

test('kapiAsamasi: şifre değiştirmeli → sifre; geçerli kayıt → hazir (biten: organizatörde hazir, görevlide secim)', () => {
  const kayit = { kullaniciId: 'u1', etkinlikId: 'e1' }
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: true }, LISTE, kayit), 'sifre')
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: false }, LISTE, kayit), 'hazir')
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: false }, LISTE, { ...kayit, etkinlikId: 'e3' }), 'hazir')
  assert.equal(kapiAsamasi({ ...GOREVLI, sifreDegistirmeli: false }, LISTE, { ...kayit, etkinlikId: 'e3' }), 'secim')
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: false }, LISTE, { ...kayit, etkinlikId: 'e2' }), 'secim')
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: false }, LISTE, null), 'secim')
})

test('sunumIzinli: eski yolda herkes; API modunda yalnız organizatör ve admin', () => {
  assert.equal(sunumIzinli(null, false), true)
  assert.equal(sunumIzinli('organizator', true), true)
  assert.equal(sunumIzinli('admin', true), true)
  assert.equal(sunumIzinli('gorevli', true), false)
  assert.equal(sunumIzinli(null, true), false)
})

// e2e D3: etkinliği olmayan organizatör (ya da yeni sunucudaki admin) ilk etkinliği/organizasyonu açmak için
// Yönetim'e etkinlik seçmeden girebilir; görevli giremez.
test('yonetimeGirebilir: organizatör/admin evet; görevli, bilinmeyen rol ve sunum modu hayır', () => {
  assert.equal(yonetimeGirebilir('organizator'), true)
  assert.equal(yonetimeGirebilir('admin'), true)
  assert.equal(yonetimeGirebilir('gorevli'), false)
  assert.equal(yonetimeGirebilir(null), false)
  assert.equal(yonetimeGirebilir('admin', { sunum: true }), false)
})

test('kapiAsamasi: seçili etkinlik yokken #/yonetim istenirse organizatör/admin → yonetim; görevli → secim', () => {
  const ben = { ...KULLANICI, sifreDegistirmeli: false }
  for (const liste of [[], LISTE]) {
    assert.equal(kapiAsamasi(ben, liste, null, { yonetim: true }), 'yonetim')
    assert.equal(kapiAsamasi({ ...ben, rol: 'admin' }, liste, null, { yonetim: true }), 'yonetim')
    assert.equal(kapiAsamasi({ ...GOREVLI, sifreDegistirmeli: false }, liste, null, { yonetim: true }), 'secim')
    assert.equal(kapiAsamasi(ben, liste, null), 'secim', 'istenmezse seçici')
  }
  // geçerli kayıt varsa her zamanki gibi hazir; şifre adımı her şeyden önce
  assert.equal(kapiAsamasi(ben, LISTE, { kullaniciId: 'u1', etkinlikId: 'e1' }, { yonetim: true }), 'hazir')
  assert.equal(kapiAsamasi({ ...ben, sifreDegistirmeli: true }, [], null, { yonetim: true }), 'sifre')
})

test('sekmeler / izinliRota: etkinlik seçilmemişken organizatör/admin yalnız Yönetim', () => {
  const yalniz = [{ rota: 'yonetim', yol: '#/yonetim', etiket: 'Yönetim' }]
  for (const rol of ['organizator', 'admin']) {
    assert.deepEqual(sekmeler(rol, true, { etkinlikVar: false }), yalniz)
    for (const r of ['pano', 'kart-ver', 'kurulum', 'rapor', 'yonetim']) {
      assert.equal(izinliRota(r, rol, true, { etkinlikVar: false }), 'yonetim')
    }
    assert.equal(sekmeler(rol, true).length, 5, 'etkinlik varken değişmez')
    assert.equal(izinliRota('rapor', rol, true), 'rapor')
  }
  assert.deepEqual(sekmeler('gorevli', true, { etkinlikVar: false }), [DORT[1]])
  assert.equal(izinliRota('yonetim', 'gorevli', true, { etkinlikVar: false }), 'kart-ver')
  assert.deepEqual(sekmeler(null, false, { etkinlikVar: false }), DORT, 'eski yol aynen')
  assert.equal(izinliRota('rapor', null, false, { etkinlikVar: false }), 'rapor')
})

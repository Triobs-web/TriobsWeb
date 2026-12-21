// Rol menüsü ve rota koruması (spec §10-4): görevli yalnız Kart Ver; organizatör/admin dört ekran (Yönetim yok).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sekmeler, izinliRota, kayitliEtkinlikGecerli, secilebilirEtkinlikler, kapiAsamasi, sunumIzinli, kendiligindenAcilacak } from './rolMenusu.js'

const DORT = [
  { rota: 'pano', yol: '#/', etiket: 'Pano' },
  { rota: 'kart-ver', yol: '#/kart-ver', etiket: 'Kart Ver' },
  { rota: 'kurulum', yol: '#/kurulum', etiket: 'Grafik' },
  { rota: 'rapor', yol: '#/rapor', etiket: 'Rapor' },
]

test('sekmeler: apiModu kapalı → bugünkü dört sekme aynen (rol ne olursa olsun)', () => {
  assert.deepEqual(sekmeler(null, false), DORT)
  assert.deepEqual(sekmeler('gorevli', false), DORT)
})

test('sekmeler: görevli → yalnız kart-ver', () => {
  assert.deepEqual(sekmeler('gorevli', true), [DORT[1]])
})

test('sekmeler: organizatör ve admin → dört sekme (Yönetim yok)', () => {
  for (const rol of ['organizator', 'admin']) assert.deepEqual(sekmeler(rol, true), DORT)
})

test('sekmeler: bilinmeyen rol → yalnız kart-ver (en dar)', () => {
  assert.deepEqual(sekmeler(null, true), [DORT[1]])
  assert.deepEqual(sekmeler('baska', true), [DORT[1]])
})

test('izinliRota: görevli pano/rapor/kurulum → kart-ver', () => {
  for (const rota of ['pano', 'rapor', 'kurulum']) assert.equal(izinliRota(rota, 'gorevli', true), 'kart-ver')
  assert.equal(izinliRota('kart-ver', 'gorevli', true), 'kart-ver')
})

test('izinliRota: organizatör ve admin rotası aynen kalır', () => {
  for (const rota of ['pano', 'kart-ver', 'kurulum', 'rapor']) assert.equal(izinliRota(rota, 'admin', true), rota)
})

test('izinliRota: apiModu kapalı → rota aynen', () => {
  for (const rota of ['pano', 'kart-ver', 'kurulum', 'rapor']) assert.equal(izinliRota(rota, null, false), rota)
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

test('kapiAsamasi: geçici şifre önce; geçerli kayıt → hazir; yoksa seçici', () => {
  const ben = { ...KULLANICI, sifreDegistirmeli: false }
  assert.equal(kapiAsamasi(ben, LISTE, { kullaniciId: 'u1', etkinlikId: 'e1' }), 'hazir')
  assert.equal(kapiAsamasi(ben, LISTE, null), 'secim')
  assert.equal(kapiAsamasi({ ...ben, sifreDegistirmeli: true }, [], null), 'sifre')
})

test('kendiligindenAcilacak: tek süren (arşivli sayılmaz) → onun kimliği', () => {
  const tek = LISTE.filter((e) => e.id !== 'e6') // e1 süren, e2 arşivli süren
  assert.equal(kendiligindenAcilacak(tek), 'e1')
})

test('kendiligindenAcilacak: birden çok süren, hiç süren yok, boş ya da liste yok → null', () => {
  assert.equal(kendiligindenAcilacak(LISTE), null) // e1 ve e6 sürüyor
  assert.equal(kendiligindenAcilacak(LISTE.filter((e) => e.durum !== 'suruyor')), null)
  assert.equal(kendiligindenAcilacak(LISTE.filter((e) => e.id === 'e2')), null) // yalnız arşivli süren
  assert.equal(kendiligindenAcilacak([]), null)
  assert.equal(kendiligindenAcilacak(undefined), null)
})

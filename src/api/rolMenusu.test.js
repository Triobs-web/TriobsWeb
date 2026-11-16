// Rol menüsü ve rota koruması (spec §10-4): görevli yalnız Kart Ver; organizatör/admin + Yönetim.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sekmeler, izinliRota, kayitliEtkinlikGecerli, secilebilirEtkinlikler, kapiAsamasi, sunumIzinli } from './rolMenusu.js'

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
const LISTE = [
  { id: 'e1', arsiv: false, durum: 'suruyor', baslangic: '2026-11-16T09:00:00+03:00' },
  { id: 'e2', arsiv: true, durum: 'suruyor', baslangic: '2026-11-16T08:00:00+03:00' },
  { id: 'e3', arsiv: false, durum: 'bitti', baslangic: '2026-11-10T09:00:00+03:00' },
  { id: 'e4', arsiv: false, durum: 'gelecek', baslangic: '2026-12-01T09:00:00+03:00' },
  { id: 'e5', arsiv: false, durum: 'gelecek', baslangic: '2026-11-20T09:00:00+03:00' },
  { id: 'e6', arsiv: false, durum: 'suruyor', baslangic: '2026-11-15T09:00:00+03:00' },
]

test('kayitliEtkinlikGecerli: bu kullanıcının ve listede süren/gelecek etkinlik → true', () => {
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e1' }, KULLANICI, LISTE), true)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e4' }, KULLANICI, LISTE), true)
})

test('kayitliEtkinlikGecerli: başka kullanıcı / listede yok / arşivli / bitmiş / kayıt yok → false', () => {
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u2', etkinlikId: 'e1' }, KULLANICI, LISTE), false)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'yok' }, KULLANICI, LISTE), false)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e2' }, KULLANICI, LISTE), false)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e3' }, KULLANICI, LISTE), false)
  assert.equal(kayitliEtkinlikGecerli(null, KULLANICI, LISTE), false)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e1' }, null, LISTE), false)
  assert.equal(kayitliEtkinlikGecerli({ kullaniciId: 'u1', etkinlikId: 'e1' }, KULLANICI, null), false)
})

test('secilebilirEtkinlikler: süren önce, sonra gelecek (her biri başlangıca göre); arşivli ve biten yok', () => {
  assert.deepEqual(secilebilirEtkinlikler(LISTE).map((e) => e.id), ['e6', 'e1', 'e5', 'e4'])
})

test('kapiAsamasi: şifre değiştirmeli → sifre (etkinlik sorulmaz); geçerli kayıt → hazir; yoksa secim', () => {
  const kayit = { kullaniciId: 'u1', etkinlikId: 'e1' }
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: true }, LISTE, kayit), 'sifre')
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: false }, LISTE, kayit), 'hazir')
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: false }, LISTE, { ...kayit, etkinlikId: 'e3' }), 'secim')
  assert.equal(kapiAsamasi({ ...KULLANICI, sifreDegistirmeli: false }, LISTE, null), 'secim')
})

test('sunumIzinli: eski yolda herkes; API modunda yalnız organizatör ve admin', () => {
  assert.equal(sunumIzinli(null, false), true)
  assert.equal(sunumIzinli('organizator', true), true)
  assert.equal(sunumIzinli('admin', true), true)
  assert.equal(sunumIzinli('gorevli', true), false)
  assert.equal(sunumIzinli(null, true), false)
})

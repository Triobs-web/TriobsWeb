// Giriş logosunun zaman çizelgesi (mobil uygulama aynı süreleri kullanır; Şevval, 21.12.2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AMBLEM, amblemCizelgesi, sirali, zamanStili } from './amblem.js'

const cizelge = amblemCizelgesi()
const bul = (ad) => cizelge.find((a) => a.ad === ad)
const bitis = (a) => a.gecikmeMs + a.sureMs

test('toplam 1,6 sn: hiçbir adım başlamadan önce ya da sonra taşmaz', () => {
  assert.equal(AMBLEM.toplamMs, 1600)
  for (const a of cizelge) {
    assert.ok(a.gecikmeMs >= 0 && bitis(a) <= AMBLEM.toplamMs, `${a.ad}: ${a.gecikmeMs}–${bitis(a)}`)
  }
  assert.equal(Math.max(...cizelge.map(bitis)), 1600)
})

test('halkalar 0–360 ms, 90 ms arayla', () => {
  assert.deepEqual(['halka-1', 'halka-2', 'halka-3'].map((ad) => bul(ad).gecikmeMs), [0, 90, 180])
  assert.equal(bitis(bul('halka-3')), 360)
})

test('evreler 250–750 ms, sırayla hilal, yarım ay, dolunay; 150 ms arayla', () => {
  assert.deepEqual(['hilal', 'yarim', 'dolunay'].map((ad) => bul(ad).gecikmeMs), [250, 400, 550])
  assert.equal(bitis(bul('dolunay')), 750)
  assert.deepEqual(AMBLEM.dolunayOlcek, [0.4, 1.04, 1])
  assert.equal(AMBLEM.dolunayTepe, 0.7)
  // Üçüncü halka dolunay tam büyüyünce (750 ms) gizlenir.
  assert.equal(AMBLEM.sonHalkaGizlenirMs, bitis(bul('dolunay')))
})

test('harfler 700 ms\'de başlar, 45 ms arayla, 8 px yükselir; O\'nun ayı en son ve 1300\'de biter', () => {
  const harfler = ['T', 'R', 'I', 'O', 'B', 'S'].map((h) => bul(`harf-${h}`))
  assert.deepEqual(harfler.map((h) => h.gecikmeMs), [700, 745, 790, 835, 880, 925])
  assert.equal(AMBLEM.harf.yukselmePx, 8)
  assert.ok(harfler.every((h) => bitis(h) <= 1300))
  const ay = bul('o-ayi')
  assert.ok(harfler.every((h) => ay.gecikmeMs > h.gecikmeMs), 'altın yarım ay bütün harflerden sonra başlar')
  assert.equal(bitis(ay), 1300)
})

test('parıltı 1300–1600 ms: yarıçap ×1,35, opaklık 0,25 → 0', () => {
  const p = bul('parilti')
  assert.deepEqual([p.gecikmeMs, bitis(p)], [1300, 1600])
  assert.deepEqual([AMBLEM.parilti.olcek, AMBLEM.parilti.opaklik, AMBLEM.parilti.bulaniklik], [1.35, 0.25, 1.5])
})

test('yardımcılar: sıralı zaman ve satır içi stil', () => {
  assert.deepEqual(sirali({ basMs: 100, sureMs: 50, aralikMs: 20 }, 2), { gecikmeMs: 140, sureMs: 50 })
  assert.deepEqual(zamanStili({ gecikmeMs: 745, sureMs: 300 }), { animationDelay: '745ms', animationDuration: '300ms' })
})

// Giriş amblemi zaman çizelgesi (mobildeki test/mantik/amblem_test.dart ile aynı beklentiler).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AMBLEM, amblemKaresi, dansKaresi, amblemCizimi, DURGUN } from './amblem.js'

const yakin = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≉ ${b}`)

test('başta kenarın dışında, sonda ortada; yol hiç geri gitmez', () => {
  assert.equal(amblemKaresi(0).kalan, 1)
  assert.equal(amblemKaresi(1).kalan, 0)
  assert.equal(amblemKaresi(1).vardi, true)
  assert.equal(amblemKaresi(0.99).vardi, false)
  let once = 2
  for (let i = 0; i <= 1000; i++) {
    const kalan = amblemKaresi(i / 1000).kalan
    assert.ok(kalan <= once + 1e-9, `t=${i / 1000}`)
    once = kalan
  }
})

test('ilk yürüyüş: yavaşça yolun yarısına gelir, adım atar, zıplamaz', () => {
  const yolda = amblemKaresi(AMBLEM.ilkYuruyusSonu / 3)
  assert.ok(yolda.kalan > AMBLEM.durak && yolda.kalan < 1)
  assert.notEqual(yolda.adim, 0)
  assert.equal(yolda.ziplama, 0)
  yakin(amblemKaresi(AMBLEM.ilkYuruyusSonu).kalan, AMBLEM.durak)
})

test('durak: yerinde durur (yol sabit, adım yok) ve iki kez zıplar', () => {
  const kareler = Array.from({ length: 201 }, (_, i) =>
    amblemKaresi(AMBLEM.ilkYuruyusSonu + ((AMBLEM.ziplamaSonu - AMBLEM.ilkYuruyusSonu) * i) / 200))
  assert.ok(kareler.every((k) => Math.abs(k.kalan - AMBLEM.durak) < 1e-9 && k.adim === 0))
  assert.equal(kareler[0].ziplama, 0)
  let kalkis = 0
  for (let i = 1; i < kareler.length; i++) if (kareler[i - 1].ziplama < 0.05 && kareler[i].ziplama >= 0.05) kalkis++
  assert.equal(kalkis, AMBLEM.ziplamaSayisi)
  assert.ok(Math.max(...kareler.map((k) => k.ziplama)) > 0.95)
})

test('ikinci yürüyüş: yeniden adım atar, varınca durur', () => {
  const yolda = amblemKaresi((AMBLEM.ziplamaSonu + 1) / 2)
  assert.ok(yolda.kalan > 0 && yolda.kalan < AMBLEM.durak)
  assert.notEqual(yolda.adim, 0)
  const son = amblemKaresi(1)
  assert.deepEqual([son.adim, son.ziplama], [0, 0])
})

test('dans: vuruş vuruş zıplar, sırayla iki yana salınır, eller kalkıp iner', () => {
  const vurus = 1 / AMBLEM.dansVuruslari
  const ilk = dansKaresi(vurus * 1.5)
  const ikinci = dansKaresi(vurus * 2.5)
  yakin(ilk.sekme, 1)
  yakin(ilk.egim, -1)
  yakin(ikinci.egim, 1)
  assert.notEqual(ilk.elKalkik, ikinci.elKalkik)
  yakin(dansKaresi(vurus * 2).sekme, 0) // vuruş aralarında yere iner
})

test('dans yumuşakça başlar ve durgun biter; aralık dışı an sınırlanır', () => {
  assert.ok(dansKaresi(0.01).sekme < 0.2)
  assert.ok(dansKaresi(0.99).sekme < 0.2)
  for (const u of [-1, 0, 1, 2, NaN]) assert.equal(dansKaresi(u), DURGUN, `u=${u}`)
  assert.equal(amblemKaresi(-1).kalan, 1)
  assert.equal(amblemKaresi(2).vardi, true)
})

test('çizim: yürürken figürler yolda, bitince ortada; yatırımcı el kaldırmış, girişimci bardaklı durur', () => {
  const bas = amblemCizimi(0)
  assert.deepEqual([bas.kalan, bas.yatirimciPoz, bas.girisimciPoz, bas.bitti], [1, 0, 2, false])
  const dansta = amblemCizimi(AMBLEM.sureMs + AMBLEM.dansSureMs * (1.5 / AMBLEM.dansVuruslari))
  assert.equal(dansta.kalan, 0)
  assert.ok(dansta.sekmePx > 6 && Math.abs(dansta.egimRad) > 0.19)
  assert.deepEqual([dansta.yatirimciPoz, dansta.girisimciPoz], [0, 1]) // tek vuruşta girişimcinin eli havada
  const son = amblemCizimi(AMBLEM.sureMs + AMBLEM.dansSureMs + 1)
  assert.deepEqual(son, { kalan: 0, sekmePx: 0, egimRad: 0, adim: 0, yatirimciPoz: 1, girisimciPoz: 2, bitti: true })
})

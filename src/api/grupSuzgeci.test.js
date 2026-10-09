import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gruplariSuz, kisileriSuz, kisiUyar, suzgecAktif, BOS_SUZGEC } from './grupSuzgeci.js'

const u = (id, role, ek = {}) => ({ id, role, name: `K${id}`, org: '', tier: 0, ...ek })
const AYSE = u('1', 'investor', { name: 'Ayşe Demir', org: 'Atlas', tier: 4 })
const MEHMET = u('2', 'investor', { name: 'Mehmet', org: 'Boğaz', tier: 2 })
const CEM = u('3', 'founder', { name: 'Cem', org: 'Nova' })
const KEREM = u('4', 'guest', { name: 'Kerem' })
const GRUPLAR = [
  { anahtar: '1-3', uyeler: [AYSE, CEM], karma: true, dakika: 12 },
  { anahtar: '2-4', uyeler: [MEHMET, KEREM], karma: false, dakika: 3 },
]
const anahtarlar = (l) => l.map((g) => g.anahtar)

test('boş süzgeç: hepsi kalır, kimse soluk değil', () => {
  const r = gruplariSuz(GRUPLAR, BOS_SUZGEC)
  assert.deepEqual(anahtarlar(r), ['1-3', '2-4'])
  assert.deepEqual([...r[0].eslesen], ['1', '3'])
  assert.equal(suzgecAktif(BOS_SUZGEC), false)
})

test('yıldız: en az ★3 yatırımcının olduğu grup kalır, dairedeki diğerleri soluk', () => {
  const r = gruplariSuz(GRUPLAR, { enAzYildiz: 3 })
  assert.deepEqual(anahtarlar(r), ['1-3'])
  assert.deepEqual([...r[0].eslesen], ['1'])
  assert.equal(suzgecAktif({ enAzYildiz: 3 }), true)
})

test('rol, şirket ve isim araması', () => {
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { rol: 'founder' })), ['1-3'])
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { rol: 'guest' })), ['2-4'])
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { kurum: 'Boğaz' })), ['2-4'])
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { arama: 'ayşe' })), ['1-3'])
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { arama: 'NOVA' })), ['1-3'], 'şirkette de arar')
})

test('grup ölçütleri: en az süre ve yalnız yatırımcı–girişimci', () => {
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { enAzDakika: 10 })), ['1-3'])
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { yalnizKarma: true })), ['1-3'])
  assert.deepEqual(anahtarlar(gruplariSuz(GRUPLAR, { yalnizKarma: true, rol: 'guest' })), [])
})

test('boştakiler kişi ölçütleriyle süzülür', () => {
  assert.deepEqual(kisileriSuz([AYSE, MEHMET, CEM], { rol: 'investor', enAzYildiz: 3 }).map((k) => k.id), ['1'])
  assert.equal(kisiUyar(KEREM, { enAzDakika: 20 }), true, 'süre kişi ölçütü değil')
})

// Canlı gruplar ("adacıklar"): şu an yan yana olanlar tek dairede. Gruplar `live` çiftlerinden çıkar
// (A–B ve B–C birlikte → A, B, C tek grup); daireler ekranda yer değiştirmez.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canliGruplar, bostakiler, yerlestir, yalnizMi, siluetPozu, siluetGecikmesi, FIGUR_BOYUTU, figurBoyutu, figurOlcegi } from './gruplar.js'

const k = (id, role, ek = {}) => ({ id, role, name: `K${id}`, org: '', color: '#111', status: 'idle', live: 0, tier: 0, idleSinceS: 0, ...ek })
const KISILER = [
  k('2', 'investor', { status: 'talking', live: 4.2 }),
  k('3', 'founder', { status: 'talking', live: 4.2 }),
  k('4', 'guest', { status: 'talking', live: 1.5 }),
  k('5', 'investor', { status: 'talking', live: 2 }),
  k('6', 'investor', { status: 'talking', live: 2 }),
  k('7', 'founder'),
  k('8', 'investor', { tier: 4, idleSinceS: 400 }),
  k('9', 'guest', { status: 'away' }),
]
const LIVE = [{ a: '2', b: '3' }, { a: '3', b: '4' }, { a: '5', b: '6' }, { a: '6', b: '101' }]

test('zincir tek grup DEĞİL: 2–3 ve 3–4 birlikte ama 2–4 değilse iki ayrı grup, 3 ikisinde de', () => {
  const gruplar = canliGruplar(KISILER, LIVE)
  assert.deepEqual(gruplar.map((g) => g.uyeler.map((u) => u.id)), [['2', '3'], ['3', '4'], ['5', '6']])
  assert.deepEqual(gruplar.map((g) => g.anahtar), ['2-3', '3-4', '5-6'])
})

test('herkes birbiriyle birlikteyse tek grup; üyeler kart no sırasında', () => {
  const ucgen = [...LIVE, { a: '2', b: '4' }]
  const gruplar = canliGruplar(KISILER, ucgen)
  assert.deepEqual(gruplar.map((g) => g.uyeler.map((u) => u.id)), [['2', '3', '4'], ['5', '6']])
  assert.deepEqual(gruplar.map((g) => g.anahtar), ['2-3-4', '5-6'])
})

test('grubun süresi en uzun görüşen üyenin; rol ayrımı yok (karma alanı kalktı)', () => {
  const [ucu, ikisi] = canliGruplar(KISILER, [...LIVE, { a: '2', b: '4' }])
  assert.equal(ucu.dakika, 4.2)
  assert.equal(ikisi.dakika, 2)
  assert.equal('karma' in ucu, false)
})

test('kişisi olmayan kart (101 dinleyici) gruba girmez, tek başına grup oluşmaz', () => {
  assert.ok(canliGruplar(KISILER, LIVE).every((g) => g.uyeler.length >= 2))
  assert.deepEqual(canliGruplar(KISILER, [{ a: '7', b: '101' }]), [])
})

test('boştakiler: önce yalnız kalan önemli kişi (★3+, rolden bağımsız), sonra en uzun boşta; görünmeyenler ayrı', () => {
  const { bosta, gorunmeyen } = bostakiler(KISILER, canliGruplar(KISILER, LIVE))
  assert.deepEqual(bosta.map((x) => x.id), ['8', '7'])
  assert.deepEqual(gorunmeyen.map((x) => x.id), ['9'])
  assert.equal(yalnizMi(KISILER[6]), true)
  assert.equal(yalnizMi({ ...KISILER[6], tier: 2 }), false)
  assert.equal(yalnizMi({ ...KISILER[6], role: 'guest' }), true, 'rol bakılmaz')
})

test('daireler yerinde kalır: grup büyüyünce ya da küçülünce aynı yerde, yeni grup boş yere', () => {
  let { yerler, atama } = yerlestir([], canliGruplar(KISILER, [...LIVE, { a: '2', b: '4' }]))
  assert.deepEqual([...atama], [['2-3-4', 0], ['5-6', 1]])

  // 2-3-4 dağıldı (3 gitti), 5-6'ya 7 katıldı (herkesle), 8 ile 9 yeni grup
  const sonra = [{ a: '2', b: '4' }, { a: '5', b: '6' }, { a: '6', b: '7' }, { a: '5', b: '7' }, { a: '8', b: '9' }]
  const kisiler = KISILER.map((x) => ({ ...x, status: 'talking' }))
  ;({ yerler, atama } = yerlestir(yerler, canliGruplar(kisiler, sonra)))
  assert.deepEqual(Object.fromEntries(atama), { '2-4': 0, '5-6-7': 1, '8-9': 2 })

  // Ortadaki grup biterse sağdaki kaymaz; boşalan yer bir sonraki yeni gruba verilir
  ;({ yerler, atama } = yerlestir(yerler, canliGruplar(kisiler, [{ a: '2', b: '4' }, { a: '8', b: '9' }])))
  assert.deepEqual(Object.fromEntries(atama), { '2-4': 0, '8-9': 2 })
  ;({ yerler, atama } = yerlestir(yerler, canliGruplar(kisiler, [{ a: '2', b: '4' }, { a: '8', b: '9' }, { a: '3', b: '7' }])))
  assert.deepEqual(Object.fromEntries(atama), { '2-4': 0, '3-7': 1, '8-9': 2 })
})

test('sondaki boş yerler atılır (daireler bitince alan küçülür)', () => {
  const { yerler } = yerlestir([new Set(['2', '3']), new Set(['5', '6'])], canliGruplar(KISILER, [{ a: '2', b: '3' }]))
  assert.equal(yerler.length, 1)
})

test('siluetPozu: kişiye göre sabit (her tikte aynı duruş), üç duruştan biri', () => {
  assert.equal(siluetPozu('14'), siluetPozu('14'))
  assert.deepEqual(new Set(['1', '2', '3', '4', '5', '6'].map(siluetPozu)), new Set([0, 1, 2]))
})

test('siluetGecikmesi: kişiye göre sabit, figürler aynı anda sallanmasın diye farklı (0 ile −6 sn arası)', () => {
  const g = ['2', '3', '4', '5', '6', '7', '8'].map(siluetGecikmesi)
  assert.equal(siluetGecikmesi('14'), siluetGecikmesi('14'))
  assert.ok(g.every((x) => x <= 0 && x > -6))
  assert.ok(new Set(g).size >= 5)
})

test('figür boyutu (Büyük görünüm sürgüsü): aralığa çekilir, bozuk kayıtta varsayılan; ölçek yüzdenin yüzde biri', () => {
  assert.equal(figurBoyutu(85), 85)
  assert.equal(figurBoyutu('85'), 85) // sürgünün değeri yazı gelir
  assert.equal(figurBoyutu(72.6), 73)
  assert.equal(figurBoyutu(10), FIGUR_BOYUTU.enAz)
  assert.equal(figurBoyutu(900), FIGUR_BOYUTU.enCok)
  for (const bozuk of [null, undefined, '', '  ', 'büyük', NaN, {}, true]) assert.equal(figurBoyutu(bozuk), FIGUR_BOYUTU.varsayilan)
  assert.ok(FIGUR_BOYUTU.enAz < FIGUR_BOYUTU.varsayilan && FIGUR_BOYUTU.varsayilan < 100) // açılışta eski boydan küçük
  assert.equal(figurOlcegi(70), 0.7)
  assert.equal(figurOlcegi(undefined), FIGUR_BOYUTU.varsayilan / 100)
})

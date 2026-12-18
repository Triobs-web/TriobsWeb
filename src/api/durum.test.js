// Durumdan türetilen küçük kararlar — JSX içinde hesap yok (temiz mimari).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aliciBagli, durumCumlesi, gorunenAd, atanmamisKartMi, ozetKutulari, toplamGorusme, aktifKartOzeti, kisiGorusmeleri, veriCanli, beklemeMetni } from './durum.js'

test('aliciBagli: taze veri geliyorsa bağlı', () => {
  assert.equal(aliciBagli({ receiverAge: 0.1 }), true)
  assert.equal(aliciBagli({ receiverAge: 5 }), true)
})

test('aliciBagli: 5 sn üstü bayat → bağlı değil (brief §5.1: >5 sorun)', () => {
  assert.equal(aliciBagli({ receiverAge: 5.1 }), false)
  assert.equal(aliciBagli({ receiverAge: 40 }), false)
})

test('aliciBagli: hiç veri gelmediyse (null/undefined) bağlı değil', () => {
  assert.equal(aliciBagli({ receiverAge: null }), false)
  assert.equal(aliciBagli({ receiverAge: undefined }), false)
})

test('durumCumlesi: birlikte → "X ile · süre"', () => {
  assert.equal(
    durumCumlesi({ status: 'talking', withName: 'Nova Robotik', live: 3.34 }),
    'Nova Robotik ile · 3 dk 20 sn',
  )
})

test('durumCumlesi: birden fazla kişiyle birlikte', () => {
  assert.equal(
    durumCumlesi({ status: 'talking', withName: 'Ayşe, Mehmet', live: 0.5 }),
    'Ayşe, Mehmet ile · 30 sn',
  )
})

test('durumCumlesi: boşta', () => {
  assert.equal(durumCumlesi({ status: 'idle' }), 'boşta')
  assert.equal(durumCumlesi({ status: 'idle', idleSinceS: 59.5 }), 'boşta')
})

test('durumCumlesi: boşta süresi idleSinceS ile, tam dakika', () => {
  assert.equal(durumCumlesi({ status: 'idle', idleSinceS: 250 }), "boşta · 4 dk'dır")
  assert.equal(durumCumlesi({ status: 'idle', idleSinceS: 3960 }), "boşta · 1 sa 6 dk'dır")
})

test('durumCumlesi: görünmüyor → seenAgo ile', () => {
  assert.equal(
    durumCumlesi({ status: 'away', seenAgo: 130 }),
    'görünmüyor · 2 dk önce',
  )
})

test('gorunenAd: girişimcide kurum öne (brief §3)', () => {
  assert.equal(gorunenAd({ role: 'founder', name: 'Cem Erdem', org: 'Nova Robotik' }), 'Nova Robotik · Cem Erdem')
  assert.equal(gorunenAd({ role: 'founder', name: 'Cem Erdem', org: '' }), 'Cem Erdem')
  assert.equal(gorunenAd({ role: 'investor', name: 'Ayşe Demir', org: 'Atlas' }), 'Ayşe Demir')
})

test('atanmamisKartMi: sunucunun otomatik eklediği "Kart N" misafiri', () => {
  assert.equal(atanmamisKartMi({ name: 'Kart 14', role: 'guest' }), true)
  assert.equal(atanmamisKartMi({ name: 'Kart 3', role: 'guest' }), true)
})

test('atanmamisKartMi: gerçek kişi atanmamış sayılmaz', () => {
  assert.equal(atanmamisKartMi({ name: 'Ayşe Demir', role: 'guest' }), false)
  assert.equal(atanmamisKartMi({ name: 'Kartal Yılmaz', role: 'guest' }), false)
  // "Kart N" adı ama misafir değilse (elle adlandırılmış) atanmamış sayma
  assert.equal(atanmamisKartMi({ name: 'Kart 14', role: 'investor' }), false)
})

test('ozetKutulari: yalnız üç sayı — şu an birlikte, toplam görüşme (biten + süren), aktif kart', () => {
  const durum = {
    stats: { livePairs: 3, done: 12, mixedMin: 21.4, deals: 1, reached: 5, founders: 12 },
    people: [
      { id: '1', name: 'Ayşe', role: 'investor', status: 'talking' },
      { id: '2', name: 'Can', role: 'founder', status: 'idle' },
      { id: '3', name: 'Ece', role: 'guest', status: 'away' },
      { id: '14', name: 'Kart 14', role: 'guest', status: 'idle' }, // kişiye verilmemiş kart sayılmaz
    ],
  }
  const kutular = ozetKutulari(durum)
  assert.deepEqual(kutular.map((k) => k.ad), ['şu an birlikte', 'toplam görüşme', 'aktif kart'])
  assert.deepEqual(kutular.map((k) => k.deger), ['3', '15', '2/3']) // toplam = 12 biten + 3 süren
  // Yalnız aktif kart yay göstergesi için pay, payda ve oran taşır; kişi yokken oran 0 (NaN değil).
  assert.deepEqual(kutular.map((k) => k.oran), [undefined, undefined, 2 / 3])
  assert.deepEqual([kutular[2].pay, kutular[2].payda], [2, 3])
  const bos = ozetKutulari({ stats: durum.stats }).at(-1)
  assert.deepEqual([bos.deger, bos.oran], ['0/0', 0])
})

test('toplamGorusme: biten + şu an süren; alan ya da stats yoksa 0 sayılır (NaN değil)', () => {
  assert.equal(toplamGorusme({ done: 905, livePairs: 8 }), 913)
  assert.equal(toplamGorusme({ done: 0, livePairs: 0 }), 0)
  assert.equal(toplamGorusme({ done: 4 }), 4)
  assert.equal(toplamGorusme({ livePairs: 2 }), 2)
  assert.equal(toplamGorusme({}), 0)
  assert.equal(toplamGorusme(undefined), 0)
})

test('kisiGorusmeleri: kişiye ait kenarlar, karşı taraf çözümlü, süreye göre azalan', () => {
  const people = [
    { id: '10', name: 'Ayşe' }, { id: '11', name: 'Can' }, { id: '12', name: 'Ece' },
  ]
  const edges = [
    { a: '10', b: '11', min: 2 },
    { a: '12', b: '10', min: 9 },   // ters yön
    { a: '11', b: '12', min: 5 },   // 10'la ilgisiz
  ]
  const g = kisiGorusmeleri('10', edges, people)
  assert.deepEqual(g.map((x) => [x.kisi.id, x.min]), [['12', 9], ['11', 2]])
})

test('kisiGorusmeleri: karşı tarafı listede olmayan kenar atlanır', () => {
  const people = [{ id: '10', name: 'Ayşe' }]
  const g = kisiGorusmeleri('10', [{ a: '10', b: '99', min: 3 }], people)
  assert.equal(g.length, 0)
})

test('veriCanli: sunucu bağlı ve alıcı taze → canlı; alıcı kopuk (receiverAge > 5) ya da sunucu kopuk → soluk', () => {
  assert.equal(veriCanli({ receiverAge: 0.4 }, true), true)
  assert.equal(veriCanli({ receiverAge: 12 }, true), false)
  assert.equal(veriCanli({ receiverAge: null }, true), false)
  assert.equal(veriCanli({ receiverAge: 0.4 }, false), false)
})

test('beklemeMetni: veri yokken ekranın yazısı; 403 (yetki) yeniden denenmez, öyle de söylenir', () => {
  assert.equal(beklemeMetni(null), 'Veri bekleniyor…')
  assert.equal(beklemeMetni('baglanti'), 'Sunucuya bağlanılamıyor, yeniden deneniyor…')
  assert.equal(beklemeMetni('yetki'), 'Bu ekran için yetkiniz yok.')
})

test('aktifKartOzeti: kişiye verilmiş kartlardan duyulanlar; kayıtsız kart sayılmaz, boşta 0', () => {
  const people = [
    { id: '1', name: 'Ayşe', role: 'investor', status: 'talking' },
    { id: '2', name: 'Can', role: 'founder', status: 'idle' },
    { id: '3', name: 'Ece', role: 'guest', status: 'away' },
    { id: '14', name: 'Kart 14', role: 'guest', status: 'idle' }, // kişiye verilmemiş
  ]
  assert.deepEqual(aktifKartOzeti({ people }), { aktif: 2, toplam: 3, oran: 2 / 3 })
  assert.deepEqual(aktifKartOzeti({ people: [] }), { aktif: 0, toplam: 0, oran: 0 })
  assert.deepEqual(aktifKartOzeti({}), { aktif: 0, toplam: 0, oran: 0 })
})

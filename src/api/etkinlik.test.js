import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tarihAraligi, etkinlikGunu, tarihBlogu, goreliZaman, etkinlikIlerlemesi, DURUM_ROZETI } from './etkinlik.js'

test('tarih aralığı: etkinliğin saat diliminde, gün ay saat', () => {
  const e = { baslangic: '2026-11-16T18:49:00Z', bitis: '2027-01-15T18:49:00Z', saatDilimi: 'Europe/Istanbul' }
  assert.equal(tarihAraligi(e), '16 Kasım 21:49 – 15 Ocak 21:49')
})

test('tarih aralığı: aynı gün başlayıp biten etkinlikte gün bir kez yazılır', () => {
  const ist = 'Europe/Istanbul'
  assert.equal(tarihAraligi({ baslangic: '2026-12-06T11:11:00Z', bitis: '2026-12-06T17:11:00Z', saatDilimi: ist }), '6 Aralık 14:11 – 20:11')
  // gece yarısını geçen etkinlik: iki gün de yazılır
  assert.equal(tarihAraligi({ baslangic: '2026-12-14T18:11:00Z', bitis: '2026-12-15T00:11:00Z', saatDilimi: ist }), '14 Aralık 21:11 – 15 Aralık 03:11')
})

test('tarih aralığı: tarih yoksa ya da bozuksa boş', () => {
  assert.equal(tarihAraligi(null), '')
  assert.equal(tarihAraligi({ baslangic: '2026-11-16T18:49:00Z' }), '')
  assert.equal(tarihAraligi({ baslangic: 'x', bitis: 'y', saatDilimi: 'Yok/Boyle' }), '')
})

test('durum rozeti üç durumu da adlandırır', () => {
  assert.deepEqual(Object.keys(DURUM_ROZETI).sort(), ['bitti', 'gelecek', 'suruyor'])
})

test('etkinlik günü: tek gün "16.11.2026", çok gün aralık; etkinliğin saat diliminde', () => {
  const ist = 'Europe/Istanbul'
  assert.equal(etkinlikGunu({ baslangic: '2026-11-16T07:00:00Z', bitis: '2026-11-16T19:00:00Z', saatDilimi: ist }), '16.11.2026')
  assert.equal(etkinlikGunu({ baslangic: '2026-11-16T07:00:00Z', bitis: '2026-11-17T19:00:00Z', saatDilimi: ist }), '16.11.2026 – 17.11.2026')
  // UTC'de 15'i ama İstanbul'da 16'sı gece 01.30
  assert.equal(etkinlikGunu({ baslangic: '2026-11-15T22:30:00Z', bitis: '2026-11-16T05:00:00Z', saatDilimi: ist }), '16.11.2026')
  assert.equal(etkinlikGunu({ baslangic: '2026-11-16T07:00:00Z', saatDilimi: ist }), '16.11.2026')
})

test('etkinlik günü: tarih yoksa ya da bozuksa boş', () => {
  assert.equal(etkinlikGunu(null), '')
  assert.equal(etkinlikGunu({}), '')
  assert.equal(etkinlikGunu({ baslangic: 'x', bitis: 'y' }), '')
  assert.equal(etkinlikGunu({ baslangic: '2026-11-16T07:00:00Z', saatDilimi: 'Yok/Boyle' }), '')
})

test('tarih bloğu: gün ve büyük harfli kısa ay, etkinliğin saat diliminde', () => {
  assert.deepEqual(tarihBlogu({ baslangic: '2026-11-16T18:49:00Z', saatDilimi: 'Europe/Istanbul' }), { gun: '16', ay: 'KAS' })
  // UTC'de 30 Nisan 22.30, İstanbul'da 1 Mayıs
  assert.deepEqual(tarihBlogu({ baslangic: '2026-04-30T22:30:00Z', saatDilimi: 'Europe/Istanbul' }), { gun: '1', ay: 'MAY' })
  assert.deepEqual(tarihBlogu({ baslangic: '2026-04-10T10:00:00Z', saatDilimi: 'Europe/Istanbul' }), { gun: '10', ay: 'NİS' })
  assert.equal(tarihBlogu(null), null)
  assert.equal(tarihBlogu({ baslangic: 'x' }), null)
})

test('göreli zaman: yaklaşan "sonra", geçmiş "önce", süren "şu an"', () => {
  const simdi = Date.parse('2026-11-16T12:00:00Z')
  const gelecek = (iso) => goreliZaman({ durum: 'gelecek', baslangic: iso }, simdi)
  assert.equal(gelecek('2026-11-16T12:40:00Z'), '40 dk sonra')
  assert.equal(gelecek('2026-11-16T12:00:20Z'), '1 dk sonra')
  assert.equal(gelecek('2026-11-16T17:00:00Z'), '5 saat sonra')
  assert.equal(gelecek('2026-11-19T12:00:00Z'), '3 gün sonra')
  assert.equal(gelecek('2026-11-16T11:59:00Z'), 'başlamak üzere') // saat kayması: durum henüz güncellenmedi
  assert.equal(goreliZaman({ durum: 'bitti', bitis: '2026-11-07T12:00:00Z' }, simdi), '9 gün önce')
  assert.equal(goreliZaman({ durum: 'bitti', bitis: '2026-11-16T10:00:00Z' }, simdi), '2 saat önce')
  assert.equal(goreliZaman({ durum: 'suruyor' }, simdi), 'şu an')
  assert.equal(goreliZaman({ durum: 'gelecek' }, simdi), '')
  assert.equal(goreliZaman(null, simdi), '')
})

test('ilerleme: uzun etkinlik gün gün, kısa etkinlik süreyle', () => {
  const uzun = { baslangic: '2026-11-16T18:49:00Z', bitis: '2027-01-15T18:49:00Z' } // 60 gün
  const i = etkinlikIlerlemesi(uzun, Date.parse('2026-12-13T10:00:00Z')) // 26,6 gün geçti
  assert.equal(i.gecen, '60 günün 27. günü')
  assert.equal(i.kalan, '33 gün kaldı')
  assert.ok(i.oran > 0.44 && i.oran < 0.45)
  assert.equal(etkinlikIlerlemesi(uzun, Date.parse('2027-01-15T10:00:00Z')).kalan, 'son gün')
  const kisa = { baslangic: '2026-11-16T09:00:00Z', bitis: '2026-11-16T15:00:00Z' }
  const k = etkinlikIlerlemesi(kisa, Date.parse('2026-11-16T10:05:00Z'))
  assert.deepEqual([k.gecen, k.kalan], ['1 sa 5 dk geçti', '4 sa 55 dk kaldı'])
  assert.equal(etkinlikIlerlemesi(kisa, Date.parse('2026-11-16T20:00:00Z')).oran, 1) // bitişten sonra taşmaz
  assert.equal(etkinlikIlerlemesi({ baslangic: 'x', bitis: 'y' }), null)
  assert.equal(etkinlikIlerlemesi({ baslangic: '2026-11-16T09:00:00Z', bitis: '2026-11-16T09:00:00Z' }), null)
})

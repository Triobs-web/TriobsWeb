import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tarihAraligi, etkinlikGunu, DURUM_ROZETI } from './etkinlik.js'

test('tarih aralığı: etkinliğin saat diliminde, gün ay saat', () => {
  const e = { baslangic: '2026-11-16T18:49:00Z', bitis: '2027-01-15T18:49:00Z', saatDilimi: 'Europe/Istanbul' }
  assert.equal(tarihAraligi(e), '16 Kasım 21:49 – 15 Ocak 21:49')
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

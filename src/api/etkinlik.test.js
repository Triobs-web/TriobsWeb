import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tarihAraligi, DURUM_ROZETI } from './etkinlik.js'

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

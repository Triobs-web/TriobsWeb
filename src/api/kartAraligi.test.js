// api/kartAraligi.js — Yönetim sayfasında kart numarası girişi (spec §10-8): "1-40", "1-3, 7", boşluk/virgül.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { kartAraligiCoz } from './kartAraligi.js'

test('tek aralık 1-40', () => {
  const s = kartAraligiCoz('1-40')
  assert.equal(s.hata, null)
  assert.equal(s.kartlar.length, 40)
  assert.equal(s.kartlar[0], 1)
  assert.equal(s.kartlar[39], 40)
})

test('aralık ve tek numaralar, virgül ve boşlukla; sıralı, tekrarsız', () => {
  assert.deepEqual(kartAraligiCoz('1-3, 7'), { kartlar: [1, 2, 3, 7], hata: null })
  assert.deepEqual(kartAraligiCoz('50-52, 45  1-2,2 ,3'), { kartlar: [1, 2, 3, 45, 50, 51, 52], hata: null })
  assert.deepEqual(kartAraligiCoz(' 9 '), { kartlar: [9], hata: null })
  assert.deepEqual(kartAraligiCoz('1 - 3'), { kartlar: [1, 2, 3], hata: null }, 'tire çevresinde boşluk')
  assert.deepEqual(kartAraligiCoz('4-4'), { kartlar: [4], hata: null })
  assert.deepEqual(kartAraligiCoz('1–3'), { kartlar: [1, 2, 3], hata: null }, 'uzun tire (–) de aralıktır')
  assert.deepEqual(kartAraligiCoz('98'), { kartlar: [98], hata: null })
})

test('1–98 dışı', () => {
  assert.deepEqual(kartAraligiCoz('0'), { kartlar: [], hata: 'Kart numarası 1–98 arası olmalı' })
  assert.deepEqual(kartAraligiCoz('99'), { kartlar: [], hata: 'Kart numarası 1–98 arası olmalı' })
  assert.deepEqual(kartAraligiCoz('90-100'), { kartlar: [], hata: 'Kart numarası 1–98 arası olmalı' })
})

test('ters aralık', () => {
  assert.deepEqual(kartAraligiCoz('5-3'), { kartlar: [], hata: 'Aralık ters: 5-3' })
})

test('sayı olmayan', () => {
  assert.deepEqual(kartAraligiCoz('a'), { kartlar: [], hata: 'Anlaşılmadı: a' })
  assert.deepEqual(kartAraligiCoz('1, 2x'), { kartlar: [], hata: 'Anlaşılmadı: 2x' })
  assert.deepEqual(kartAraligiCoz('1-'), { kartlar: [], hata: 'Anlaşılmadı: 1-' })
  assert.deepEqual(kartAraligiCoz('1.5'), { kartlar: [], hata: 'Anlaşılmadı: 1.5' })
  assert.deepEqual(kartAraligiCoz('-3'), { kartlar: [], hata: 'Anlaşılmadı: -3' })
})

test('boş giriş', () => {
  assert.deepEqual(kartAraligiCoz(''), { kartlar: [], hata: 'Kart numarası girin' })
  assert.deepEqual(kartAraligiCoz(' , '), { kartlar: [], hata: 'Kart numarası girin' })
  assert.deepEqual(kartAraligiCoz(undefined), { kartlar: [], hata: 'Kart numarası girin' })
})

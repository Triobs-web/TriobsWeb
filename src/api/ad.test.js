import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tamAd, kisaAd, rozetHarfleri } from './ad.js'

test('herkes kendi adıyla görünür (kurum öne geçmez) — iki veri biçiminde de aynı', () => {
  assert.equal(tamAd({ name: 'Can Yılmaz', org: 'Nova Robotik', role: 'founder' }), 'Can Yılmaz')
  assert.equal(tamAd({ ad: 'Can Yılmaz', kurum: 'Nova Robotik', rol: 'founder' }), 'Can Yılmaz')
  assert.equal(tamAd({ ad: 'Kerem Tekin', kurum: '', rol: 'guest' }), 'Kerem Tekin')
  assert.equal(kisaAd({ name: 'Can Yılmaz', org: 'Nova Robotik', role: 'founder' }), 'Can Yılmaz')
  assert.equal(kisaAd({ ad: 'Ayşe Demir', kurum: 'Atlas' }), 'Ayşe Demir')
})

test('kayıtsız kart ve eksik ad', () => {
  assert.equal(kisaAd({ name: 'Kart 14', org: '' }), 'Kart 14')
  assert.equal(tamAd({ ad: 'Kart 14 (kayıtsız)', rol: null }), 'Kart 14 (kayıtsız)')
  assert.equal(tamAd({}), '')
})

test('rozetHarfleri: adın baş harfleri (kurum değil); Türkçe büyük harf; kayıtsız kartta numara', () => {
  assert.equal(rozetHarfleri({ ad: 'Can Yılmaz', kurum: 'Nova Robotik', rol: 'founder' }), 'CY')
  assert.equal(rozetHarfleri({ ad: 'Ayşe Demir', kurum: 'Atlas Ventures' }), 'AD')
  assert.equal(rozetHarfleri({ name: 'ipek ışık öz' }), 'İI')
  assert.equal(rozetHarfleri({ ad: 'Cem' }), 'C')
  assert.equal(rozetHarfleri({ name: 'Kart 14' }), '14')
  assert.equal(rozetHarfleri({ ad: '  ' }), '')
})

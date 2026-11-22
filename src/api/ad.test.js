import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tamAd, kisaAd, rozetHarfleri } from './ad.js'

test('girişimcide kurum öne; yatırımcı/misafirde yalnız ad — iki veri biçiminde de aynı', () => {
  assert.equal(tamAd({ name: 'Can Yılmaz', org: 'Nova Robotik', role: 'founder' }), 'Nova Robotik · Can Yılmaz')
  assert.equal(tamAd({ ad: 'Can Yılmaz', kurum: 'Nova Robotik', rol: 'founder' }), 'Nova Robotik · Can Yılmaz')
  assert.equal(tamAd({ name: 'Ayşe Demir', org: 'Atlas Ventures', role: 'investor' }), 'Ayşe Demir')
  assert.equal(tamAd({ ad: 'Kerem Tekin', kurum: '', rol: 'guest' }), 'Kerem Tekin')
  assert.equal(kisaAd({ name: 'Can Yılmaz', org: 'Nova Robotik', role: 'founder' }), 'Nova Robotik')
  assert.equal(kisaAd({ ad: 'Ayşe Demir', kurum: 'Atlas', rol: 'investor' }), 'Ayşe Demir')
})

test('kurumsuz girişimci ve kayıtsız kart: ad olduğu gibi', () => {
  assert.equal(tamAd({ name: 'Deniz', org: '', role: 'founder' }), 'Deniz')
  assert.equal(kisaAd({ name: 'Kart 14', org: '', role: 'guest' }), 'Kart 14')
  assert.equal(tamAd({ ad: 'Kart 14 (kayıtsız)', rol: null }), 'Kart 14 (kayıtsız)')
})

test('rozetHarfleri: girişimcide kurumun, diğerlerinde adın baş harfleri; Türkçe büyük harf; kayıtsız kartta numara', () => {
  assert.equal(rozetHarfleri({ ad: 'Can Yılmaz', kurum: 'Nova Robotik', rol: 'founder' }), 'NR')
  assert.equal(rozetHarfleri({ ad: 'Ayşe Demir', kurum: 'Atlas Ventures', rol: 'investor' }), 'AD')
  assert.equal(rozetHarfleri({ name: 'ipek ışık öz', role: 'guest' }), 'İI')
  assert.equal(rozetHarfleri({ ad: 'Cem', rol: 'guest' }), 'C')
  assert.equal(rozetHarfleri({ name: 'Kart 14', role: 'guest' }), '14')
  assert.equal(rozetHarfleri({ ad: '  ', rol: 'guest' }), '')
})

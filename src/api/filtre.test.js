// Şirket seçicisinin seçenekleri — JSX içinde değil, saf ve test edilebilir.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { kurumlar } from './filtre.js'

const KISILER = [
  { id: '10', role: 'investor', name: 'Ayşe Demir', org: 'Atlas Ventures', status: 'talking', invPeers: 2 },
  { id: '11', role: 'investor', name: 'Mehmet Kılıç', org: 'Boğaz Capital', status: 'idle', invPeers: 0 },
  { id: '12', role: 'founder', name: 'Cem Erdem', org: 'Nova Robotik', status: 'talking', invPeers: 1 },
  { id: '13', role: 'founder', name: 'İrem Korkmaz', org: 'Peak Enerji', status: 'idle', invPeers: 0 },
  { id: '14', role: 'founder', name: 'Onur Çelik', org: 'Bitki Teknoloji', status: 'away', invPeers: 0 },
  { id: '15', role: 'guest', name: 'Kerem Tekin', org: '', status: 'idle', invPeers: 0 },
]

test('kurumlar: tekrarsız, boşlar yok, Türkçe alfabe sırası', () => {
  assert.deepEqual(kurumlar([...KISILER, { org: 'Atlas Ventures' }, { org: '  ' }, { org: 'Çınar' }]),
    ['Atlas Ventures', 'Bitki Teknoloji', 'Boğaz Capital', 'Çınar', 'Nova Robotik', 'Peak Enerji'])
})

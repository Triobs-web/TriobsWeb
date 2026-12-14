import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  sadelestir, takipOnerileri, takibeEkle, takiptenCikar, takipSatirlari, takipOzeti, takipSuresi, sureBasamagi,
  ONERI_EN_COK, ornekTakip,
} from './takip.js'

const K = [
  { id: 1, name: 'Ayşe Demir', org: 'Kovan Ventures', role: 'investor', status: 'talking', live: 12 },
  { id: 2, name: 'Şükrü Öz', org: 'Rotam', role: 'founder', status: 'talking', live: 12 },
  { id: 3, name: 'Can Işık', org: '', role: 'guest', status: 'idle', live: 0 },
  { id: 4, name: 'Elif Şahin', org: 'Tarlam', role: 'founder', status: 'away', live: 0 },
  { id: 5, name: 'Deniz Acar', org: 'Mavi Melek', role: 'investor', status: 'talking', live: 0.5 },
]
const LIVE = [{ a: 1, b: 2 }, { a: 2, b: 5 }, { a: 7, b: 1 }] // 7: kişisi olmayan kart

test('sadeleştirme: Türkçe harfler ve büyük harf aramayı bozmaz', () => {
  assert.equal(sadelestir('ŞÜKRÜ Işık'), 'sukru isik')
  assert.equal(sadelestir(null), '')
})

test('öneriler: ad ya da kuruma uyan, takipte olmayan kişiler; en çok 6', () => {
  assert.deepEqual(takipOnerileri(K, [], 'sukru').oneriler.map((k) => k.id), [2])
  assert.deepEqual(takipOnerileri(K, [], 'rotam').oneriler.map((k) => k.id), [2]) // kurumdan
  assert.deepEqual(takipOnerileri(K, [], '  ').oneriler, [])
  const cok = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: `Ali ${i}`, org: '' }))
  assert.equal(takipOnerileri(cok, [], 'ali').oneriler.length, ONERI_EN_COK)
})

test('öneriler: uyanların hepsi zaten listedeyse "zaten takipte" denir', () => {
  assert.deepEqual(takipOnerileri(K, [1], 'ayşe'), { oneriler: [], zatenTakipte: true })
  assert.deepEqual(takipOnerileri(K, [1], 'zzz'), { oneriler: [], zatenTakipte: false })
})

test('ekle/çıkar: yeni eklenen başa, tekrar yok', () => {
  assert.deepEqual(takibeEkle([3, 1], 1), [1, 3])
  assert.deepEqual(takibeEkle([3], 2), [2, 3])
  assert.deepEqual(takiptenCikar([1, 2, 3], 2), [1, 3])
})

test('satırlar: kiminle canlı çiftlerden, süre saniye; boşta ve görünmeyen ayrı', () => {
  const s = takipSatirlari(K, LIVE, [2, 3, 4, 99])
  assert.deepEqual(s.map((x) => x.durum), ['grup', 'bosta', 'yok']) // 99: kartı olmayan atlanır
  assert.deepEqual(s[0].kiminle.map((k) => k.id), [1, 5])
  assert.equal(s[0].saniye, 720)
  assert.equal(s[1].saniye, null)
  // kişisi olmayan karttaki (7) eşleşme sayılmaz
  assert.deepEqual(takipSatirlari(K, LIVE, [1])[0].kiminle.map((k) => k.id), [2])
})

test('özet: toplam, grupta, boşta (görünmeyen boşta sayılmaz)', () => {
  assert.deepEqual(takipOzeti(takipSatirlari(K, LIVE, [2, 3, 4])), { toplam: 3, grupta: 1, bosta: 1 })
})

test('süre yazısı ve basamağı', () => {
  assert.equal(takipSuresi(null), '—')
  assert.equal(takipSuresi(41), '41 sn')
  assert.equal(takipSuresi(720), '12 dk')
  assert.equal(takipSuresi(3840), '1 sa 4 dk')
  assert.equal(takipSuresi(3600), '1 sa')
  assert.deepEqual([null, 41, 299, 300, 599, 600, 1199, 1200].map(sureBasamagi), [0, 1, 1, 2, 2, 3, 3, 4])
})

test('örnek liste: her gruptan bir kişi (uzun görüşme önde), sonra boştakiler; görünmeyen ve atanmamış kart yok', () => {
  const kisiler = [
    ...K,
    { id: 6, name: 'Kart 6', org: '', role: 'guest', status: 'idle', live: 0 },
    { id: 8, name: 'Mert Can', org: 'Kule', role: 'investor', status: 'talking', live: 25 },
    { id: 9, name: 'Zeynep Ak', org: 'Nova', role: 'founder', status: 'talking', live: 25 },
    { id: 10, name: 'Ali Er', org: '', role: 'guest', status: 'idle', live: 0 },
  ]
  const canli = [{ a: 1, b: 2 }, { a: 2, b: 5 }, { a: 8, b: 9 }]
  // 8–9 grubu (25 dk) önce, sonra 1–2–5 grubundan bir kişi; boştakiler 3 ve 10; 4 (görünmüyor) ve 6 (Kart 6) hiç
  const secilen = ornekTakip(kisiler, canli, 6)
  assert.deepEqual(secilen.slice(0, 2), [8, 1])
  assert.ok(secilen.includes(3) && secilen.includes(10))
  assert.ok(!secilen.includes(4) && !secilen.includes(6))
  assert.equal(new Set(secilen).size, secilen.length)
  assert.equal(secilen.length, 6) // yer kalınca aynı gruptan başkaları da eklenir
  assert.deepEqual(ornekTakip([], []), [])
})

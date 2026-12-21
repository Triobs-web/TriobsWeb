// Büyük görünümün yakınlaştırma hesapları (0,5×–4×; büyütürken parmak / fare altındaki nokta yerinde kalır).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  YAKINLASTIRMA, olcekSinirla, basamakla, tekerOlcegi, icerikNoktasi, capadanKaydirma, noktayaGoreKaydirma,
  uzaklik, ortaNokta, olcekYazisi,
} from './yakinlastirma.js'

const yakin = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`)

test('ölçek 0,5–4 arasında kalır; geçersiz değer 1 olur', () => {
  assert.deepEqual([YAKINLASTIRMA.enAz, YAKINLASTIRMA.enCok], [0.5, 4])
  assert.equal(olcekSinirla(0.1), 0.5)
  assert.equal(olcekSinirla(9), 4)
  assert.equal(olcekSinirla(1.23456), 1.235)
  assert.equal(olcekSinirla(NaN), 1)
  assert.equal(olcekSinirla(undefined), 1)
})

test('+/− basamakları: bir sonraki / önceki basamak, uçlarda durur', () => {
  assert.equal(basamakla(1, 1), 1.25)
  assert.equal(basamakla(1, -1), 0.75)
  assert.equal(basamakla(1.1, 1), 1.25) // iki parmakla ara bir ölçeğe gelinmişse
  assert.equal(basamakla(1.1, -1), 1)
  assert.equal(basamakla(4, 1), 4)
  assert.equal(basamakla(0.5, -1), 0.5)
})

test('tekerlek: yukarı büyütür, aşağı küçültür; tek olayda sıçramaz; satır/sayfa birimi', () => {
  assert.ok(tekerOlcegi(1, -100) > 1)
  assert.ok(tekerOlcegi(1, 100) < 1)
  assert.equal(tekerOlcegi(1, -100000), tekerOlcegi(1, -120))
  assert.ok(tekerOlcegi(1, -3, 1) > tekerOlcegi(1, -3, 0)) // 3 satır > 3 piksel
  assert.equal(tekerOlcegi(4, -100), 4)
  assert.equal(tekerOlcegi(0.5, 100), 0.5)
})

test('büyütürken nokta yerinde kalır (alan 400 px, nokta 100,50)', () => {
  const alanGenisligi = 400
  const nokta = { x: 100, y: 50 }
  const once = { olcek: 1, kaydirma: { x: 0, y: 0 } }
  const k = noktayaGoreKaydirma({ ...once, yeniOlcek: 2, nokta, alanGenisligi })
  assert.deepEqual(k, { x: 100, y: 50 })
  // Aynı içerik noktası yeni ölçekte de noktanın altında.
  const a = icerikNoktasi({ olcek: 1, kaydirma: once.kaydirma, nokta, alanGenisligi })
  const b = icerikNoktasi({ olcek: 2, kaydirma: k, nokta, alanGenisligi })
  yakin(a.x, b.x)
  yakin(a.y, b.y)
})

test('1\'in altında içerik ortalanır: kaydırma eksiye düşmez, nokta yine yerinde', () => {
  const alanGenisligi = 400
  const nokta = { x: 200, y: 0 }
  const k = noktayaGoreKaydirma({ olcek: 1, yeniOlcek: 0.5, kaydirma: { x: 0, y: 0 }, nokta, alanGenisligi })
  assert.deepEqual(k, { x: 0, y: 0 })
  const ic = icerikNoktasi({ olcek: 0.5, kaydirma: k, nokta, alanGenisligi })
  yakin(ic.x, 200) // alanın ortası içeriğin ortası
})

test('iki parmak: çapa (parmakların ortasındaki içerik noktası) parmakların yeni ortasına gelir', () => {
  const alanGenisligi = 360
  const a0 = { x: 100, y: 200 }
  const b0 = { x: 200, y: 200 }
  const capa = icerikNoktasi({ olcek: 1, kaydirma: { x: 0, y: 40 }, nokta: ortaNokta(a0, b0), alanGenisligi })
  assert.deepEqual(capa, { x: 150, y: 240 })
  // Parmaklar iki kat açıldı ve 30 px sağa kaydı.
  const a1 = { x: 80, y: 200 }
  const b1 = { x: 280, y: 200 }
  const olcek = 1 * (uzaklik(a1, b1) / uzaklik(a0, b0))
  assert.equal(olcek, 2)
  const k = capadanKaydirma({ capa, olcek, nokta: ortaNokta(a1, b1), alanGenisligi })
  assert.deepEqual(k, { x: 120, y: 280 })
})

test('ölçek yazısı Türkçe ondalıkla', () => {
  assert.equal(olcekYazisi(1), '1×')
  assert.equal(olcekYazisi(1.5), '1,5×')
  assert.equal(olcekYazisi(0.75), '0,75×')
  assert.equal(olcekYazisi(2.3456), '2,35×')
})

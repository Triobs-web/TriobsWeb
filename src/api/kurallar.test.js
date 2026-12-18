// Uyarı kuralları (Şevval isteği 2026-10-06): masada kurulur, panoda açılır uyarı. Saf yardımcılar.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GRUPLAR, grupSecimi, grupDegeri, secimMetni, kuralCumlesi, acilacakUyarilar, ILK_ACILISTA_SN } from './kurallar.js'

const KISILER = [
  { kisiId: 'k1', ad: 'Ayşe Demir', rol: 'guest', kurum: 'Atlas' },
  { kisiId: 'k2', ad: 'Cem Erdem', rol: 'founder', kurum: 'Nova Robotik' },
]

test('grup seçenekleri yıldıza göre; sunucunun seçim biçimine çevrilir', () => {
  assert.deepEqual(GRUPLAR.map((g) => [g.deger, g.etiket]), [['herkes', 'Herkes'], ['herkes3', '★3+ kişiler'], ['herkes4', '★4+ kişiler']])
  assert.deepEqual(grupSecimi('herkes4'), { rol: 'herkes', enAzYildiz: 4 })
  assert.deepEqual(grupSecimi('bilinmeyen'), { rol: 'herkes', enAzYildiz: 0 })
})

test('grupDegeri: yıldız eşiğine göre; eski roller ayırt edilmez, eşleşmeyen eşik Herkes', () => {
  assert.equal(grupDegeri({ rol: 'herkes', enAzYildiz: 3 }), 'herkes3')
  assert.equal(grupDegeri({ rol: 'investor', enAzYildiz: 4 }), 'herkes4')
  assert.equal(grupDegeri({ rol: 'founder', enAzYildiz: 0 }), 'herkes')
  assert.equal(grupDegeri({ rol: 'herkes', enAzYildiz: 5 }), 'herkes')
})

test('secimMetni: belirli kişiler kendi adlarıyla; grup yıldızla ya da "herkes"; bilinmeyen kimlik kendisi', () => {
  assert.equal(secimMetni({ kisiler: ['k1', 'k2'] }, KISILER), 'Ayşe Demir, Cem Erdem')
  assert.equal(secimMetni({ kisiler: ['k9'] }, KISILER), 'k9')
  assert.equal(secimMetni({ rol: 'herkes', enAzYildiz: 4 }, KISILER), '★4+ kişiler')
  assert.equal(secimMetni({ rol: 'investor', enAzYildiz: 3 }, KISILER), '★3+ kişiler', 'eski rol adı yazılmaz')
  assert.equal(secimMetni({ rol: 'founder', enAzYildiz: 0 }, KISILER), 'herkes')
  assert.equal(secimMetni({ rol: 'herkes', enAzYildiz: 0 }, KISILER), 'herkes')
})

test('kuralCumlesi: okunur tek cümle', () => {
  const yanYana = { kim: { kisiler: ['k1'] }, kiminle: { kisiler: ['k2'] }, dakika: 0 }
  assert.equal(kuralCumlesi(yanYana, KISILER), 'Ayşe Demir ile Cem Erdem yan yana gelince')
  assert.equal(kuralCumlesi({ ...yanYana, kim: { rol: 'herkes', enAzYildiz: 4 }, kiminle: { rol: 'herkes', enAzYildiz: 0 }, dakika: 5 }, KISILER),
    '★4+ kişiler ile herkes 5 dakikadan uzun birlikte kalınca')
})

test('acilacakUyarilar: yalnız kural uyarıları, görülmemişler, eskiden yeniye; ilk açılışta yalnız son 2 dk', () => {
  const simdi = 10_000
  const alerts = [
    { anahtar: 'a', kind: 'kural', t: simdi - 30 },
    { anahtar: 'b', kind: 'deal', t: simdi - 10 },
    { anahtar: 'c', kind: 'kural', t: simdi - ILK_ACILISTA_SN - 5 },
    { anahtar: 'd', kind: 'kural', t: simdi - 5 },
  ] // sunucudan en yeni üstte gelir (client.js sıralar); burada sıra önemsiz
  const gorulen = new Set(['d'])
  assert.deepEqual(acilacakUyarilar(alerts, gorulen, simdi, { ilk: true }).map((b) => b.anahtar), ['a'])
  assert.deepEqual(acilacakUyarilar(alerts, gorulen, simdi, { ilk: false }).map((b) => b.anahtar), ['c', 'a'])
})

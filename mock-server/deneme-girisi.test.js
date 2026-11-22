// Deneme girişi (mock --giris): /v1 giriş akışı, etkinlik seçimi, panel uçları ve Yönetim yetkileri.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { DENEME_HESAPLARI } from './deneme-girisi.js'

const MOCK = fileURLToPath(new URL('./mock.js', import.meta.url))
const acik = []
function baslat(args) { const c = spawn(process.execPath, [MOCK, ...args], { stdio: ['ignore', 'pipe', 'pipe'] }); acik.push(c); return c }
async function hazir(port) {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`http://localhost:${port}/state`)).ok) return } catch {} await new Promise((c) => setTimeout(c, 50)) }
  throw new Error('açılmadı')
}
after(() => { for (const c of acik) c.kill() })

const B = 'http://localhost:8171'
const gonder = (yol, govde, jeton, yontem = 'POST') => fetch(`${B}${yol}`, {
  method: yontem,
  headers: { 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) },
  body: govde === undefined ? undefined : JSON.stringify(govde),
})
const al = (yol, jeton) => fetch(`${B}${yol}`, { headers: jeton ? { Authorization: `Bearer ${jeton}` } : {} })
async function gir(eposta, sifre = 'deneme123') {
  const y = await gonder('/v1/auth/login', { eposta, sifre })
  assert.equal(y.status, 200)
  return y.json()
}

test('--giris: hesaplarla giriş, yanlış şifre 401, me ve etkinlikler', async () => {
  baslat(['--port=8171', '--kisi=10', '--kopma=0', '--giris'])
  await hazir(8171)

  const yanlis = await gonder('/v1/auth/login', { eposta: 'deneme@lumeet.app', sifre: 'yanlis' })
  assert.equal(yanlis.status, 401)
  assert.equal((await yanlis.json()).hata.kod, 'giris_hatali')

  for (const h of DENEME_HESAPLARI) {
    const y = await gonder('/v1/auth/login', { eposta: h.eposta, sifre: h.sifre })
    assert.equal(y.status, 200, h.eposta)
    const c = await y.json()
    assert.equal(c.kullanici.rol, h.rol)
    assert.equal(c.kullanici.sifre, undefined) // şifre dışarı çıkmaz
    assert.ok(c.erisim && c.yenileme && c.erisimBitis > Date.now() / 1000)
  }

  const o = await gir('deneme@lumeet.app')
  const ben = await (await al('/v1/me', o.erisim)).json()
  assert.equal(ben.rol, 'organizator')
  assert.equal(ben.orgAd, 'Deneme Organizasyonu')
  assert.equal(ben.sifreDegistirmeli, false)
  const liste = await (await al('/v1/etkinlikler', o.erisim)).json()
  assert.deepEqual(liste.map((e) => e.durum).sort(), ['bitti', 'gelecek', 'suruyor'])
  assert.equal((await al('/v1/me')).status, 401)
})

test('--giris: panel uçları etkinlik adresinden, jetonla; jetonsuz 401, bilinmeyen etkinlik 404', async () => {
  const o = await gir('deneme@lumeet.app')
  const kok = '/v1/etkinlikler/e-canli'
  assert.equal((await al(`${kok}/state`)).status, 401)
  assert.equal((await al('/v1/etkinlikler/yok/state', o.erisim)).status, 404)
  const durum = await (await al(`${kok}/state?grafik=0`, o.erisim)).json()
  assert.ok(Array.isArray(durum.people) && durum.people.length > 0)
  assert.deepEqual(durum.history, {})
  assert.ok(Array.isArray(await (await al(`${kok}/api/people`, o.erisim)).json()))
  assert.equal((await gonder(`${kok}/control`, { cmd: 'threshold', value: -70 }, o.erisim)).status, 200)
  // Akış: ilk olay hemen gelir.
  const akis = await al(`${kok}/events`, o.erisim)
  assert.equal(akis.headers.get('content-type'), 'text/event-stream')
  const okur = akis.body.getReader()
  assert.match(new TextDecoder().decode((await okur.read()).value), /^data: \{/)
  await okur.cancel()
})

test('--giris: yenileme jetonu döner (eskisi iptal), çıkıştan sonra yenilenmez', async () => {
  const o = await gir('deneme@lumeet.app')
  const y1 = await gonder('/v1/auth/refresh', { yenileme: o.yenileme })
  assert.equal(y1.status, 200)
  const yeni = await y1.json()
  assert.notEqual(yeni.yenileme, o.yenileme)
  assert.equal((await gonder('/v1/auth/refresh', { yenileme: o.yenileme })).status, 401)
  assert.equal((await gonder('/v1/auth/logout', { yenileme: yeni.yenileme })).status, 200)
  assert.equal((await gonder('/v1/auth/refresh', { yenileme: yeni.yenileme })).status, 401)
})

test('--giris: geçici şifreli hesap şifre değiştirmeden başka uca giremez', async () => {
  const o = await gir('yeni@lumeet.app', 'gecici123')
  assert.equal(o.sifreDegistirmeli, true)
  assert.equal((await al('/v1/me', o.erisim)).status, 200)
  assert.equal((await al('/v1/etkinlikler', o.erisim)).status, 403)
  assert.equal((await gonder('/v1/auth/sifre-degistir', { eski: 'yanlis', yeni: 'yenisifre1' }, o.erisim)).status, 400)
  const d = await gonder('/v1/auth/sifre-degistir', { eski: 'gecici123', yeni: 'yenisifre1' }, o.erisim)
  assert.equal(d.status, 200)
  const yeni = await d.json()
  assert.equal((await al('/v1/etkinlikler', o.erisim)).status, 401) // eski oturum kapandı
  assert.equal((await al('/v1/etkinlikler', yeni.erisim)).status, 200)
  assert.equal((await gir('yeni@lumeet.app', 'yenisifre1')).sifreDegistirmeli, false)
})

test('--giris: Yönetim — görevli giremez, organizatör görevli açar, envanter yalnız admin', async () => {
  const gorevli = await gir('gorevli@lumeet.app')
  assert.equal((await al('/v1/kullanicilar', gorevli.erisim)).status, 403)

  const org = await gir('deneme@lumeet.app')
  assert.equal((await al('/v1/kartlar', org.erisim)).status, 403)
  const acilan = await gonder('/v1/kullanicilar', { ad: 'Ece', eposta: 'ece@lumeet.app', rol: 'gorevli' }, org.erisim)
  assert.equal(acilan.status, 201)
  const { kullanici, geciciSifre } = await acilan.json()
  assert.equal((await gir('ece@lumeet.app', geciciSifre)).sifreDegistirmeli, true)
  assert.equal((await gonder('/v1/kullanicilar', { ad: 'Ece', eposta: 'ece@lumeet.app', rol: 'gorevli' }, org.erisim)).status, 409)
  assert.equal((await gonder(`/v1/kullanicilar/${kullanici.id}`, undefined, org.erisim, 'DELETE')).status, 204)

  const kartlar = await (await al('/v1/etkinlikler/e-canli/kartlar', org.erisim)).json()
  assert.equal(kartlar.length, 25)
  assert.equal((await gonder('/v1/etkinlikler/e-canli/kartlar', { kartlar: [99] }, org.erisim)).status, 404)
  assert.equal((await gonder('/v1/etkinlikler/e-gelecek/bitir', undefined, org.erisim)).status, 409)

  const admin = await gir('admin@lumeet.app')
  assert.equal((await (await al('/v1/kartlar', admin.erisim)).json()).length, 40)
  assert.equal((await (await al('/v1/organizasyonlar', admin.erisim)).json())[0].id, 'o1')
})

test('--giris yokken /v1 uçları kapalı (giriş taklidi yalnız istenince)', async () => {
  baslat(['--port=8172', '--kisi=5', '--kopma=0'])
  await hazir(8172)
  const y = await fetch('http://localhost:8172/v1/auth/login', { method: 'POST', body: '{}' })
  assert.doesNotMatch(await y.text(), /erisim/)
})

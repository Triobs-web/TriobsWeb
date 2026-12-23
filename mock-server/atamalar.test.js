// GET /api/assignments: atama geçmişi (gerçek sunucunun biçimi) — Kart Ver'in Excel listesi veriliş saatini buradan okur.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const MOCK = fileURLToPath(new URL('./mock.js', import.meta.url))
const PORT = 8131
const B = `http://localhost:${PORT}`
const cocuk = spawn(process.execPath, [MOCK, `--port=${PORT}`, '--kisi=5', '--tohum=3'], { stdio: ['ignore', 'pipe', 'pipe'] })
after(() => cocuk.kill())

async function hazir() {
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`${B}/state`)).ok) return } catch {} await new Promise((c) => setTimeout(c, 50)) }
  throw new Error('açılmadı')
}
const getj = async (u) => (await fetch(u)).json()
const post = (u, body) => fetch(u, { method: 'POST', body: JSON.stringify(body) })

test('başlangıç kadrosunun kartları "ata" olarak geçmişte', async () => {
  await hazir()
  const gecmis = await getj(`${B}/api/assignments`)
  const kisiler = await getj(`${B}/api/people`)
  const kartli = kisiler.filter((k) => k.atananKart)
  assert.ok(kartli.length >= 5)
  for (const k of kartli) assert.ok(gecmis.some((o) => o.kisiId === k.kisiId && o.kart === k.atananKart && o.islem === 'ata'))
  for (const o of gecmis) assert.deepEqual(Object.keys(o).sort(), ['islem', 'kart', 'kisiId', 't'])
})

test('kart verme ve iade geçmişe eklenir; aynı kart aynı kişiye ikinci kez yazılmaz', async () => {
  const yeni = await (await post(`${B}/api/people`, { ad: 'Geçmiş Deneme' })).json()
  const once = (await getj(`${B}/api/assignments`)).length
  assert.equal((await post(`${B}/api/assign`, { kisiId: yeni.kisiId, kart: '42' })).status, 200)
  assert.equal((await post(`${B}/api/assign`, { kisiId: yeni.kisiId, kart: '42' })).status, 200)
  assert.equal((await post(`${B}/api/unassign`, { kart: '42' })).status, 200)
  const son = (await getj(`${B}/api/assignments`)).slice(once)
  assert.deepEqual(son.map((o) => [o.kisiId, o.kart, o.islem]), [[yeni.kisiId, '42', 'ata'], [yeni.kisiId, '42', 'iade']])
  assert.ok(son[0].t <= son[1].t && son[0].t > 1.7e9)
})

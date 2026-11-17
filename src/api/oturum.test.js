// api/oturum.js — yaka kartı API'sinin oturumu (spec §10): giriş, jeton yenileme, yetki başlığı.
// Erişim jetonu yalnız bellekte; yenileme jetonu localStorage['yk.oturum']'da ve her yenilemede
// döner (eskisi iptal) — sekmeler aynı depoyu paylaştığı için her yenileme depodan okur.
// VITE_API_KOK yokken (eski pano.py/mock yolu) hiçbir şey eklenmez.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {
  apiKoku, apiModuMu, kokNormalle, yetkiBasligi, girisYap, sifreDegistir, yenile, cikisYap, kullanici,
  oturumDinle, yetkiliFetch, _testIcin,
} from './oturum.js'

/** Map tabanlı sahte localStorage. */
function sahteDepo() {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)) },
    removeItem: (k) => { m.delete(k) },
    clear: () => m.clear(),
  }
}

/** Sahte API: /v1/auth/login|refresh|logout|sifre-degistir ve jeton isteyen GET /veri. */
async function apiSunucusu({ erisimSn = 900, yenilemeGecikmesiMs = 0 } = {}) {
  const k = {
    sira: [], yenilemeGovdeleri: [], veriBasliklari: [], cikisGovdeleri: [],
    gecerliErisim: new Set(), gecerliYenileme: new Set(), n: 0,
    yenilemeKancasi: null, yenilemeKodu: null,
  }
  const jetonVer = () => {
    k.n++
    const erisim = `E${k.n}`, yenileme = `Y${k.n}`
    k.gecerliErisim.add(erisim); k.gecerliYenileme.add(yenileme)
    return { erisim, yenileme, erisimBitis: Math.floor(Date.now() / 1000) + erisimSn }
  }
  const json = (y, kod, govde) => { y.writeHead(kod, { 'Content-Type': 'application/json' }); y.end(JSON.stringify(govde)) }
  const sunucu = http.createServer((i, y) => {
    let ham = ''
    i.on('data', (p) => { ham += p })
    i.on('end', async () => {
      const govde = ham ? JSON.parse(ham) : null
      k.sira.push(i.url)
      if (i.url === '/v1/auth/login') {
        if (govde.sifre !== 'dogru-sifre') return json(y, 401, { hata: { kod: 'giris_hatali', mesaj: 'E-posta ya da şifre hatalı' } })
        return json(y, 200, { ...jetonVer(), sifreDegistirmeli: true,
          kullanici: { id: 'u1', ad: 'Ada', eposta: govde.eposta, rol: 'organizator', orgId: 'o1' } })
      }
      if (i.url === '/v1/auth/refresh') {
        k.yenilemeGovdeleri.push(govde.yenileme)
        if (k.yenilemeAsili) return // cevap hiç gelmez (asılı bağlantı)
        k.yenilemeKancasi?.(govde.yenileme)
        if (yenilemeGecikmesiMs) await new Promise((c) => setTimeout(c, yenilemeGecikmesiMs))
        if (k.yenilemeKodu === 429) { y.writeHead(429, { 'Retry-After': '7', 'Content-Type': 'application/json' }); y.end('{"hata":{"kod":"cok_istek","mesaj":"…"}}'); return }
        if (!k.gecerliYenileme.delete(govde.yenileme)) return json(y, 401, { hata: { kod: 'oturum_gecersiz', mesaj: '…' } })
        return json(y, 200, jetonVer())
      }
      if (i.url === '/v1/auth/logout') { k.cikisGovdeleri.push(govde); y.writeHead(204); y.end(); return }
      if (i.url === '/v1/auth/sifre-degistir') {
        if (!k.gecerliErisim.has((i.headers.authorization ?? '').slice(7))) return json(y, 401, { hata: { kod: 'oturum_gecersiz', mesaj: '…' } })
        if (govde.eski !== 'dogru-sifre') return json(y, 400, { hata: { kod: 'sifre_hatali', mesaj: 'Mevcut şifre hatalı' } })
        k.gecerliYenileme.clear()
        return json(y, 200, jetonVer())
      }
      if (i.url === '/veri') {
        k.veriBasliklari.push(i.headers.authorization ?? null)
        if (!k.gecerliErisim.has((i.headers.authorization ?? '').slice(7))) return json(y, 401, { ok: false, hata: 'oturum' })
        return json(y, 200, { ok: true })
      }
      y.writeHead(404); y.end()
    })
  })
  await new Promise((c) => sunucu.listen(0, c))
  const adres = `http://localhost:${sunucu.address().port}`
  return { k, adres, kapat: () => { sunucu.closeAllConnections(); sunucu.close() } }
}

let depo
beforeEach(() => {
  depo = sahteDepo()
  globalThis.localStorage = depo
  _testIcin.sifirla()
})

const oturumOku = () => JSON.parse(depo.getItem('yk.oturum'))
function olaylar() {
  const liste = []
  oturumDinle((o) => liste.push(o))
  return liste
}

test('VITE_API_KOK yokken: apiKoku null, API modu kapalı', () => {
  assert.equal(apiKoku(), null)
  assert.equal(apiModuMu(), false)
})

test('kokNormalle: tanımsız → null (eski yol); boş → aynı kaynak; sondaki / ve /v1 atılır (tek /v1)', () => {
  assert.equal(kokNormalle(undefined), null)
  assert.equal(kokNormalle(null), null)
  assert.equal(kokNormalle(''), '')
  assert.equal(kokNormalle('/'), '')
  assert.equal(kokNormalle('/v1'), '')
  assert.equal(kokNormalle('/v1/'), '')
  assert.equal(kokNormalle('http://localhost:5173'), 'http://localhost:5173')
  assert.equal(kokNormalle('http://localhost:5173/'), 'http://localhost:5173')
  assert.equal(kokNormalle('https://api.x.com/v1'), 'https://api.x.com')
  assert.equal(kokNormalle('https://api.x.com/v1/'), 'https://api.x.com')
  assert.equal(kokNormalle('https://api.x.com/v10'), 'https://api.x.com/v10', 'yalnız tam /v1 parçası atılır')
})

test('VITE_API_KOK boş (aynı kaynak, üretim Caddy arkası): API modu açık, giriş /v1/auth/login\'e gider', async () => {
  const cagrilar = []
  const asil = globalThis.fetch
  globalThis.fetch = async (url) => { cagrilar.push(url); return new Response('{"hata":{"kod":"x","mesaj":"m"}}', { status: 401 }) }
  try {
    for (const kok of ['', '/v1', '/v1/']) {
      _testIcin.kokAyarla(kok)
      assert.equal(apiKoku(), '')
      assert.equal(apiModuMu(), true)
      await assert.rejects(girisYap({ eposta: 'a@b.c', sifre: 'x' }))
    }
    _testIcin.kokAyarla('https://api.x.com/v1')
    await assert.rejects(girisYap({ eposta: 'a@b.c', sifre: 'x' }))
  } finally {
    globalThis.fetch = asil
    _testIcin.kokAyarla(undefined)
  }
  assert.deepEqual(cagrilar, ['/v1/auth/login', '/v1/auth/login', '/v1/auth/login', 'https://api.x.com/v1/auth/login'])
  assert.equal(apiKoku(), null, 'ortüsüz (VITE_API_KOK tanımsız): eski yol')
})

test('yetkiliFetch: jeton yokken başlık yok (bugünkü çağrı bayt bayt aynı)', async () => {
  const cagrilar = []
  const sahteFetch = async (...a) => { cagrilar.push(a); return new Response('{}', { status: 401 }) }
  const secenek = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
  assert.deepEqual(yetkiBasligi(), {})
  await yetkiliFetch('/state', undefined, sahteFetch)
  await yetkiliFetch('/control', secenek, sahteFetch)
  assert.deepEqual(cagrilar[0], ['/state'], 'ikinci argüman eklenmez')
  assert.equal(cagrilar[1][1], secenek, 'seçenek nesnesi olduğu gibi gider')
  assert.deepEqual(secenek.headers, { 'Content-Type': 'application/json' })
  assert.equal(cagrilar.length, 2, '401 olsa da jeton yokken yenileme/yeniden deneme yok')
})

test('girisYap sifreDegistirmeli\'yi döndürür, yenileme localStorage\'a (sahte depo), erişim yalnız bellekte', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres + '/')
  assert.equal(apiKoku(), s.adres, 'sondaki / atılır')
  assert.equal(apiModuMu(), true)
  const o = olaylar()
  const sonuc = await girisYap({ eposta: 'ada@ornek.com', sifre: 'dogru-sifre' })
  assert.equal(sonuc.sifreDegistirmeli, true)
  assert.equal(sonuc.kullanici.id, 'u1')
  assert.deepEqual(oturumOku(), { yenileme: 'Y1', kullanici: sonuc.kullanici })
  assert.ok(!depo.getItem('yk.oturum').includes('E1'), 'erişim jetonu depoya yazılmaz')
  assert.deepEqual(yetkiBasligi(), { Authorization: 'Bearer E1' })
  assert.equal(kullanici().ad, 'Ada')
  assert.deepEqual(o, ['acik'])
  await assert.rejects(girisYap({ eposta: 'ada@ornek.com', sifre: 'yanlis' }),
    (e) => e.durum === 401 && e.message === 'E-posta ya da şifre hatalı')
  s.kapat()
})

test('başlık her çağrıda güncel jetondan', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  await yetkiliFetch(s.adres + '/veri')
  assert.equal(await yenile(), true)
  await yetkiliFetch(s.adres + '/veri', { headers: { Accept: 'application/json' } })
  assert.deepEqual(s.k.veriBasliklari, ['Bearer E1', 'Bearer E2'])
  s.kapat()
})

test('401 → bir kez yenile, yeniden dene, başarı', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  s.k.gecerliErisim.clear() // erişim jetonu sunucuda geçersiz oldu
  const y = await yetkiliFetch(s.adres + '/veri')
  assert.equal(y.status, 200)
  assert.deepEqual(s.k.yenilemeGovdeleri, ['Y1'])
  assert.deepEqual(s.k.veriBasliklari, ['Bearer E1', 'Bearer E2'])
  assert.equal(oturumOku().yenileme, 'Y2', 'dönen yenileme jetonu depoya yazılır')
  s.kapat()
})

test('yenileme de 401 → \'bitti\' dinleyicisi bir kez, sonsuz döngü yok', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  depo.setItem('yk.etkinlik', JSON.stringify({ kullaniciId: 'u1', etkinlikId: 'e1' }))
  const o = olaylar()
  s.k.gecerliErisim.clear(); s.k.gecerliYenileme.clear()
  const y = await yetkiliFetch(s.adres + '/veri')
  assert.equal(y.status, 401)
  const y2 = await yetkiliFetch(s.adres + '/veri')
  assert.equal(y2.status, 401)
  assert.deepEqual(o, ['bitti'])
  assert.deepEqual(s.k.yenilemeGovdeleri, ['Y1'], 'tek yenileme denemesi')
  assert.equal(s.k.veriBasliklari.length, 2, 'her çağrıda tek istek, yeniden deneme yok')
  assert.equal(s.k.veriBasliklari[1], null, 'oturum bitince başlık yok')
  assert.equal(depo.getItem('yk.oturum'), null)
  assert.equal(depo.getItem('yk.etkinlik'), null)
  assert.equal(kullanici(), null)
  s.kapat()
})

test('eşzamanlı iki 401 tek yenileme isteği', async () => {
  const s = await apiSunucusu({ yenilemeGecikmesiMs: 80 })
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  s.k.gecerliErisim.clear()
  const [a, b] = await Promise.all([yetkiliFetch(s.adres + '/veri'), yetkiliFetch(s.adres + '/veri')])
  assert.equal(a.status, 200); assert.equal(b.status, 200)
  assert.deepEqual(s.k.yenilemeGovdeleri, ['Y1'])
  s.kapat()
})

test('yenile depodaki güncel jetonu yollar (önbellek değil)', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  s.k.gecerliYenileme.add('Y-diger')
  depo.setItem('yk.oturum', JSON.stringify({ ...oturumOku(), yenileme: 'Y-diger' }))
  assert.equal(await yenile(), true)
  assert.deepEqual(s.k.yenilemeGovdeleri, ['Y-diger'])
  s.kapat()
})

test('başka sekme jetonu değiştirdi → ilk yenileme 401, depodaki yeni jetonla tekrar, \'bitti\' yok', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  const o = olaylar()
  // Y1 sunucuya giderken öbür sekme onu döndürmüş ve Y-diger'i depoya yazmış olsun.
  s.k.yenilemeKancasi = (jeton) => {
    if (jeton !== 'Y1') return
    s.k.gecerliYenileme.delete('Y1'); s.k.gecerliYenileme.add('Y-diger')
    depo.setItem('yk.oturum', JSON.stringify({ ...oturumOku(), yenileme: 'Y-diger' }))
  }
  assert.equal(await yenile(), true)
  assert.deepEqual(s.k.yenilemeGovdeleri, ['Y1', 'Y-diger'])
  assert.deepEqual(o, [])
  assert.equal(oturumOku().yenileme, 'Y2')
  s.kapat()
})

test('erisimBitis yakınsa istekten önce yenilenir', async () => {
  const s = await apiSunucusu({ erisimSn: 10 })
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  const y = await yetkiliFetch(s.adres + '/veri')
  assert.equal(y.status, 200)
  assert.deepEqual(s.k.sira, ['/v1/auth/login', '/v1/auth/refresh', '/veri'])
  assert.deepEqual(s.k.veriBasliklari, ['Bearer E2'])
  s.kapat()
})

test('sayfa yenilenince (erişim bellekte yok, yenileme depoda) ilk istekten önce yenilenir', async () => {
  const s = await apiSunucusu()
  s.k.gecerliYenileme.add('Y0')
  depo.setItem('yk.oturum', JSON.stringify({ yenileme: 'Y0', kullanici: { id: 'u1', ad: 'Ada' } }))
  _testIcin.sifirla() // modül yeniden yüklendi: depodan okur
  _testIcin.kokAyarla(s.adres)
  assert.equal(kullanici().ad, 'Ada')
  const y = await yetkiliFetch(s.adres + '/veri')
  assert.equal(y.status, 200)
  assert.deepEqual(s.k.veriBasliklari, ['Bearer E1'])
  s.kapat()
})

test('yenileme 429 → giriş ekranına düşürmez: \'bitti\' yok, oturum depoda kalır, istek geçici hata atar', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  const o = olaylar()
  s.k.gecerliErisim.clear(); s.k.yenilemeKodu = 429
  await assert.rejects(yetkiliFetch(s.adres + '/veri'), (e) => e.gecici === true && e.bekleSn === 7)
  assert.equal(await yenile(), false, 'Retry-After dolmadan sunucuya yeniden gidilmez')
  assert.deepEqual(s.k.yenilemeGovdeleri, ['Y1'])
  assert.deepEqual(o, [])
  assert.equal(oturumOku().yenileme, 'Y1')
  s.kapat()
})

test('sifreDegistir: dönen yeni jetonlar saklanır; yanlış eski şifre mesajla hata', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  await assert.rejects(sifreDegistir('yanlis', 'yeni-uzun-sifre'), (e) => e.durum === 400 && e.message === 'Mevcut şifre hatalı')
  await sifreDegistir('dogru-sifre', 'yeni-uzun-sifre')
  assert.equal(oturumOku().yenileme, 'Y2')
  assert.deepEqual(yetkiBasligi(), { Authorization: 'Bearer E2' })
  s.kapat()
})

test('cikisYap yk.etkinlik\'i siler, sunucuda oturumu kapatır, \'bitti\' bildirir', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  depo.setItem('yk.etkinlik', JSON.stringify({ kullaniciId: 'u1', etkinlikId: 'e1' }))
  const o = olaylar()
  await cikisYap()
  assert.deepEqual(s.k.cikisGovdeleri, [{ yenileme: 'Y1' }])
  assert.equal(depo.getItem('yk.oturum'), null)
  assert.equal(depo.getItem('yk.etkinlik'), null)
  assert.deepEqual(yetkiBasligi(), {})
  assert.deepEqual(o, ['bitti'])
  s.kapat()
})

test('storage olayı: başka sekmede çıkış → \'bitti\'; başka sekmede giriş → kullanıcı güncellenir, \'acik\'', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  const o = olaylar()
  depo.removeItem('yk.oturum')
  _testIcin.depoOlayi({ key: 'yk.oturum', newValue: null })
  assert.deepEqual(o, ['bitti'])
  assert.deepEqual(yetkiBasligi(), {})
  const yeni = JSON.stringify({ yenileme: 'Y9', kullanici: { id: 'u2', ad: 'Bora' } })
  depo.setItem('yk.oturum', yeni)
  _testIcin.depoOlayi({ key: 'yk.oturum', newValue: yeni })
  assert.equal(kullanici().ad, 'Bora')
  assert.deepEqual(o, ['bitti', 'acik'])
  s.kapat()
})

test('dinleyici bırakılınca çağrılmaz', async () => {
  const s = await apiSunucusu()
  _testIcin.kokAyarla(s.adres)
  const liste = []
  const birak = oturumDinle((x) => liste.push(x))
  birak()
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  assert.deepEqual(liste, [])
  s.kapat()
})

test('yenileme asılı kalırsa zaman aşımı geçici sayılır: \'bitti\' yok, kilit bırakılır', async () => {
  const s = await apiSunucusu()
  s.k.gecerliYenileme.add('Y0')
  depo.setItem('yk.oturum', JSON.stringify({ yenileme: 'Y0', kullanici: { id: 'u1' } }))
  _testIcin.sifirla()
  _testIcin.kokAyarla(s.adres)
  _testIcin.zamanAsimiAyarla(100)
  const o = olaylar()
  s.k.yenilemeAsili = true
  const bas = Date.now()
  await assert.rejects(yetkiliFetch(s.adres + '/veri'), (e) => e.gecici === true)
  assert.ok(Date.now() - bas < 1000, 'zaman aşımıyla kesilmeli')
  assert.deepEqual(o, [])
  assert.equal(oturumOku().yenileme, 'Y0')
  s.k.yenilemeAsili = false
  assert.equal(await yenile(), true, 'kilit bırakıldı, sonraki yenileme çalışır')
  s.kapat()
})

test('cikisYap uçuştaki yenilemeyi bekler: çıkış geri alınmaz, yeni jetonun oturumu kapatılır', async () => {
  const s = await apiSunucusu({ yenilemeGecikmesiMs: 80 })
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  const o = olaylar()
  const yenileme = yenile()
  await cikisYap()
  assert.equal(await yenileme, true)
  assert.deepEqual(s.k.cikisGovdeleri, [{ yenileme: 'Y2' }])
  assert.equal(depo.getItem('yk.oturum'), null)
  assert.deepEqual(yetkiBasligi(), {})
  assert.equal(kullanici(), null)
  assert.deepEqual(o, ['bitti'])
  s.kapat()
})

test('yenileme sürerken başka sekmede çıkış → sonuç atılır, \'acik\' yok, yeni jetonun oturumu kapatılır', async () => {
  const s = await apiSunucusu({ yenilemeGecikmesiMs: 80 })
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'a@b.c', sifre: 'dogru-sifre' })
  const o = olaylar()
  const yenileme = yenile()
  await new Promise((c) => setTimeout(c, 20))
  depo.removeItem('yk.oturum')
  _testIcin.depoOlayi({ key: 'yk.oturum', newValue: null })
  assert.equal(await yenileme, false)
  const sinir = Date.now() + 1000
  while (s.k.cikisGovdeleri.length === 0 && Date.now() < sinir) await new Promise((c) => setTimeout(c, 5))
  assert.deepEqual(s.k.cikisGovdeleri, [{ yenileme: 'Y2' }])
  assert.equal(depo.getItem('yk.oturum'), null)
  assert.deepEqual(yetkiBasligi(), {})
  assert.deepEqual(o, ['bitti'])
  s.kapat()
})

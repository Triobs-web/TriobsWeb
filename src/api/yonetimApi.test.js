// api/yonetimApi.js — Yönetim sayfasının API istemcisi (spec §8, §10-8). Sahte /v1 sunucusuyla:
// yetki başlığı, hata biçimi {"hata":{"kod","mesaj"}} → Error(.kod, .mesaj), geçici şifre cevabı.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { girisYap, _testIcin } from './oturum.js'
import { YonetimApi, hataMetni, isoDenDuvar, duvardanIso, etkinlikGovdesi } from './yonetimApi.js'

function sahteDepo() {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)) },
    removeItem: (k) => { m.delete(k) },
  }
}

async function sahteApi() {
  const k = { istekler: [] }
  const json = (y, kod, govde) => { y.writeHead(kod, { 'Content-Type': 'application/json' }); y.end(JSON.stringify(govde)) }
  const sunucu = http.createServer((i, y) => {
    let ham = ''
    i.on('data', (p) => { ham += p })
    i.on('end', () => {
      const govde = ham ? JSON.parse(ham) : null
      if (i.url === '/v1/auth/login') {
        return json(y, 200, { erisim: 'E1', yenileme: 'Y1', erisimBitis: Math.floor(Date.now() / 1000) + 900,
          sifreDegistirmeli: false, kullanici: { id: 'u1', ad: 'Ada', eposta: 'ada@ornek.com', rol: 'organizator', orgId: 'o1' } })
      }
      k.istekler.push({ yontem: i.method, url: i.url, yetki: i.headers.authorization ?? null, govde })
      if (i.method === 'POST' && i.url === '/v1/kullanicilar') {
        return json(y, 201, { kullanici: { id: 'g1', ad: govde.ad, eposta: govde.eposta, rol: govde.rol, orgId: 'o1',
          askida: false, sifreDegistirmeli: true }, geciciSifre: 'gecici-123456' })
      }
      if (i.method === 'POST' && i.url === '/v1/kullanicilar/g1/sifre-sifirla') return json(y, 200, { geciciSifre: 'yeni-654321' })
      if (i.method === 'POST' && i.url === '/v1/etkinlikler/e1/kartlar') {
        return json(y, 409, { hata: { kod: 'kart_baska_etkinlikte', mesaj: 'Kart 7 aynı saatlerde başka bir etkinlikte' } })
      }
      if (i.method === 'GET' && i.url === '/v1/kullanicilar') {
        return json(y, 200, [{ id: 'g1', rol: 'gorevli' }, { id: 'o9', rol: 'organizator' }])
      }
      if (i.method === 'GET' && i.url === '/v1/kullanicilar?orgId=o2') {
        return json(y, 200, [{ id: 'g2', rol: 'gorevli' }, { id: 'o2u', rol: 'organizator' }])
      }
      if (i.method === 'DELETE' && i.url === '/v1/kullanicilar/g1') { y.writeHead(204); y.end(); return }
      if (i.method === 'POST' && i.url === '/v1/etkinlikler/e1/bitir') return json(y, 409, { hata: { kod: 'etkinlik_baslamadi', mesaj: 'Etkinlik henüz başlamadı' } })
      if (i.url === '/v1/bozuk') { y.writeHead(502); y.end('<html>bad gateway</html>'); return }
      y.writeHead(404); y.end()
    })
  })
  await new Promise((c) => sunucu.listen(0, c))
  const adres = `http://localhost:${sunucu.address().port}`
  return { k, adres, kapat: () => { sunucu.closeAllConnections(); sunucu.close() } }
}

let s
beforeEach(async () => {
  globalThis.localStorage = sahteDepo()
  _testIcin.sifirla()
  s = await sahteApi()
  _testIcin.kokAyarla(s.adres)
  await girisYap({ eposta: 'ada@ornek.com', sifre: 'x' })
})
afterEach(() => s.kapat())

test('gorevliAc geciciSifre döner; rol gorevli gider; Authorization başlığı gider', async () => {
  const api = new YonetimApi()
  const sonuc = await api.gorevliAc({ ad: 'Bora', eposta: 'bora@ornek.com' })
  assert.equal(sonuc.geciciSifre, 'gecici-123456')
  assert.equal(sonuc.kullanici.id, 'g1')
  const ist = s.k.istekler.at(-1)
  assert.equal(ist.yetki, 'Bearer E1')
  assert.deepEqual(ist.govde, { ad: 'Bora', eposta: 'bora@ornek.com', rol: 'gorevli' })
})

test('sifreSifirla geciciSifre döner', async () => {
  assert.deepEqual(await new YonetimApi().sifreSifirla('g1'), { geciciSifre: 'yeni-654321' })
})

test('409 → Error .kod kart_baska_etkinlikte ve sunucunun .mesaj\'ı', async () => {
  const api = new YonetimApi()
  await assert.rejects(api.kartAyir('e1', [7, 8]), (h) => {
    assert.equal(h.kod, 'kart_baska_etkinlikte')
    assert.equal(h.mesaj, 'Kart 7 aynı saatlerde başka bir etkinlikte')
    assert.equal(h.durum, 409)
    return true
  })
  assert.deepEqual(s.k.istekler.at(-1).govde, { kartlar: [7, 8] })
  assert.equal(s.k.istekler.at(-1).yetki, 'Bearer E1')
})

test('gorevliler yalnız görevlileri, organizatorler yalnız organizatörleri döndürür; orgId sorguya', async () => {
  const api = new YonetimApi()
  assert.deepEqual((await api.gorevliler()).map((u) => u.id), ['g1'])
  assert.deepEqual((await api.gorevliler('o2')).map((u) => u.id), ['g2'])
  assert.deepEqual((await api.organizatorler('o2')).map((u) => u.id), ['o2u'])
})

test('204 cevabı (sil) hata vermez; JSON olmayan hata gövdesi .durum ile', async () => {
  const api = new YonetimApi()
  assert.equal(await api.kullaniciSil('g1'), null)
  await assert.rejects(api._istek('GET', '/v1/bozuk'), (h) => h.durum === 502 && h.kod === undefined)
})

test('hataMetni: kod → Türkçe metin', () => {
  const h = (kod, mesaj, durum = 409) => Object.assign(new Error(mesaj), { kod, mesaj, durum })
  assert.equal(hataMetni(h('kart_baska_etkinlikte', 'Kart 7 aynı saatlerde başka bir etkinlikte'), 'ayir'),
    'Kart 7 aynı saatlerde başka bir etkinlikte. Hiçbir değişiklik yapılmadı; kartı o etkinlikten çıkarın ya da başka kart seçin.')
  assert.equal(hataMetni(h('kart_baska_etkinlikte', 'Kart aynı saatlerde başka bir etkinlikte'), 'etkinlik'),
    'Yeni saatlerde bazı kartlar başka bir etkinlikte; saatleri değiştirin ya da kartları çıkarın.')
  assert.equal(hataMetni(h('kart_yok', 'Kart 60 envanterde yok', 404), 'ayir'), 'Kart 60 envanterde yok. Hiçbir kart ayrılmadı.')
  assert.equal(hataMetni(h('kart_yok', 'Kart bulunamadı', 404)), 'Kart bulunamadı.', 'envanterde ayırma eki yok')
  assert.equal(hataMetni(h('kart_gecmisi_var', 'Kart 3 bu etkinlikte birine verilmiş; çıkarılamaz')),
    'Kart 3 bu etkinlikte birine verilmiş; çıkarılamaz.')
  assert.equal(hataMetni(h('eposta_kullaniliyor', 'x')), 'Bu e-posta başka bir hesapta kullanılıyor.')
  assert.equal(hataMetni(h('yetki_yok', 'x', 403)), 'Bu işlem için yetkiniz yok.')
  assert.equal(hataMetni(h('gecersiz_zaman', 'x', 400)), 'Bitiş, başlangıçtan sonra olmalı.')
  assert.equal(hataMetni(h('etkinlik_baslamadi', 'x')), 'Etkinlik henüz başlamadı; başlamamış etkinlik bitirilemez.')
  assert.equal(hataMetni(h('etkinlik_yok', 'x', 404)), 'Kayıt bulunamadı (silinmiş olabilir). Listeyi yenileyin.')
  assert.equal(hataMetni(h('kullanici_yok', 'x', 404)), 'Kayıt bulunamadı (silinmiş olabilir). Listeyi yenileyin.')
  assert.equal(hataMetni(h('baska_kod', 'Sunucunun metni', 400)), 'Sunucunun metni')
  assert.equal(hataMetni(Object.assign(new Error('x'), { durum: 502 })), 'Sunucu isteği reddetti (502).')
  assert.equal(hataMetni(new TypeError('fetch failed')), 'Sunucuya bağlanılamıyor. Bağlantıyı kontrol edip yeniden deneyin.')
})

test('isoDenDuvar: an → etkinliğin saat dilimindeki duvar saati (tarayıcınınki değil)', () => {
  assert.equal(isoDenDuvar('2026-11-20T06:30:00Z', 'Europe/Istanbul'), '2026-11-20T09:30')
  assert.equal(isoDenDuvar('2026-11-20T06:30:00Z', 'Europe/Berlin'), '2026-11-20T07:30')
  assert.equal(isoDenDuvar('2026-07-20T06:30:00Z', 'Europe/Berlin'), '2026-07-20T08:30', 'yaz saati')
  assert.equal(isoDenDuvar('2026-11-19T21:00:00Z', 'Europe/Istanbul'), '2026-11-20T00:00', 'gece yarısı 00 (h23)')
  assert.equal(isoDenDuvar('2026-11-20T09:30:00+03:00'), '2026-11-20T09:30', 'varsayılan İstanbul')
  assert.equal(isoDenDuvar(null), '')
  assert.equal(isoDenDuvar('bozuk'), '')
})

test('duvardanIso: duvar saati → ISO, Berlin ve yaz saati geçişleri; gidiş-dönüş', () => {
  assert.equal(duvardanIso('2026-11-20T09:30', 'Europe/Istanbul'), '2026-11-20T06:30:00.000Z')
  assert.equal(duvardanIso('2026-11-20T09:30', 'Europe/Berlin'), '2026-11-20T08:30:00.000Z')
  assert.equal(duvardanIso('2026-07-20T09:30', 'Europe/Berlin'), '2026-07-20T07:30:00.000Z')
  // Berlin 2026-03-29 02:00 → 03:00 (ileri): geçişin iki yanı
  assert.equal(duvardanIso('2026-03-29T01:30', 'Europe/Berlin'), '2026-03-29T00:30:00.000Z')
  assert.equal(duvardanIso('2026-03-29T03:30', 'Europe/Berlin'), '2026-03-29T01:30:00.000Z')
  // Berlin 2026-10-25 03:00 → 02:00 (geri): geçişten hemen önce ve sonra
  assert.equal(duvardanIso('2026-10-25T01:30', 'Europe/Berlin'), '2026-10-24T23:30:00.000Z')
  assert.equal(duvardanIso('2026-10-25T04:00', 'Europe/Berlin'), '2026-10-25T03:00:00.000Z')
  // Var olmayan saat (boşluk) geçerli bir ana çözülür (null değil)
  assert.ok(duvardanIso('2026-03-29T02:30', 'Europe/Berlin'))
  for (const tz of ['Europe/Istanbul', 'Europe/Berlin', 'America/New_York']) {
    for (const iso of ['2026-01-15T12:45:00.000Z', '2026-06-01T23:15:00.000Z', '2026-11-01T05:00:00.000Z']) {
      assert.equal(duvardanIso(isoDenDuvar(iso, tz), tz), iso, `${tz} ${iso}`)
    }
  }
  assert.equal(duvardanIso('', 'Europe/Berlin'), null)
  assert.equal(duvardanIso('bozuk', 'Europe/Berlin'), null)
})

test('kartCikar ve kartGuncelle doğru yola gider', async () => {
  const api = new YonetimApi()
  await assert.rejects(api.kartCikar('e1', 5))
  assert.deepEqual(s.k.istekler.at(-1), { yontem: 'DELETE', url: '/v1/etkinlikler/e1/kartlar/5', yetki: 'Bearer E1', govde: null })
  await assert.rejects(api.kartGuncelle(12, { durum: 'iptal' }))
  assert.equal(s.k.istekler.at(-1).url, '/v1/kartlar/12')
  assert.deepEqual(s.k.istekler.at(-1).govde, { durum: 'iptal' })
})

test('sonGorulmeMetni', async () => {
  const { sonGorulmeMetni } = await import('./yonetimApi.js')
  const simdi = Date.parse('2026-11-16T12:00:00Z')
  assert.equal(sonGorulmeMetni(null, simdi), 'hiç görülmedi')
  assert.equal(sonGorulmeMetni('2026-11-16T11:59:30Z', simdi), 'şimdi')
  assert.equal(sonGorulmeMetni('2026-11-16T11:55:00Z', simdi), '5 dk önce')
  assert.equal(sonGorulmeMetni('2026-11-16T09:00:00Z', simdi), '3 sa önce')
  assert.equal(sonGorulmeMetni('2026-11-14T12:00:00Z', simdi), '2 gün önce')
})

test('kalibrasyonCoz', async () => {
  const { kalibrasyonCoz } = await import('./yonetimApi.js')
  assert.equal(kalibrasyonCoz('+2,5'), 2.5)
  assert.equal(kalibrasyonCoz('-3'), -3)
  assert.equal(kalibrasyonCoz('−3'), -3)
  assert.equal(kalibrasyonCoz('0'), 0)
  assert.equal(kalibrasyonCoz('30'), 30)
  assert.equal(kalibrasyonCoz('31'), null)
  assert.equal(kalibrasyonCoz(''), null)
  assert.equal(kalibrasyonCoz('abc'), null)
})

test('etkinlikGovdesi: yeni etkinlikte tüm alanlar + saatDilimi; düzenlemede yalnız değişenler', () => {
  const form = { ad: ' Zirve ', mekan: '', baslangic: '2026-12-10T10:00', bitis: '2026-12-10T18:00' }
  assert.deepEqual(etkinlikGovdesi(form, 'Europe/Istanbul'), {
    ad: 'Zirve', mekan: null, baslangic: '2026-12-10T07:00:00.000Z', bitis: '2026-12-10T15:00:00.000Z',
    saatDilimi: 'Europe/Istanbul' })
  const ilk = { ad: 'Zirve', mekan: 'Salon A', baslangic: '2026-12-10T10:00', bitis: '2026-12-10T18:00' }
  assert.deepEqual(etkinlikGovdesi({ ...ilk }, 'Europe/Istanbul', ilk), {}, 'değişiklik yoksa boş')
  assert.deepEqual(etkinlikGovdesi({ ...ilk, bitis: '2026-12-10T20:00' }, 'Europe/Berlin', ilk),
    { bitis: '2026-12-10T19:00:00.000Z' }, 'yalnız bitiş, etkinliğin saat diliminde')
  assert.deepEqual(etkinlikGovdesi({ ...ilk, mekan: ' ' }, 'Europe/Istanbul', ilk), { mekan: null })
})

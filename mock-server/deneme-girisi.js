// YALNIZ MOCK — deneme girişi (`--giris`): Yaka kartı API'sinin /v1 uçlarını bellekte taklit eder ki
// giriş → (geçici şifre) → etkinlik seçimi → panel → Yönetim akışı gerçek sunucu olmadan gezilebilsin.
// Hesaplar aşağıda sabittir; gerçek sunucuda geçerli DEĞİLDİR ve arayüz paketine girmez (bu dosya
// yalnız mock sunucuda çalışır).
//
// Panel uçları (`/v1/etkinlikler/{id}/state|events|control|api/…`) jeton denetiminden sonra mock'un
// kendi uçlarına çevrilir: bütün etkinlikler aynı benzetimi gösterir.
import { randomBytes } from 'node:crypto'

export const DENEME_HESAPLARI = [
  { eposta: 'deneme@lumeet.app', sifre: 'deneme123', rol: 'organizator', not: 'bütün ekranlar + Yönetim' },
  { eposta: 'admin@lumeet.app', sifre: 'deneme123', rol: 'admin', not: 'Yönetim\'de organizasyonlar ve kart envanteri de' },
  { eposta: 'gorevli@lumeet.app', sifre: 'deneme123', rol: 'gorevli', not: 'yalnız Kart Ver' },
  { eposta: 'yeni@lumeet.app', sifre: 'gecici123', rol: 'gorevli', not: 'geçici şifre: girişte "Şifre değiştir" ekranı açılır' },
]

const ERISIM_SN = 15 * 60
const SAAT_MS = 3600 * 1000
const PANEL_UCU = /^\/v1\/etkinlikler\/([^/]+)\/(state|events|control|api\/.*)$/

export function denemeGirisi({ json, govdeOku, simdi = () => Date.now() }) {
  const baslangic = simdi()
  const organizasyonlar = [{ id: 'o1', ad: 'Deneme Organizasyonu' }]
  const kullanicilar = [
    { id: 'u-org', ad: 'Deneme Organizatör', rol: 'organizator', orgId: 'o1' },
    { id: 'u-admin', ad: 'Deneme Admin', rol: 'admin', orgId: null },
    { id: 'u-gorevli', ad: 'Deneme Görevli', rol: 'gorevli', orgId: 'o1' },
    { id: 'u-yeni', ad: 'Yeni Görevli', rol: 'gorevli', orgId: 'o1', sifreDegistirmeli: true },
  ].map((u, i) => ({ askida: false, sifreDegistirmeli: false, ...u, eposta: DENEME_HESAPLARI[i].eposta, sifre: DENEME_HESAPLARI[i].sifre }))
  const iso = (ms) => new Date(ms).toISOString()
  const etkinlikler = [
    { id: 'e-canli', ad: 'Girişim Buluşması', mekan: 'Demo Salonu', baslangic: iso(baslangic - SAAT_MS), bitis: iso(baslangic + 5 * SAAT_MS) },
    { id: 'e-gelecek', ad: 'Yatırımcı Günü', mekan: 'Büyük Salon', baslangic: iso(baslangic + 72 * SAAT_MS), bitis: iso(baslangic + 78 * SAAT_MS) },
    { id: 'e-bitti', ad: 'Bahar Tanışması', mekan: null, baslangic: iso(baslangic - 200 * SAAT_MS), bitis: iso(baslangic - 194 * SAAT_MS) },
  ].map((e) => ({ ...e, saatDilimi: 'Europe/Istanbul', arsiv: false, orgId: 'o1' }))
  const envanter = Array.from({ length: 40 }, (_, i) => ({
    no: i + 1, wifiMac: `A4:CF:12:00:00:${(i + 1).toString(16).padStart(2, '0').toUpperCase()}`, yazilim: '1.4.2',
    sonGorulme: i < 26 ? iso(baslangic) : null, durum: i === 38 ? 'iptal' : 'aktif', kalibrasyonDb: 0, notlar: '',
  }))
  const etkinlikKartlari = new Map([['e-canli', new Set(Array.from({ length: 25 }, (_, i) => i + 2))]])
  const erisimler = new Map() // erişim jetonu → {id, bitis (unix sn)}
  const yenilemeler = new Map() // yenileme jetonu → kullanıcı id
  let sayac = 0

  const hata = (yanit, kod, hataKodu, mesaj) => { json(yanit, kod, { hata: { kod: hataKodu, mesaj } }); return true }
  const yetkiYok = (yanit) => hata(yanit, 403, 'yetki_yok', 'bu işlem için yetkiniz yok')
  const jeton = () => randomBytes(18).toString('base64url')
  // Gerçek API gibi organizasyon adı da döner (orgAd; mobil "kurum" diye gösterir).
  const disari = ({ sifre, ...u }) => ({ ...u, orgAd: organizasyonlar.find((o) => o.id === u.orgId)?.ad ?? null })
  const durumu = (e) => {
    const an = simdi()
    return an < Date.parse(e.baslangic) ? 'gelecek' : an > Date.parse(e.bitis) ? 'bitti' : 'suruyor'
  }
  const etkinlikDto = (e) => ({ ...e, durum: durumu(e) })
  const gorur = (ben, orgId) => ben.rol === 'admin' || ben.orgId === orgId
  const tamYetkili = (ben) => ben.rol === 'admin' || ben.rol === 'organizator'
  const kartListesi = (id) => [...(etkinlikKartlari.get(id) ?? [])].sort((a, b) => a - b).map((no) => {
    const k = envanter.find((x) => x.no === no)
    return { kart: no, sonGorulme: k?.sonGorulme ?? null, durum: k?.durum ?? 'aktif' }
  })

  function jetonVer(u) {
    const erisim = jeton()
    const yenileme = jeton()
    const erisimBitis = Math.floor(simdi() / 1000) + ERISIM_SN
    erisimler.set(erisim, { id: u.id, bitis: erisimBitis })
    yenilemeler.set(yenileme, u.id)
    return { erisim, yenileme, erisimBitis }
  }
  function oturumlariKapat(id) {
    for (const [j, e] of erisimler) if (e.id === id) erisimler.delete(j)
    for (const [j, uid] of yenilemeler) if (uid === id) yenilemeler.delete(j)
  }
  function kimlik(istek) {
    const e = erisimler.get((istek.headers.authorization ?? '').replace(/^Bearer\s+/i, ''))
    if (!e || e.bitis * 1000 < simdi()) return null
    const u = kullanicilar.find((x) => x.id === e.id)
    return u && !u.askida ? u : null
  }

  async function auth(istek, yanit, yol) {
    if (istek.method !== 'POST') return false
    const g = await govdeOku(istek) || {}
    if (yol === '/v1/auth/login') {
      const u = kullanicilar.find((x) => x.eposta === String(g.eposta ?? '').trim().toLowerCase())
      if (!u || u.askida || u.sifre !== g.sifre) return hata(yanit, 401, 'giris_hatali', 'e-posta ya da şifre hatalı')
      json(yanit, 200, { ...jetonVer(u), sifreDegistirmeli: u.sifreDegistirmeli, kullanici: disari(u) })
      return true
    }
    if (yol === '/v1/auth/refresh') {
      const u = kullanicilar.find((x) => x.id === yenilemeler.get(g.yenileme))
      yenilemeler.delete(g.yenileme) // her kullanımda döner; eskisi iptal
      if (!u || u.askida) return hata(yanit, 401, 'oturum_gecersiz', 'oturum geçersiz')
      json(yanit, 200, jetonVer(u))
      return true
    }
    if (yol === '/v1/auth/logout') {
      yenilemeler.delete(g.yenileme)
      json(yanit, 200, { ok: true })
      return true
    }
    if (yol === '/v1/auth/sifre-degistir') {
      const ben = kimlik(istek)
      if (!ben) return hata(yanit, 401, 'oturum_gerekli', 'oturum gerekli')
      if (ben.sifre !== g.eski) return hata(yanit, 400, 'sifre_hatali', 'Mevcut şifre hatalı')
      if (typeof g.yeni !== 'string' || g.yeni.length < 8) return hata(yanit, 400, 'sifre_zayif', 'Yeni şifre en az 8 karakter olmalı')
      ben.sifre = g.yeni
      ben.sifreDegistirmeli = false
      oturumlariKapat(ben.id)
      json(yanit, 200, jetonVer(ben))
      return true
    }
    return false
  }

  async function yonetim(istek, yanit, yol, sorgu, ben) {
    const m = istek.method
    if (m === 'GET' && yol === '/v1/me') {
      json(yanit, 200, { ...disari(ben), organizasyon: organizasyonlar.find((o) => o.id === ben.orgId) ?? null })
      return true
    }
    // Geçici şifreyle başka hiçbir uç çalışmaz (gerçek sunucu gibi).
    if (ben.sifreDegistirmeli) return hata(yanit, 403, 'sifre_degistirmeli', 'önce şifrenizi değiştirin')

    if (yol === '/v1/etkinlikler') {
      if (m === 'GET') { json(yanit, 200, etkinlikler.filter((e) => gorur(ben, e.orgId)).map(etkinlikDto)); return true }
      if (m === 'POST') {
        if (!tamYetkili(ben)) return yetkiYok(yanit)
        const g = await govdeOku(istek) || {}
        if (!String(g.ad ?? '').trim()) return hata(yanit, 400, 'gecersiz_istek', 'Etkinlik adı gerekli')
        if (!(Date.parse(g.bitis) > Date.parse(g.baslangic))) return hata(yanit, 400, 'gecersiz_zaman', 'bitiş başlangıçtan sonra olmalı')
        const e = { id: `e${++sayac}`, ad: g.ad.trim(), mekan: g.mekan ?? null, baslangic: iso(Date.parse(g.baslangic)), bitis: iso(Date.parse(g.bitis)),
          saatDilimi: g.saatDilimi ?? 'Europe/Istanbul', arsiv: false, orgId: ben.rol === 'admin' ? (g.orgId ?? 'o1') : ben.orgId }
        etkinlikler.push(e)
        json(yanit, 201, etkinlikDto(e)); return true
      }
    }
    const etkinlikYolu = yol.match(/^\/v1\/etkinlikler\/([^/]+)(?:\/(bitir|kartlar)(?:\/(\d+))?)?$/)
    if (etkinlikYolu) {
      const [, id, alt, no] = etkinlikYolu
      const e = etkinlikler.find((x) => x.id === decodeURIComponent(id) && gorur(ben, x.orgId))
      if (!e) return hata(yanit, 404, 'etkinlik_yok', 'etkinlik bulunamadı')
      if (!tamYetkili(ben)) return yetkiYok(yanit)
      if (!alt && m === 'PATCH') {
        const g = await govdeOku(istek) || {}
        const yeni = { ...e }
        if (typeof g.ad === 'string' && g.ad.trim()) yeni.ad = g.ad.trim()
        if (g.mekan !== undefined) yeni.mekan = g.mekan
        for (const alan of ['baslangic', 'bitis']) if (g[alan] !== undefined && !Number.isNaN(Date.parse(g[alan]))) yeni[alan] = iso(Date.parse(g[alan]))
        if (!(Date.parse(yeni.bitis) > Date.parse(yeni.baslangic))) return hata(yanit, 400, 'gecersiz_zaman', 'bitiş başlangıçtan sonra olmalı')
        Object.assign(e, yeni)
        json(yanit, 200, etkinlikDto(e)); return true
      }
      if (alt === 'bitir' && m === 'POST') {
        if (durumu(e) === 'gelecek') return hata(yanit, 409, 'etkinlik_baslamadi', 'etkinlik henüz başlamadı')
        if (durumu(e) === 'suruyor') e.bitis = iso(simdi() - 1000)
        json(yanit, 200, etkinlikDto(e)); return true
      }
      if (alt === 'kartlar') {
        const kume = etkinlikKartlari.get(e.id) ?? etkinlikKartlari.set(e.id, new Set()).get(e.id)
        if (m === 'GET' && !no) { json(yanit, 200, kartListesi(e.id)); return true }
        if (m === 'POST' && !no) {
          const g = await govdeOku(istek) || {}
          const istenen = Array.isArray(g.kartlar) ? g.kartlar.map(Number) : []
          const olmayan = istenen.find((k) => !envanter.some((x) => x.no === k))
          if (olmayan !== undefined) return hata(yanit, 404, 'kart_yok', `Kart ${olmayan} envanterde yok`)
          for (const k of istenen) kume.add(k)
          json(yanit, 200, kartListesi(e.id)); return true
        }
        if (m === 'DELETE' && no) {
          if (!kume.delete(Number(no))) return hata(yanit, 404, 'kart_etkinlikte_degil', `Kart ${no} bu etkinlikte değil`)
          yanit.writeHead(204); yanit.end(); return true
        }
      }
    }

    if (yol === '/v1/kullanicilar') {
      if (!tamYetkili(ben)) return yetkiYok(yanit)
      const orgId = ben.rol === 'admin' ? sorgu.get('orgId') : ben.orgId
      if (m === 'GET') { json(yanit, 200, kullanicilar.filter((u) => !orgId || u.orgId === orgId).map(disari)); return true }
      if (m === 'POST') {
        const g = await govdeOku(istek) || {}
        const eposta = String(g.eposta ?? '').trim().toLowerCase()
        if (!String(g.ad ?? '').trim() || !eposta.includes('@')) return hata(yanit, 400, 'gecersiz_istek', 'Ad ve e-posta gerekli')
        if (kullanicilar.some((u) => u.eposta === eposta)) return hata(yanit, 409, 'eposta_kullaniliyor', 'e-posta kullanılıyor')
        if (g.rol !== 'gorevli' && ben.rol !== 'admin') return yetkiYok(yanit)
        const u = { id: `u${++sayac}`, ad: g.ad.trim(), eposta, rol: g.rol === 'organizator' ? 'organizator' : 'gorevli',
          orgId: ben.rol === 'admin' ? (g.orgId ?? 'o1') : ben.orgId, askida: false, sifreDegistirmeli: true, sifre: jeton().slice(0, 10) }
        kullanicilar.push(u)
        json(yanit, 201, { kullanici: disari(u), geciciSifre: u.sifre }); return true
      }
    }
    const kullaniciYolu = yol.match(/^\/v1\/kullanicilar\/([^/]+)(\/sifre-sifirla)?$/)
    if (kullaniciYolu) {
      if (!tamYetkili(ben)) return yetkiYok(yanit)
      const u = kullanicilar.find((x) => x.id === decodeURIComponent(kullaniciYolu[1]) && gorur(ben, x.orgId))
      if (!u) return hata(yanit, 404, 'kullanici_yok', 'kullanıcı bulunamadı')
      if (kullaniciYolu[2] && m === 'POST') {
        u.sifre = jeton().slice(0, 10); u.sifreDegistirmeli = true; oturumlariKapat(u.id)
        json(yanit, 200, { geciciSifre: u.sifre }); return true
      }
      if (!kullaniciYolu[2] && m === 'PATCH') {
        const g = await govdeOku(istek) || {}
        if (typeof g.askida === 'boolean') { u.askida = g.askida; if (u.askida) oturumlariKapat(u.id) }
        json(yanit, 200, disari(u)); return true
      }
      if (!kullaniciYolu[2] && m === 'DELETE') {
        oturumlariKapat(u.id); kullanicilar.splice(kullanicilar.indexOf(u), 1)
        yanit.writeHead(204); yanit.end(); return true
      }
    }

    if (yol === '/v1/organizasyonlar' || yol === '/v1/kartlar' || yol.startsWith('/v1/kartlar/')) {
      if (ben.rol !== 'admin') return yetkiYok(yanit)
      if (yol === '/v1/organizasyonlar' && m === 'GET') { json(yanit, 200, organizasyonlar); return true }
      if (yol === '/v1/organizasyonlar' && m === 'POST') {
        const g = await govdeOku(istek) || {}
        if (!String(g.ad ?? '').trim()) return hata(yanit, 400, 'gecersiz_istek', 'Organizasyon adı gerekli')
        const o = { id: `o${++sayac + 1}`, ad: g.ad.trim() }
        organizasyonlar.push(o)
        json(yanit, 201, o); return true
      }
      if (yol === '/v1/kartlar' && m === 'GET') { json(yanit, 200, envanter); return true }
      const k = envanter.find((x) => x.no === Number(yol.slice('/v1/kartlar/'.length)))
      if (m === 'PATCH') {
        if (!k) return hata(yanit, 404, 'kart_yok', 'kart bulunamadı')
        const g = await govdeOku(istek) || {}
        if (g.durum === 'aktif' || g.durum === 'iptal') k.durum = g.durum
        if (typeof g.kalibrasyonDb === 'number' && Math.abs(g.kalibrasyonDb) <= 30) k.kalibrasyonDb = g.kalibrasyonDb
        if (typeof g.notlar === 'string') k.notlar = g.notlar
        json(yanit, 200, k); return true
      }
    }
    return hata(yanit, 404, 'bilinmeyen_uc', 'bilinmeyen uç')
  }

  /**
   * /v1 isteğini karşılar. true: cevap yazıldı. false: panel ucu — jeton geçerli, `istek.url` mock'un
   * kendi ucuna çevrildi (ör. /state); çağıran onu her zamanki gibi işler.
   */
  return async function v1(istek, yanit) {
    const [yol, sorgu = ''] = istek.url.split('?')
    if (yol.startsWith('/v1/auth/') && await auth(istek, yanit, yol)) return true
    const ben = kimlik(istek)
    if (!ben) return hata(yanit, 401, 'oturum_gerekli', 'oturum gerekli')
    const panel = yol.match(PANEL_UCU)
    if (panel) {
      if (ben.sifreDegistirmeli) return hata(yanit, 403, 'sifre_degistirmeli', 'önce şifrenizi değiştirin')
      const e = etkinlikler.find((x) => x.id === decodeURIComponent(panel[1]) && gorur(ben, x.orgId))
      if (!e) return hata(yanit, 404, 'etkinlik_yok', 'etkinlik bulunamadı')
      istek.url = `/${panel[2]}${sorgu ? `?${sorgu}` : ''}`
      return false
    }
    return yonetim(istek, yanit, yol, new URLSearchParams(sorgu), ben)
  }
}

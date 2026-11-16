// Sunucuyla konuşan TEK yer (PLAN mimari kuralı 1). Ekran bileşenleri
// asla fetch/SSE yapmaz; buradan gelen anlık görüntüyü görüntüler.
//
// Gerçek sunucuya geçiş: yalnız ADRES değişir (varsayılan: aynı kaynak —
// üretimde pano.py'nin 8002'si, geliştirmede Vite proxy'si).
//
// SSE, EventSource yerine fetch+akış ile okunur: yeniden bağlanma ve hata
// durumu bizim kontrolümüzde olmalı (brief §11: kopunca uyarı göster, son
// veriyi SİLME) ve aynı kod bağımlılık eklemeden Node testlerinde koşar.
import { sunucuRengi } from './renkler.js'
import { kisiKartiMi } from './kartNo.js'
import { yetkiliFetch, OturumHatasi, YetkiHatasi } from './oturum.js'

// Sunucunun adresi — gerçek sunucuya geçişte değişen TEK değer (PLAN mimari kuralı 5).
// Boş = aynı kaynak (üretimde pano.py'nin 8002'si, geliştirmede Vite proxy'si).
// Masa, Kurulum ve Rapor katmanları da bunu kullanır (http.js adresTemizle).
// Yaka kartı API'sinde girişten ve etkinlik seçiminden sonra adresAyarla ile değişir
// (ör. https://api…/v1/etkinlikler/{id}); varsayılan parametreler çağrı anında okuduğundan
// ondan sonra kurulan bağlantılar yeni adresi kullanır.
export let SUNUCU_ADRESI = ''
export function adresAyarla(adres) { SUNUCU_ADRESI = adres }

const ILK_BEKLEME_MS = 500
const EN_UZUN_BEKLEME_MS = 10000

// Kart no 100+ dinleyici cihazdır, kişi değildir (brief §2): TEK yerde, bütün koleksiyonlardan
// ayıklanır — ekranların (pano, ağ, kurulum grafiği/tablosu) ayrıca hatırlaması gerekmez.
const ciftKisilerde = (c) => kisiKartiMi(c.a) && kisiKartiMi(c.b)
const ciftleriAyikla = (dizi) => (Array.isArray(dizi) ? dizi.filter(ciftKisilerde) : dizi)
function gecmisiAyikla(gecmis) {
  if (!gecmis || typeof gecmis !== 'object') return gecmis
  return Object.fromEntries(Object.entries(gecmis).filter(([anahtar]) => anahtar.split('-').every(kisiKartiMi)))
}

// Sunucunun bildirimlerinde kimlik alanı yok (brief §5). Aynı anda (aynı t) aynı türden iki bildirim
// gelebilir; React anahtarı tekil olsun diye zaman + tür + kişiler + aynıların sıra no'su ile türetilir.
// Sıralama kararlı olduğundan aynı bildirim her tikte aynı anahtarı alır.
function bildirimAnahtarla(bildirimler) {
  const sayac = new Map()
  return bildirimler.map((b) => {
    const temel = `${b.t}-${b.kind}-${(b.people ?? []).join('.')}`
    const n = sayac.get(temel) ?? 0
    sayac.set(temel, n + 1)
    return { ...b, anahtar: `${temel}-${n}` }
  })
}

/** Ham sunucu durumunu arayüzün kullandığı biçime çevirir. */
export function durumIsle(ham) {
  return {
    ...ham,
    edges: ciftleriAyikla(ham.edges),
    live: ciftleriAyikla(ham.live),
    signals: ciftleriAyikla(ham.signals),
    history: gecmisiAyikla(ham.history),
    people: ham.people
      .filter((k) => kisiKartiMi(k.id))
      .map((k) => ({ ...k, color: sunucuRengi(k.color), sunucuColor: k.color })),
    // Sunucu en eskiyi başa koyar; akışta en yeni en üstte durur (brief §7).
    alerts: bildirimAnahtarla([...ham.alerts].sort((a, b) => b.t - a.t)),
  }
}

export class PanoBaglantisi {
  constructor({ adres = SUNUCU_ADRESI, bekleme = null, sessizlikEsigiMs = 6000, grafik = true } = {}) {
    this.adres = adres.replace(/\/$/, '')
    // Sinyal grafiğinin verisi (history) büyük etkinlikte durumun ~%60'ı; yalnız Kurulum kullanır.
    // grafik: false → sunucu onu göndermez (history: {}), Wi-Fi ve sunucu yükü düşer.
    this.sorgu = grafik ? '' : '?grafik=0'
    this.beklemeGecersizKil = bekleme
    // Sunucu ~2 Hz yayınlar; bu kadar süre HİÇ mesaj gelmezse bağlantı sessizce
    // ölmüş sayılır (soket asılı kaldıysa hata/kapanış gelmez) → yeniden bağlan.
    this.sessizlikEsigiMs = sessizlikEsigiMs
    this.durum = null
    this.baglandi = false
    this.hata = null
    this.dinleyiciler = new Set()
    this.calisiyor = false
    this.iptal = null
    this.sonBaglantiBasarili = false
    this.kopmaZamanlayicisi = null
  }

  /** Anlık görüntüyü dinler; çağırınca aboneliği bırakan işlevi döndürür. */
  dinle(geriCagri) {
    this.dinleyiciler.add(geriCagri)
    geriCagri(this.anlik())
    return () => this.dinleyiciler.delete(geriCagri)
  }

  anlik() {
    return { durum: this.durum, baglandi: this.baglandi, hata: this.hata }
  }

  /** Yeniden deneme bekleme süresi: geri çekmeli, üst sınırlı. */
  beklemeSuresi(deneme) {
    if (this.beklemeGecersizKil) return this.beklemeGecersizKil(deneme)
    return Math.min(ILK_BEKLEME_MS * 2 ** deneme, EN_UZUN_BEKLEME_MS)
  }

  async basla() {
    if (this.calisiyor) return
    this.calisiyor = true

    // Açılışta bir kez tam durum (brief §5): akış gecikirse ekran boş kalmasın.
    try {
      const yanit = await yetkiliFetch(`${this.adres}/state${this.sorgu}`)
      if (yanit.ok) this.durumAyarla(await yanit.json())
    } catch {
      /* akış yine de denenir */
    }

    let deneme = 0
    while (this.calisiyor) {
      try {
        // Akış en az bir mesajdan sonra temiz bittiyse (ör. API erişim jetonu bitince kapattı)
        // beklemeden yeniden bağlan; ekran kopma görmez. Jeton gerekirse yetkiliFetch yeniler.
        await this.akisiDinle()
        // Yeniden bağlanma takılırsa (jeton yenilemesi ya da bağlantı asılı kaldı) donmuş veri
        // "bağlı" görünmesin: eşik dolunca kopma gösterilir; bağlanınca kendiliğinden düzelir.
        this.kopmaZamanlayicisiKur()
      } catch (hata) {
        this.kopmaZamanlayicisiBirak()
        if (!this.calisiyor) break
        // 401/403: yeniden denemek işe yaramaz (giriş ekranı / yetki yok) — döngü durur.
        if (hata instanceof OturumHatasi || hata instanceof YetkiHatasi) {
          this.calisiyor = false
          this.baglandi = false
          this.hata = hata instanceof OturumHatasi ? 'oturum' : 'yetki'
          this.bildir()
          break
        }
        if (this.sonBaglantiBasarili) { deneme = 0; this.sonBaglantiBasarili = false }
        this.baglandi = false
        this.hata = 'baglanti'
        this.bildir()
        await new Promise((c) => setTimeout(c, this.beklemeSuresi(deneme++)))
      }
    }
  }

  kopmaZamanlayicisiKur() {
    this.kopmaZamanlayicisiBirak()
    this.kopmaZamanlayicisi = setTimeout(() => {
      this.kopmaZamanlayicisi = null
      if (!this.calisiyor || !this.baglandi) return
      this.baglandi = false
      this.hata = 'baglanti'
      this.bildir()
    }, this.sessizlikEsigiMs)
  }

  kopmaZamanlayicisiBirak() {
    clearTimeout(this.kopmaZamanlayicisi)
    this.kopmaZamanlayicisi = null
  }

  async akisiDinle() {
    const kontrol = new AbortController()
    this.iptal = kontrol

    // Sessizlik gözcüsü: son mesajdan bu yana eşiği aşan süre geçerse akışı
    // iptal et; dış döngü bunu kopma sayıp yeniden bağlanır. Bağlanmadan ÖNCE kurulur:
    // asılı kalan bağlantı kurulumu da (başlıklar hiç gelmez) aynı eşikle kesilir.
    let sonMesaj = Date.now()
    let mesajSayisi = 0
    const gozcu = setInterval(() => {
      if (Date.now() - sonMesaj > this.sessizlikEsigiMs) kontrol.abort()
    }, Math.max(50, Math.min(1000, this.sessizlikEsigiMs / 2)))

    try {
      const yanit = await yetkiliFetch(`${this.adres}/events${this.sorgu}`, {
        signal: kontrol.signal,
        headers: { Accept: 'text/event-stream' },
      })
      if (yanit.status === 401) throw new OturumHatasi()
      if (yanit.status === 403) throw new YetkiHatasi()
      if (!yanit.ok || !yanit.body) throw new Error('akış açılamadı')
      this.kopmaZamanlayicisiBirak()
      this.sonBaglantiBasarili = true
      this.baglandi = true
      this.hata = null
      this.bildir()

      const okuyucu = yanit.body.getReader()
      const cozucu = new TextDecoder()
      let tampon = ''

      for (;;) {
        const { value, done } = await okuyucu.read()
        if (done) {
          if (mesajSayisi > 0) return // temiz kapanış: dış döngü hemen yeniden bağlanır
          throw new Error('akış kapandı') // hiç mesaj gelmeden kapandı: sıkı döngü olmasın, beklenir
        }
        // SSE satır sonu \n, \r\n ya da \r olabilir (EventSource üçünü de kabul eder;
        // Python sunucuları çoğu zaman \r\n yollar). Tek biçime indir. Parçanın sonundaki
        // tek \r bekletilir: arkasından \n gelebilir, yoksa sahte olay sınırı doğar.
        tampon = (tampon + cozucu.decode(value, { stream: true })).replace(/\r\n|\r(?!$)/g, '\n')
        let sinir
        while ((sinir = tampon.indexOf('\n\n')) >= 0) {
          const blok = tampon.slice(0, sinir)
          tampon = tampon.slice(sinir + 2)
          const satirlar = blok.split('\n')
          const veri = satirlar
            .filter((satir) => satir.startsWith('data:'))
            .map((satir) => satir.slice(5).trimStart())
            .join('')
          if (!veri) continue
          // Adlı olaylar durum değildir. API'nin `event: yenile`'si (erişim jetonu bitti, sunucu
          // birazdan kapatır) canlılık sayılır: kapanış temiz yeniden bağlanma olur.
          const olayAdi = satirlar.filter((satir) => satir.startsWith('event:')).map((satir) => satir.slice(6).trim()).pop()
          if (olayAdi && olayAdi !== 'message') {
            if (olayAdi === 'yenile') { sonMesaj = Date.now(); mesajSayisi++ }
            continue
          }
          sonMesaj = Date.now()
          mesajSayisi++
          try {
            this.durumAyarla(JSON.parse(veri))
          } catch {
            /* bozuk tek mesaj akışı düşürmez */
          }
        }
      }
    } finally {
      clearInterval(gozcu)
    }
  }

  durumAyarla(ham) {
    this.durum = durumIsle(ham)
    this.baglandi = true
    this.hata = null
    this.bildir()
  }

  bildir() {
    const anlik = this.anlik()
    for (const geriCagri of this.dinleyiciler) geriCagri(anlik)
  }

  async komut(govde) {
    const yanit = await yetkiliFetch(`${this.adres}/control`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(govde),
    })
    return yanit.ok
  }

  /** Komut + sunucunun cevabı: { ok, hata }. Sunucu 400 ile {"ok":false,"error":"…"} döndürebilir
   *  (ör. kalibrasyon başlatılamadı: alıcı USB'de değil). Kart kalibrasyonu kullanır. */
  async komutSonuc(govde) {
    try {
      const yanit = await yetkiliFetch(`${this.adres}/control`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde),
      })
      let j = null
      try { j = await yanit.json() } catch { /* gövdesiz */ }
      const ok = yanit.ok && j?.ok !== false
      return { ok, hata: ok ? null : (j?.error ?? j?.hata ?? `sunucu ${yanit.status} döndü`) }
    } catch {
      return { ok: false, hata: 'pano sunucusuna ulaşılamıyor' }
    }
  }

  /** Eşiği değiştirir (kaydırıcı bırakıldıktan ~250 ms sonra çağrılır). */
  esikGonder(dbm) {
    return this.komut({ cmd: 'threshold', value: dbm })
  }

  /** Tüm süreleri/geçmişi/bildirimleri sıfırlar — çağıran onay almış olmalı. */
  sifirla() {
    return this.komut({ cmd: 'reset' })
  }

  kapat() {
    this.calisiyor = false
    this.kopmaZamanlayicisiBirak()
    this.iptal?.abort()
    this.dinleyiciler.clear()
  }
}

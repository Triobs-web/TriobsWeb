import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  KART_LISTESI_BASLIKLARI, verilisZamanlari, verilisSaati, kartListesiSatirlari, dosyaAdiParcasi,
  kartListesiDosyaAdi, kartListesiXlsx,
} from './kartListesi.js'

// 23.12.2026 14:30:00 Türkiye (UTC+3) = 11:30 UTC
const T = Date.UTC(2026, 11, 23, 11, 30) / 1000

const KISILER = [
  { kisiId: 'k1', ad: 'Ayşe Yılmaz', meslek: 'Avukat', kurum: 'Fon A', atananKart: '14' },
  { kisiId: 'k2', ad: 'Burak Kaya', kurum: '', atananKart: null },                 // kartsız
  { kisiId: 'k3', ad: 'Cem Er', meslek: 'Mühendis', kurum: 'Girişim', atananKart: '3' },
  { kisiId: 'k4', ad: 'Deniz Ak', atananKart: '100' },                             // atama geçmişinde yok
]
const ATAMALAR = [
  { t: T - 3600, kisiId: 'k1', kart: '7', islem: 'ata' },
  { t: T - 3000, kisiId: 'k1', kart: '7', islem: 'degisim' },
  { t: T - 3000, kisiId: 'k1', kart: '14', islem: 'ata' },
  { t: T - 600, kisiId: 'k3', kart: '3', islem: 'ata' },
  { t: T - 300, kisiId: 'k3', kart: '3', islem: 'geri_al' },
  { t: T, kisiId: 'k3', kart: '3', islem: 'ata' },                                 // yeniden verildi: son veriliş
]

test('verilisZamanlari: kişi + kart başına son "ata"', () => {
  const z = verilisZamanlari(ATAMALAR)
  assert.equal(z.get('k1|14'), T - 3000)
  assert.equal(z.get('k1|7'), T - 3600)
  assert.equal(z.get('k3|3'), T)
  assert.equal(verilisZamanlari(null).size, 0)
  assert.equal(verilisZamanlari([{ t: 'x', kisiId: 'k', kart: '1', islem: 'ata' }, null]).size, 0)
})

test('verilisSaati: etkinliğin saat dilimi, yoksa Türkiye saati', () => {
  assert.equal(verilisSaati(T, 'Europe/Istanbul'), '23.12.2026 14:30')
  assert.equal(verilisSaati(T, null), '23.12.2026 14:30')
  assert.equal(verilisSaati(T, 'Europe/London'), '23.12.2026 11:30')
  assert.equal(verilisSaati(T, 'Gecersiz/Dilim'), '23.12.2026 14:30')
})

test('kartListesiSatirlari: yalnız kartı olanlar, kart numarasına göre; kart sayı hücresi', () => {
  assert.deepEqual(kartListesiSatirlari(KISILER, ATAMALAR, 'Europe/Istanbul'), [
    [3, 'Cem Er', 'Mühendis', 'Girişim', '23.12.2026 14:30'],
    [14, 'Ayşe Yılmaz', 'Avukat', 'Fon A', '23.12.2026 13:40'],
    [100, 'Deniz Ak', '', '', ''],
  ])
  assert.deepEqual(kartListesiSatirlari(KISILER, null), [
    [3, 'Cem Er', 'Mühendis', 'Girişim', ''], [14, 'Ayşe Yılmaz', 'Avukat', 'Fon A', ''], [100, 'Deniz Ak', '', '', ''],
  ])
  assert.deepEqual(kartListesiSatirlari(null, ATAMALAR), [])
})

test('dosyaAdiParcasi: Türkçe harfler ve boşluklar', () => {
  assert.equal(dosyaAdiParcasi('SaaS Bridge'), 'SaaS-Bridge')
  assert.equal(dosyaAdiParcasi('Çağrı Ödülü — İstanbul / Şişli'), 'Cagri-Odulu-Istanbul-Sisli')
  assert.equal(dosyaAdiParcasi('  ** '), '')
  assert.ok(dosyaAdiParcasi('a'.repeat(100)).length <= 60)
})

test('kartListesiDosyaAdi', () => {
  const simdi = new Date(T * 1000)
  assert.equal(kartListesiDosyaAdi('SaaS Bridge', simdi, 'Europe/Istanbul'), 'SaaS-Bridge-kartlar-2026-12-23-14-30.xlsx')
  assert.equal(kartListesiDosyaAdi('', simdi), 'etkinlik-kartlar-2026-12-23-14-30.xlsx')
})

test('kartListesiXlsx: dosya adı, satır sayısı ve başlıklar', () => {
  const d = kartListesiXlsx({ kisiler: KISILER, atamalar: ATAMALAR, etkinlikAdi: 'Demo', simdi: new Date(T * 1000) })
  assert.equal(d.dosyaAdi, 'Demo-kartlar-2026-12-23-14-30.xlsx')
  assert.equal(d.satirSayisi, 3)
  assert.equal(d.bayt[0], 0x50); assert.equal(d.bayt[1], 0x4B)              // "PK"
  const metin = new TextDecoder().decode(d.bayt)
  for (const b of KART_LISTESI_BASLIKLARI) assert.ok(metin.includes(`>${b}<`), b)
  assert.ok(metin.includes('<sheet name="Kartlar"'))
})

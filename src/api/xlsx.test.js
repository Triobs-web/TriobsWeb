import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crc32, xmlMetin, sutunHarfi, sayfaAdiTemizle, zipOlustur, xlsxOlustur } from './xlsx.js'

const cozucu = new TextDecoder()

// ZIP'i merkez dizininden okur; her dosyanın yerel başlığını, boyunu ve CRC'sini denetler.
function zipOku(bayt) {
  const v = new DataView(bayt.buffer, bayt.byteOffset, bayt.byteLength)
  const son = bayt.length - 22
  assert.equal(v.getUint32(son, true), 0x06054b50, 'merkez dizin sonu')
  const adet = v.getUint16(son + 10, true)
  let m = v.getUint32(son + 16, true)
  const dosyalar = new Map()
  for (let i = 0; i < adet; i++) {
    assert.equal(v.getUint32(m, true), 0x02014b50, 'merkez kayıt')
    const crc = v.getUint32(m + 16, true)
    const boy = v.getUint32(m + 20, true)
    const adBoy = v.getUint16(m + 28, true)
    const yerel = v.getUint32(m + 42, true)
    const ad = cozucu.decode(bayt.subarray(m + 46, m + 46 + adBoy))
    assert.equal(v.getUint32(yerel, true), 0x04034b50, `${ad}: yerel başlık`)
    assert.equal(v.getUint16(yerel + 8, true), 0, `${ad}: sıkıştırmasız`)
    const veri = bayt.subarray(yerel + 30 + v.getUint16(yerel + 26, true), yerel + 30 + v.getUint16(yerel + 26, true) + boy)
    assert.equal(crc32(veri), crc, `${ad}: CRC`)
    dosyalar.set(ad, cozucu.decode(veri))
    m += 46 + adBoy
  }
  return dosyalar
}

test('crc32: bilinen değerler', () => {
  assert.equal(crc32(new TextEncoder().encode('')), 0)
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xCBF43926)
  assert.equal(crc32(new TextEncoder().encode('The quick brown fox jumps over the lazy dog')), 0x414FA339)
})

test('xmlMetin: kaçış ve geçersiz karakterler', () => {
  assert.equal(xmlMetin('a & b <c> "d"'), 'a &amp; b &lt;c&gt; &quot;d&quot;')
  assert.equal(xmlMetin('x\u0000y\u0007z\u001F'), 'xyz')
  assert.equal(xmlMetin('satır\nsekme\t'), 'satır\nsekme\t') // izinli boşluklar kalır
  assert.equal(xmlMetin(14), '14')
})

test('sutunHarfi', () => {
  assert.deepEqual([0, 1, 25, 26, 27, 51, 52, 701, 702].map(sutunHarfi), ['A', 'B', 'Z', 'AA', 'AB', 'AZ', 'BA', 'ZZ', 'AAA'])
})

test('sayfaAdiTemizle: Excel kuralları', () => {
  assert.equal(sayfaAdiTemizle('Kartlar'), 'Kartlar')
  assert.equal(sayfaAdiTemizle('a/b:c[d]*?'), 'a b c d')
  assert.equal(sayfaAdiTemizle('x'.repeat(40)).length, 31)
  assert.equal(sayfaAdiTemizle(''), 'Sayfa1')
})

test('zipOlustur: boş arşiv ve tek dosya', () => {
  assert.equal(zipOku(zipOlustur([])).size, 0)
  const z = zipOku(zipOlustur([{ ad: 'a.txt', bayt: new TextEncoder().encode('merhaba ğüş') }]))
  assert.equal(z.get('a.txt'), 'merhaba ğüş')
})

test('xlsxOlustur: Office Open XML parçaları', () => {
  const z = zipOku(xlsxOlustur({ sayfaAdi: 'Kartlar', basliklar: ['Kart', 'Ad'], satirlar: [[14, 'Ayşe']] }))
  assert.deepEqual([...z.keys()].sort(), ['[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels',
    'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml'])
  assert.match(z.get('xl/workbook.xml'), /<sheet name="Kartlar" sheetId="1" r:id="rId1"\/>/)
  assert.match(z.get('[Content_Types].xml'), /spreadsheetml\.worksheet\+xml/)
})

test('xlsxOlustur: hücreler — sayı, metin, boş; başlık kalın ve sabit', () => {
  const z = zipOku(xlsxOlustur({
    basliklar: ['Kart', 'Ad', 'Not'],
    satirlar: [[7, 'İğde & <Şirket>', null], ['A1', '=1+1', '']],
    genislikler: [8, 30],
  }))
  const s = z.get('xl/worksheets/sheet1.xml')
  assert.match(s, /<dimension ref="A1:C3"\/>/)
  assert.match(s, /<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"\/>/)
  assert.match(s, /<col min="1" max="1" width="8" customWidth="1"\/><col min="2" max="2" width="30" customWidth="1"\/>/)
  assert.match(s, /<c r="A1" s="1" t="inlineStr"><is><t xml:space="preserve">Kart<\/t><\/is><\/c>/)
  assert.match(s, /<c r="A2"><v>7<\/v><\/c>/)                                   // sayı hücresi
  assert.match(s, /<c r="B2" t="inlineStr"><is><t xml:space="preserve">İğde &amp; &lt;Şirket&gt;<\/t>/)
  assert.match(s, /<c r="C2"\/>/)                                               // boş
  assert.match(s, /<c r="B3" t="inlineStr"><is><t xml:space="preserve">=1\+1<\/t>/) // formül değil, metin
  assert.doesNotMatch(s, /<f>/)
})

test('xlsxOlustur: 1000 satır, uzun metin kesilir', () => {
  const satirlar = Array.from({ length: 1000 }, (_, i) => [i + 1, `Kişi ${i + 1}`])
  satirlar.push([1001, 'x'.repeat(40000)])
  const z = zipOku(xlsxOlustur({ basliklar: ['Kart', 'Ad'], satirlar }))
  const s = z.get('xl/worksheets/sheet1.xml')
  assert.match(s, /<dimension ref="A1:B1002"\/>/)
  assert.match(s, /<row r="1001"><c r="A1001"><v>1000<\/v><\/c>/)
  assert.ok(!s.includes('x'.repeat(32768)) && s.includes('x'.repeat(32767)))
})

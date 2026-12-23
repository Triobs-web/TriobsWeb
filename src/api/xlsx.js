// Küçük .xlsx yazıcı (bağımlılıksız; mobil uygulamadaki lib/mantik/xlsx.dart ile aynı çıktı). Tek sayfa: başlık
// satırı kalın ve kaydırınca yerinde kalır, sütun genişlikleri verilir. Dosya, sıkıştırmasız (STORED) bir ZIP içinde
// Office Open XML parçalarıdır; Excel, Numbers, Google E-Tablolar ve LibreOffice açar.
//
// - Sayı (sonlu number) sayı hücresi olur (Excel'de sıralanır, toplanır); geri kalan her şey metin hücresidir.
//   Metin hücresi formül olarak çalışmaz ("=..." ile başlasa da): CSV'deki formül enjeksiyonu burada yok.
// - XML'de geçersiz denetim karakterleri atılır; hücre metni Excel sınırında (32 767 karakter) kesilir.
// - Sayfa adı Excel kurallarına göre temizlenir (en çok 31 karakter, \ / ? * [ ] : yok).

const KODLAYICI = new TextEncoder()
const HUCRE_SINIRI = 32767

const CRC_TABLOSU = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

/** ZIP'in istediği CRC-32 (IEEE). */
export function crc32(bayt) {
  let c = 0xFFFFFFFF
  for (let i = 0; i < bayt.length; i++) c = CRC_TABLOSU[(c ^ bayt[i]) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}

// eslint-disable-next-line no-control-regex
const GECERSIZ_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g

/** XML metni: geçersiz denetim karakterleri atılır, & < > " kaçışlanır. */
export function xmlMetin(deger) {
  return String(deger).replace(GECERSIZ_XML, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** 0 → A, 25 → Z, 26 → AA. */
export function sutunHarfi(i) {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s
  return s
}

/** Excel'in kabul ettiği sayfa adı. */
export function sayfaAdiTemizle(ad) {
  const temiz = String(ad ?? '').replace(/[\\/?*[\]:]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31).trim()
  return temiz || 'Sayfa1'
}

function hucre(deger, sutun, satir, stil) {
  const r = `${sutunHarfi(sutun)}${satir}`
  const s = stil ? ` s="${stil}"` : ''
  if (typeof deger === 'number' && Number.isFinite(deger)) return `<c r="${r}"${s}><v>${deger}</v></c>`
  const metin = deger == null ? '' : String(deger).slice(0, HUCRE_SINIRI)
  if (metin === '') return `<c r="${r}"${s}/>`
  return `<c r="${r}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlMetin(metin)}</t></is></c>`
}

const XML_BASI = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const ANA_AD = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const ILISKI_AD = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PAKET_ILISKI_AD = 'http://schemas.openxmlformats.org/package/2006/relationships'

function sayfaXml(basliklar, satirlar, genislikler) {
  const sutunSayisi = Math.max(basliklar.length, ...satirlar.map((s) => s.length), 1)
  const cols = genislikler?.length
    ? `<cols>${genislikler.map((g, i) => `<col min="${i + 1}" max="${i + 1}" width="${g}" customWidth="1"/>`).join('')}</cols>`
    : ''
  const sonHucre = `${sutunHarfi(sutunSayisi - 1)}${satirlar.length + 1}`
  const satirXml = [basliklar, ...satirlar].map((satir, i) =>
    `<row r="${i + 1}">${satir.map((d, j) => hucre(d, j, i + 1, i === 0 ? 1 : 0)).join('')}</row>`).join('')
  return XML_BASI + `<worksheet xmlns="${ANA_AD}" xmlns:r="${ILISKI_AD}">`
    + `<dimension ref="A1:${sonHucre}"/>`
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'
    + '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>'
    + '<sheetFormatPr defaultRowHeight="15"/>' + cols + `<sheetData>${satirXml}</sheetData>`
    + '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>'
}

const STILLER = XML_BASI + `<styleSheet xmlns="${ANA_AD}">`
  + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font>'
  + '<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>'
  + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
  + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
  + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
  + '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
  + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>'
  + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'

const kitapXml = (sayfaAdi) => XML_BASI + `<workbook xmlns="${ANA_AD}" xmlns:r="${ILISKI_AD}">`
  + `<sheets><sheet name="${xmlMetin(sayfaAdi)}" sheetId="1" r:id="rId1"/></sheets></workbook>`

const KITAP_ILISKILERI = XML_BASI + `<Relationships xmlns="${PAKET_ILISKI_AD}">`
  + `<Relationship Id="rId1" Type="${ILISKI_AD}/worksheet" Target="worksheets/sheet1.xml"/>`
  + `<Relationship Id="rId2" Type="${ILISKI_AD}/styles" Target="styles.xml"/></Relationships>`

const PAKET_ILISKILERI = XML_BASI + `<Relationships xmlns="${PAKET_ILISKI_AD}">`
  + `<Relationship Id="rId1" Type="${ILISKI_AD}/officeDocument" Target="xl/workbook.xml"/></Relationships>`

const ICERIK_TURLERI = XML_BASI
  + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
  + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
  + '<Default Extension="xml" ContentType="application/xml"/>'
  + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
  + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
  + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
  + '</Types>'

// DOS tarih/saati (ZIP başlığı; yerel saat, 2 sn çözünürlük).
function dosZamani(t) {
  const yil = Math.max(1980, t.getFullYear())
  return {
    saat: (t.getHours() << 11) | (t.getMinutes() << 5) | Math.floor(t.getSeconds() / 2),
    tarih: ((yil - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate(),
  }
}

/** Sıkıştırmasız ZIP: [{ad, bayt}] → Uint8Array. */
export function zipOlustur(dosyalar, zaman = new Date()) {
  const { saat, tarih } = dosZamani(zaman)
  const yerel = []
  const merkez = []
  let konum = 0
  for (const { ad, bayt } of dosyalar) {
    const adBayt = KODLAYICI.encode(ad)
    const crc = crc32(bayt)
    const bas = new DataView(new ArrayBuffer(30))
    bas.setUint32(0, 0x04034b50, true); bas.setUint16(4, 20, true); bas.setUint16(6, 0x0800, true)
    bas.setUint16(8, 0, true); bas.setUint16(10, saat, true); bas.setUint16(12, tarih, true)
    bas.setUint32(14, crc, true); bas.setUint32(18, bayt.length, true); bas.setUint32(22, bayt.length, true)
    bas.setUint16(26, adBayt.length, true); bas.setUint16(28, 0, true)
    yerel.push(new Uint8Array(bas.buffer), adBayt, bayt)
    const m = new DataView(new ArrayBuffer(46))
    m.setUint32(0, 0x02014b50, true); m.setUint16(4, 20, true); m.setUint16(6, 20, true); m.setUint16(8, 0x0800, true)
    m.setUint16(10, 0, true); m.setUint16(12, saat, true); m.setUint16(14, tarih, true); m.setUint32(16, crc, true)
    m.setUint32(20, bayt.length, true); m.setUint32(24, bayt.length, true); m.setUint16(28, adBayt.length, true)
    m.setUint16(30, 0, true); m.setUint16(32, 0, true); m.setUint16(34, 0, true); m.setUint16(36, 0, true)
    m.setUint32(38, 0, true); m.setUint32(42, konum, true)
    merkez.push(new Uint8Array(m.buffer), adBayt)
    konum += 30 + adBayt.length + bayt.length
  }
  const merkezBoyu = merkez.reduce((t, p) => t + p.length, 0)
  const son = new DataView(new ArrayBuffer(22))
  son.setUint32(0, 0x06054b50, true); son.setUint16(8, dosyalar.length, true); son.setUint16(10, dosyalar.length, true)
  son.setUint32(12, merkezBoyu, true); son.setUint32(16, konum, true)
  const parcalar = [...yerel, ...merkez, new Uint8Array(son.buffer)]
  const sonuc = new Uint8Array(parcalar.reduce((t, p) => t + p.length, 0))
  let i = 0
  for (const p of parcalar) { sonuc.set(p, i); i += p.length }
  return sonuc
}

/**
 * Tek sayfalık .xlsx dosyası (Uint8Array).
 * @param {{sayfaAdi?: string, basliklar: string[], satirlar: (string|number|null)[][], genislikler?: number[], zaman?: Date}} p
 */
export function xlsxOlustur({ sayfaAdi = 'Sayfa1', basliklar, satirlar, genislikler, zaman = new Date() }) {
  const metin = (s) => KODLAYICI.encode(s)
  return zipOlustur([
    { ad: '[Content_Types].xml', bayt: metin(ICERIK_TURLERI) },
    { ad: '_rels/.rels', bayt: metin(PAKET_ILISKILERI) },
    { ad: 'xl/workbook.xml', bayt: metin(kitapXml(sayfaAdiTemizle(sayfaAdi))) },
    { ad: 'xl/_rels/workbook.xml.rels', bayt: metin(KITAP_ILISKILERI) },
    { ad: 'xl/styles.xml', bayt: metin(STILLER) },
    { ad: 'xl/worksheets/sheet1.xml', bayt: metin(sayfaXml(basliklar, satirlar, genislikler)) },
  ], zaman)
}

export const XLSX_TURU = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

// Tarayıcıda dosya indir (DOM; testte çağrılmaz).
export function xlsxIndir(dosyaAdi, bayt) {
  const url = URL.createObjectURL(new Blob([bayt], { type: XLSX_TURU }))
  const a = Object.assign(document.createElement('a'), { href: url, download: dosyaAdi })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

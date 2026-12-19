import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  sadelestir, takipOnerileri, takibeEkle, takiptenCikar, takipSatirlari, takipOzeti, takipSuresi,
  ornekTakip, takipGruplari, salonGruplari, sahneSirasi, sahneRolu, uzunGorusmeMi, UZUN_GORUSME_YAZISI,
  oneriYokYazisi, takipAnahtari,
} from './takip.js'
import { canliGruplar } from './gruplar.js'

const K = [
  { id: 1, name: 'Ayşe Demir', org: 'Kovan Ventures', role: 'investor', status: 'talking', live: 12 },
  { id: 2, name: 'Şükrü Öz', org: 'Rotam', role: 'founder', status: 'talking', live: 12 },
  { id: 3, name: 'Can Işık', org: '', role: 'guest', status: 'idle', live: 0 },
  { id: 4, name: 'Elif Şahin', org: 'Tarlam', role: 'founder', status: 'away', live: 0 },
  { id: 5, name: 'Deniz Acar', org: 'Mavi Melek', role: 'investor', status: 'talking', live: 0.5 },
]
const LIVE = [{ a: 1, b: 2 }, { a: 2, b: 5 }, { a: 7, b: 1 }] // 7: kişisi olmayan kart

test('sadeleştirme: Türkçe harfler ve büyük harf aramayı bozmaz', () => {
  assert.equal(sadelestir('ŞÜKRÜ Işık'), 'sukru isik')
  assert.equal(sadelestir(null), '')
})

test('öneriler: ad ya da şirket adına uyan, takipte olmayan kişiler', () => {
  assert.deepEqual(takipOnerileri(K, [], 'sukru').oneriler.map((k) => k.id), [2])
  assert.deepEqual(takipOnerileri(K, [], 'rotam').oneriler.map((k) => k.id), [2]) // şirket adından
  const cok = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: `Ali ${i}`, org: '' }))
  assert.equal(takipOnerileri(cok, [], 'ali').oneriler.length, 10) // kırpılmaz: liste kaydırılır
})

test('öneriler: yazı ve şirket boşken herkes listelenir (yazmadan seçme), ad sırasıyla; "Kart N" sonda', () => {
  const kisiler = [
    ...K,
    { id: 14, name: 'Kart 14', org: '', role: 'guest', status: 'idle' },
    { id: 9, name: 'Kart 9', org: '', role: 'guest', status: 'idle' },
  ]
  // Ayşe, Can, Deniz, Elif, Şükrü (Türkçe sıra: Ş, S'den sonra) · sonra kartlar no sırasıyla
  assert.deepEqual(takipOnerileri(kisiler, [], '  ').oneriler.map((k) => k.id), [1, 3, 5, 4, 2, 9, 14])
  assert.deepEqual(takipOnerileri(kisiler, [3, 9]).oneriler.map((k) => k.id), [1, 5, 4, 2, 14]) // takiptekiler çıkar
})

test('öneriler: şirket seçilince yalnız o şirketin kişileri; yazı onun içinde arar', () => {
  const kisiler = [...K, { id: 6, name: 'Ali Rotam', org: 'Kovan Ventures', role: 'investor', status: 'idle' }]
  assert.deepEqual(takipOnerileri(kisiler, [], '', 'Kovan Ventures').oneriler.map((k) => k.id), [6, 1])
  assert.deepEqual(takipOnerileri(kisiler, [], 'ayşe', 'Kovan Ventures').oneriler.map((k) => k.id), [1])
  // "rotam" başka şirketteki Şükrü'ye de uyar ama şirket süzgeci onu dışarıda bırakır
  assert.deepEqual(takipOnerileri(kisiler, [], 'rotam', 'Kovan Ventures').oneriler.map((k) => k.id), [6])
  assert.deepEqual(takipOnerileri(kisiler, [], '', 'Yok A.Ş.'), { oneriler: [], zatenTakipte: false })
})

test('öneriler: uyanların hepsi zaten listedeyse "zaten takipte" denir', () => {
  assert.deepEqual(takipOnerileri(K, [1], 'ayşe'), { oneriler: [], zatenTakipte: true })
  assert.deepEqual(takipOnerileri(K, [1], 'zzz'), { oneriler: [], zatenTakipte: false })
  assert.deepEqual(takipOnerileri(K, [1], '', 'Kovan Ventures'), { oneriler: [], zatenTakipte: true })
})

test('boş liste yazısı: neden boş olduğunu söyler', () => {
  assert.equal(oneriYokYazisi({ metin: ' ayşe ', zatenTakipte: true }), '“ayşe” zaten takip listenizde.')
  assert.equal(oneriYokYazisi({ kurum: 'Rotam', zatenTakipte: true }), 'Rotam şirketinden herkes takip listenizde.')
  assert.equal(oneriYokYazisi({ zatenTakipte: true }), 'Herkes takip listenizde.')
  assert.equal(oneriYokYazisi({ metin: 'zzz' }), '“zzz” adında bir katılımcı bulunamadı. Yazımı kontrol edin.')
  assert.equal(oneriYokYazisi({ metin: 'zzz', kurum: 'Rotam' }), '“zzz”, Rotam şirketinde bulunamadı.')
  assert.equal(oneriYokYazisi({ kurum: 'Rotam' }), 'Rotam şirketinden katılımcı yok.')
  assert.equal(oneriYokYazisi(), 'Henüz katılımcı yok.')
})

test('takip anahtarı: etkinlik başına; etkinlik yoksa (eski yol) "yerel"', () => {
  assert.equal(takipAnahtari('e7'), 'pano.takip.e7')
  assert.equal(takipAnahtari(undefined), 'pano.takip.yerel')
  assert.equal(takipAnahtari(null), 'pano.takip.yerel')
})

test('ekle/çıkar: yeni eklenen başa, tekrar yok', () => {
  assert.deepEqual(takibeEkle([3, 1], 1), [1, 3])
  assert.deepEqual(takibeEkle([3], 2), [2, 3])
  assert.deepEqual(takiptenCikar([1, 2, 3], 2), [1, 3])
})

test('satırlar: kiminle canlı çiftlerden, süre saniye; boşta ve görünmeyen ayrı', () => {
  const s = takipSatirlari(K, LIVE, [2, 3, 4, 99])
  assert.deepEqual(s.map((x) => x.durum), ['grup', 'bosta', 'yok']) // 99: kartı olmayan atlanır
  assert.deepEqual(s[0].kiminle.map((k) => k.id), [1, 5])
  assert.equal(s[0].saniye, 720)
  assert.equal(s[1].saniye, null)
  // kişisi olmayan karttaki (7) eşleşme sayılmaz
  assert.deepEqual(takipSatirlari(K, LIVE, [1])[0].kiminle.map((k) => k.id), [2])
})

test('özet: toplam, grupta, boşta (görünmeyen boşta sayılmaz)', () => {
  assert.deepEqual(takipOzeti(takipSatirlari(K, LIVE, [2, 3, 4])), { toplam: 3, grupta: 1, bosta: 1 })
})

test('süre yazısı', () => {
  assert.equal(takipSuresi(null), '—')
  assert.equal(takipSuresi(41), '41 sn')
  assert.equal(takipSuresi(720), '12 dk')
  assert.equal(takipSuresi(3840), '1 sa 4 dk')
  assert.equal(takipSuresi(3600), '1 sa')
})

test('uzun görüşme uyarısı: 5 dk ve üzeri (renk yok, yalnız yazı)', () => {
  assert.deepEqual([null, 0, 4.99, 5, 12, 95].map(uzunGorusmeMi), [false, false, false, true, true, true])
  assert.equal(UZUN_GORUSME_YAZISI, '5 dk üzeri görüşme')
})

test('sahne grupları: yalnız içinde takip edilen olan gruplar; kim takipte işaretli', () => {
  // 1–2 ve 2–5 ayrı iki grup (1 ile 5 birlikte değil), 8–9 üçüncü grup
  const kisiler = [
    ...K,
    { id: 8, name: 'Mert Can', org: 'Kule', role: 'investor', status: 'talking', live: 25 },
    { id: 9, name: 'Zeynep Ak', org: 'Nova', role: 'founder', status: 'talking', live: 25 },
  ]
  const gruplar = canliGruplar(kisiler, [...LIVE, { a: 8, b: 9 }])
  assert.deepEqual(gruplar.map((g) => g.anahtar), ['1-2', '2-5', '8-9'])

  const bir = takipGruplari(gruplar, [1])
  assert.deepEqual(bir.map((g) => g.anahtar), ['1-2']) // 2–5 ve 8–9'da takip edilen yok
  assert.deepEqual([...bir[0].takipte], [1])
  assert.deepEqual(bir[0].uyeler.map((u) => u.id), [1, 2]) // yanındaki (2) de çizilir

  // iki grupta birden olan kişi (2) ikisinde de görünür
  assert.deepEqual(takipGruplari(gruplar, [2]).map((g) => g.anahtar), ['1-2', '2-5'])
  // aynı grupta iki takip edilen
  assert.deepEqual([...takipGruplari(gruplar, [9, 8])[0].takipte].sort(), [8, 9])
})

test('sahne grupları: yalnız kalan takip kişisi (boşta, görünmüyor) ve listede olmayan sahnede yok', () => {
  const gruplar = canliGruplar(K, LIVE)
  assert.deepEqual(takipGruplari(gruplar, [3, 4, 99]), []) // 3 boşta, 4 görünmüyor, 99 kartı yok
  assert.deepEqual(takipGruplari(gruplar, []), [])
  assert.deepEqual(takipGruplari([], [1]), [])
})

test('sahne grupları: süre takip edilenin süresi (tablodaki "Süre" ile aynı)', () => {
  const gruplar = canliGruplar(K, LIVE) // 2–5 grubunda 2: 12 dk, 5: yarım dk
  const [g] = takipGruplari(gruplar, [5])
  assert.equal(g.anahtar, '2-5')
  assert.equal(g.dakika, 0.5)
  assert.equal(uzunGorusmeMi(g.dakika), false)
  assert.equal(uzunGorusmeMi(takipGruplari(gruplar, [2])[1].dakika), true)
})

test('sahne sırası: takip edilenler ortada, yanındakiler iki yanda', () => {
  const u = (id) => ({ id })
  const sira = (idler, takip, enCok) => sahneSirasi(idler.map(u), new Set(takip), enCok).map((x) => x.id)
  assert.deepEqual(sira([1, 2, 3], [1]), [2, 1, 3])
  assert.deepEqual(sira([1, 2], [1]), [2, 1])
  assert.deepEqual(sira([1, 2, 3, 4, 5], [2, 4]), [1, 3, 2, 4, 5])
  assert.deepEqual(sira([1, 2], [1, 2]), [1, 2]) // herkes takipte: sıra değişmez
  // yer yetmezse önce yanındakiler kırpılır: takip edilen (6) en sonda olsa da çizilir
  assert.deepEqual(sira([1, 2, 3, 4, 5, 6], [6], 3), [1, 6, 2])
})

test('sahne rolü: renk dışında yazıyla da söylenir', () => {
  assert.equal(sahneRolu(true), 'takip ettiğiniz')
  assert.equal(sahneRolu(false), 'yanında')
  assert.equal(sahneRolu(false, false), '') // grubunda takip edilen yok: kimsenin yanında değil
  assert.equal(sahneRolu(true, false), 'takip ettiğiniz')
})

test('salon grupları (Büyük görünüm): bütün gruplar; takip edilenler işaretli, yoksa grubun kendi süresi', () => {
  const kisiler = [
    ...K,
    { id: 8, name: 'Mert Can', org: 'Kule', role: 'investor', status: 'talking', live: 25 },
    { id: 9, name: 'Zeynep Ak', org: 'Nova', role: 'founder', status: 'talking', live: 3 },
  ]
  const gruplar = canliGruplar(kisiler, [...LIVE, { a: 8, b: 9 }])
  const salon = salonGruplari(gruplar, [5, 9])
  assert.deepEqual(salon.map((g) => g.anahtar), ['1-2', '2-5', '8-9']) // hiçbiri atılmaz
  assert.deepEqual(salon.map((g) => [...g.takipte]), [[], [5], [9]])
  // 1–2'de takip edilen yok: grubun süresi (12) · 2–5'te 5'in süresi (0,5) · 8–9'da 9'un süresi (3; grubunki 25 olurdu)
  assert.deepEqual(salon.map((g) => g.dakika), [12, 0.5, 3])
  assert.deepEqual(salonGruplari(gruplar).map((g) => g.takipte.size), [0, 0, 0]) // liste boş: herkes gri
  assert.deepEqual(salonGruplari([], [1]), [])
})

test('örnek liste: her gruptan bir kişi (uzun görüşme önde), sonra boştakiler; görünmeyen ve atanmamış kart yok', () => {
  const kisiler = [
    ...K,
    { id: 6, name: 'Kart 6', org: '', role: 'guest', status: 'idle', live: 0 },
    { id: 8, name: 'Mert Can', org: 'Kule', role: 'investor', status: 'talking', live: 25 },
    { id: 9, name: 'Zeynep Ak', org: 'Nova', role: 'founder', status: 'talking', live: 25 },
    { id: 10, name: 'Ali Er', org: '', role: 'guest', status: 'idle', live: 0 },
  ]
  const canli = [{ a: 1, b: 2 }, { a: 2, b: 5 }, { a: 8, b: 9 }]
  // 8–9 grubu (25 dk) önce, sonra 1–2–5 grubundan bir kişi; boştakiler 3 ve 10; 4 (görünmüyor) ve 6 (Kart 6) hiç
  const secilen = ornekTakip(kisiler, canli, 6)
  assert.deepEqual(secilen.slice(0, 2), [8, 1])
  assert.ok(secilen.includes(3) && secilen.includes(10))
  assert.ok(!secilen.includes(4) && !secilen.includes(6))
  assert.equal(new Set(secilen).size, secilen.length)
  assert.equal(secilen.length, 6) // yer kalınca aynı gruptan başkaları da eklenir
  assert.deepEqual(ornekTakip([], []), [])
})

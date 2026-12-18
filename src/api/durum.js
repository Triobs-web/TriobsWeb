// Durum nesnesinden türetilen küçük kararlar. Ekran bileşenleri bu
// yardımcıları çağırır, JSX içinde eşik/karşılaştırma/metin kurgusu yapmaz.
import { tamAd } from './ad.js'
import { sureYazisi, onceYazisi } from './format.js'

// brief §5.1: receiverAge alıcıdan son satırın kaç SANİYE önce geldiği;
// >5 ise sorun var, null ise hiç veri gelmemiş.
export function aliciBagli(durum) {
  const yas = durum?.receiverAge
  return yas != null && yas <= 5
}

// Ekrandaki veri "canlı" mı: sunucuya bağlıyız VE alıcı taze satır gönderiyor. Değilse içerik
// solar ama silinmez (brief §2 "eski veriyi canlıymış gibi gösterme", §11 "son veri soluk").
export const veriCanli = (durum, baglandi) => Boolean(baglandi) && aliciBagli(durum)

// Veri henüz yokken ekranın yazısı. 'yetki' (API 403) yeniden denenmez (client.js döngüyü durdurur).
export function beklemeMetni(hata) {
  if (hata === 'yetki') return 'Bu ekran için yetkiniz yok.'
  return hata ? 'Sunucuya bağlanılamıyor, yeniden deneniyor…' : 'Veri bekleniyor…'
}

// Herkes kendi adıyla görünür (18.12.2026; eskiden girişimcide kurum öne geçiyordu). Kural tek yerde: api/ad.js.
export const gorunenAd = tamAd

// Satırdaki durum cümlesi (brief §7): "X ile · süre" / "boşta · 4 dk'dır" / "görünmüyor · …".
// Boşta süresi sunucunun idleSinceS'inden (§9), dakika dakika; 1 dk'dan kısa ya da alan yoksa yalnız "boşta".
export function durumCumlesi(kisi) {
  if (kisi.status === 'talking') return `${kisi.withName} ile · ${sureYazisi(kisi.live)}`
  if (kisi.status === 'away') return `görünmüyor · ${onceYazisi(kisi.seenAgo)}`
  const bostaDk = bostaDakika(kisi)
  return bostaDk ? `boşta · ${sureYazisi(bostaDk)}'dır` : 'boşta'
}

// Kesintisiz boşta tam dakika (satır yalnız dakika değişince yeniden çizilsin diye ayrı).
export const bostaDakika = (kisi) => Math.floor((kisi.idleSinceS ?? 0) / 60)

// Sunucu, listede olmayan bir kart duyulunca onu "Kart N", role:"guest"
// olarak kendiliğinden ekler (brief §5.1). Bu satır "atanmamış kart" olarak
// öne çıkarılır ve "Kişi ata" düğmesi gösterilir.
export function atanmamisKartMi(kisi) {
  return kisi.role === 'guest' && /^Kart \d+$/.test(kisi.name)
}

// Özet kutuları (Pano alt şeridi ve Büyük görünümün altı). Biçimleme burada, JSX'te değil.
// Yalnız üç sayı (Şevval, 16.12.2026): şu an birlikte, toplam görüşme, aktif kart. Karma görüşme, potansiyel
// anlaşma, yatırımcıya ulaşan girişimci ve etkinlik ilerlemesi kaldırıldı (sunucu stats'ta göndermeyi sürdürür).
export function ozetKutulari(durum) {
  const s = durum.stats
  const kart = aktifKartOzeti(durum)
  return [
    { ad: 'şu an birlikte', deger: String(s.livePairs) },
    { ad: 'toplam görüşme', deger: String(toplamGorusme(s)) },
    // Yay göstergesiyle çizilen kutu: pay/payda ve oran (0–1) ayrıca verilir.
    { ad: 'aktif kart', deger: `${kart.aktif}/${kart.toplam}`, pay: kart.aktif, payda: kart.toplam, oran: kart.oran },
  ]
}

// Toplam görüşme (Şevval, 17.12.2026: "bitenler değil, toplam"): bugün başlayan bütün görüşmeler = biten + şu an
// süren. Sunucu ikisini ayrı verir (stats.done, stats.livePairs); ikisi de çift sayar.
export const toplamGorusme = (stats) => (stats?.done ?? 0) + (stats?.livePairs ?? 0)

// Aktif kart özeti (mobildeki "Aktif kart" göstergesi): kişiye verilmiş kartlardan son 30 sn içinde duyulanlar.
// "Duyulmuyor" kararını sunucu verir (status 'away'); kayıtsız kartlar (kişiye verilmemiş) sayılmaz.
export function aktifKartOzeti(durum) {
  const verilmis = (durum.people ?? []).filter((k) => !atanmamisKartMi(k))
  const aktif = verilmis.filter((k) => k.status !== 'away').length
  return { aktif, toplam: verilmis.length, oran: verilmis.length ? aktif / verilmis.length : 0 }
}

// Bir kişinin bugün kiminle ne kadar görüştüğü (edges'ten), süreye göre azalan.
export function kisiGorusmeleri(kisiId, edges, people) {
  const harita = new Map(people.map((k) => [k.id, k]))
  const sonuc = []
  for (const e of edges) {
    const digerId = e.a === kisiId ? e.b : e.b === kisiId ? e.a : null
    if (digerId === null) continue
    const diger = harita.get(digerId)
    if (!diger) continue
    sonuc.push({ kisi: diger, min: e.min })
  }
  return sonuc.sort((a, b) => b.min - a.min)
}

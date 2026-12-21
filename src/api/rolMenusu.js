// Rol menüsü ve rota koruması (spec §10-4, §2): görevli yalnız "Kart Ver"i görür ve açabilir;
// organizatör ve admin dört ekranı görür. Yönetim paneli bu sitede yok (Şevval, 20.12.2026). API modu kapalıyken (eski pano.py /
// mock yolu) menü ve rotalar bugünkü gibidir. Saf işlevler; App.jsx ve OturumKapisi kullanır.

const DORT_SEKME = [
  { rota: 'pano', yol: '#/', etiket: 'Pano' },
  { rota: 'kart-ver', yol: '#/kart-ver', etiket: 'Kart Ver' },
  { rota: 'kurulum', yol: '#/kurulum', etiket: 'Grafik' }, // sinyal grafiği + eşik/kalibrasyon (eski adı Kurulum)
  { rota: 'rapor', yol: '#/rapor', etiket: 'Rapor' },
]
const KART_VER_SEKMESI = DORT_SEKME[1]

const tamYetkili = (rol) => rol === 'organizator' || rol === 'admin'

/** Menüdeki sekmeler. Bilinmeyen rol en dar yetkiyle (yalnız Kart Ver) ele alınır. */
export function sekmeler(rol, apiModu) {
  if (!apiModu || tamYetkili(rol)) return DORT_SEKME.map((s) => ({ ...s }))
  return [{ ...KART_VER_SEKMESI }]
}

/**
 * Bu rolün açabileceği rota. Görevli (ya da bilinmeyen rol) Kart Ver dışındaki her rotadan Kart Ver'e
 * yönlenir. API modu kapalıyken ve organizatör/admin için rota aynen kalır.
 */
export function izinliRota(rota, rol, apiModu) {
  if (!apiModu || tamYetkili(rol)) return rota
  return 'kart-ver'
}

// Arşivli etkinlik hiç seçilmez. Biten etkinlik organizatör/admin için açık kalır (Rapor'u okunur);
// görevli için yalnız süren ve gelecek.
function secilebilir(e, rol) {
  if (e.arsiv) return false
  if (e.durum === 'suruyor' || e.durum === 'gelecek') return true
  return e.durum === 'bitti' && tamYetkili(rol)
}

/**
 * Depodaki etkinlik seçimi ({kullaniciId, etkinlikId}) hâlâ geçerli mi: bu kullanıcının seçimi ve
 * etkinlik GET /v1/etkinlikler listesinde (görünür), arşivli değil; bitmişse yalnız organizatör/admin için.
 */
export function kayitliEtkinlikGecerli(kayit, kullanici, liste) {
  if (!kayit || !kullanici || !Array.isArray(liste)) return false
  if (kayit.kullaniciId !== kullanici.id) return false
  return liste.some((e) => e.id === kayit.etkinlikId && secilebilir(e, kullanici.rol))
}

/**
 * Seçicide gösterilecekler: süren, gelecek (ikisi de başlangıca göre), sonra (yalnız organizatör/admin)
 * biten (en son biten önce).
 */
export function secilebilirEtkinlikler(liste, rol) {
  const sira = { suruyor: 0, gelecek: 1, bitti: 2 }
  return (liste ?? []).filter((e) => secilebilir(e, rol))
    .sort((a, b) => sira[a.durum] - sira[b.durum]
      || (a.durum === 'bitti' ? Date.parse(b.bitis) - Date.parse(a.bitis) : Date.parse(a.baslangic) - Date.parse(b.baslangic)))
}

/**
 * Seçim sorulmadan açılacak etkinlik (mobil uygulamadaki gibi): şu an tek bir etkinlik sürüyorsa (arşivli değil)
 * onun kimliği, yoksa null. Hiç süren yoksa ya da birden çoksa seçici açılır. Süren etkinliği her rol açabilir.
 */
export function kendiligindenAcilacak(liste) {
  const suren = (liste ?? []).filter((e) => !e.arsiv && e.durum === 'suruyor')
  return suren.length === 1 ? suren[0].id : null
}

/** Sunum modu (?clean=1) yalnız organizatör ve admin içindir; eski yolda herkes açar. */
export const sunumIzinli = (rol, apiModu) => !apiModu || tamYetkili(rol)

/**
 * Giriş kapısının sıradaki adımı (GET /v1/me ve GET /v1/etkinlikler sonrasında):
 * 'sifre' (geçici şifre: başka hiçbir uç çalışmaz) | 'hazir' (kayıtlı etkinlik geçerli) | 'secim'.
 */
export function kapiAsamasi(ben, liste, kayit) {
  if (ben?.sifreDegistirmeli) return 'sifre'
  if (kayitliEtkinlikGecerli(kayit, ben, liste)) return 'hazir'
  return 'secim'
}

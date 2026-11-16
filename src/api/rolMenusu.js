// Rol menüsü ve rota koruması (spec §10-4, §2): görevli yalnız "Kart Ver"i görür ve açabilir;
// organizatör ve admin dört ekrana ek olarak "Yönetim"i görür. API modu kapalıyken (eski pano.py /
// mock yolu) menü ve rotalar bugünkü gibidir. Saf işlevler; App.jsx ve OturumKapisi kullanır.

const DORT_SEKME = [
  { rota: 'pano', yol: '#/', etiket: 'Pano' },
  { rota: 'kart-ver', yol: '#/kart-ver', etiket: 'Kart Ver' },
  { rota: 'kurulum', yol: '#/kurulum', etiket: 'Kurulum' },
  { rota: 'rapor', yol: '#/rapor', etiket: 'Rapor' },
]
const YONETIM_SEKMESI = { rota: 'yonetim', yol: '#/yonetim', etiket: 'Yönetim' }
const KART_VER_SEKMESI = DORT_SEKME[1]

const tamYetkili = (rol) => rol === 'organizator' || rol === 'admin'

/** Menüdeki sekmeler. Bilinmeyen rol en dar yetkiyle (yalnız Kart Ver) ele alınır. */
export function sekmeler(rol, apiModu) {
  if (!apiModu) return DORT_SEKME.map((s) => ({ ...s }))
  if (tamYetkili(rol)) return [...DORT_SEKME, YONETIM_SEKMESI].map((s) => ({ ...s }))
  return [{ ...KART_VER_SEKMESI }]
}

/**
 * Bu rolün açabileceği rota. Görevli (ya da bilinmeyen rol) Kart Ver dışındaki her rotadan Kart Ver'e
 * yönlenir. API modu kapalıyken rota aynen kalır; yalnız Yönetim (o yolda yok) bugünkü gibi Pano'dur.
 */
export function izinliRota(rota, rol, apiModu) {
  if (!apiModu) return rota === 'yonetim' ? 'pano' : rota
  if (tamYetkili(rol)) return rota
  return 'kart-ver'
}

const secilebilir = (e) => !e.arsiv && (e.durum === 'suruyor' || e.durum === 'gelecek')

/**
 * Depodaki etkinlik seçimi ({kullaniciId, etkinlikId}) hâlâ geçerli mi: bu kullanıcının seçimi ve
 * etkinlik GET /v1/etkinlikler listesinde (görünür), arşivli değil, bitmemiş.
 */
export function kayitliEtkinlikGecerli(kayit, kullanici, liste) {
  if (!kayit || !kullanici || !Array.isArray(liste)) return false
  if (kayit.kullaniciId !== kullanici.id) return false
  return liste.some((e) => e.id === kayit.etkinlikId && secilebilir(e))
}

/** Seçicide gösterilecekler: süren önce, sonra gelecek; her grup başlangıca göre. */
export function secilebilirEtkinlikler(liste) {
  const sira = (e) => (e.durum === 'suruyor' ? 0 : 1)
  return (liste ?? []).filter(secilebilir)
    .sort((a, b) => sira(a) - sira(b) || Date.parse(a.baslangic) - Date.parse(b.baslangic))
}

/** Sunum modu (?clean=1) yalnız organizatör ve admin içindir; eski yolda herkes açar. */
export const sunumIzinli = (rol, apiModu) => !apiModu || tamYetkili(rol)

/**
 * Giriş kapısının sıradaki adımı (GET /v1/me ve GET /v1/etkinlikler sonrasında):
 * 'sifre' (geçici şifre: başka hiçbir uç çalışmaz) | 'hazir' (kayıtlı etkinlik geçerli) | 'secim'.
 */
export function kapiAsamasi(ben, liste, kayit) {
  if (ben?.sifreDegistirmeli) return 'sifre'
  return kayitliEtkinlikGecerli(kayit, ben, liste) ? 'hazir' : 'secim'
}

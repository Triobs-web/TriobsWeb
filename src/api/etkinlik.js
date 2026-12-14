// Etkinliğin ekranda yazılışı (tek yer): seçici, Pano'daki etkinlik kartı, sayfa başlıklarındaki etkinlik rozeti.
// Etkinlik GET /v1/etkinlikler biçimindedir: {ad, baslangic, bitis, saatDilimi, mekan, durum}.

const SECENEK = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }

/** "16 Kasım 21:49 – 15 Ocak 21:49" (etkinliğin kendi saat diliminde); tarih yoksa ''. */
export function tarihAraligi(e) {
  if (!e?.baslangic || !e?.bitis) return ''
  try {
    const bicim = new Intl.DateTimeFormat('tr-TR', e.saatDilimi ? { ...SECENEK, timeZone: e.saatDilimi } : SECENEK)
    return `${bicim.format(new Date(e.baslangic))} – ${bicim.format(new Date(e.bitis))}`
  } catch {
    return ''
  }
}

/** Durum rozeti: süren "Canlı", gelecek "Yaklaşan", biten "Bitti". */
export const DURUM_ROZETI = { suruyor: 'Canlı', gelecek: 'Yaklaşan', bitti: 'Bitti' }

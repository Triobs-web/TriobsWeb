// Şirket seçicisinin seçenekleri (Pano: takip listesine kişi eklerken). Ekran yalnız çağırır; mantık burada.

// Listede geçen kurumlar, Türkçe alfabe sırasıyla, tekrarsız.
export function kurumlar(people) {
  return [...new Set(people.map((k) => (k.org ?? '').trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'tr'))
}

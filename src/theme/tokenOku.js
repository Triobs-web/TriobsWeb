// Testler için: tokens.css'teki temanın hex token'larını okur. Tek tema vardır (Pus Mavisi, açık);
// dönen nesne tema adıyla anahtarlıdır ki testler ileride eklenecek bir temayı da aynı döngüyle denetlesin.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const cssYolu = fileURLToPath(new URL('./tokens.css', import.meta.url))

function blokTokenlari(blok) {
  const t = {}
  for (const [, ad, deger] of blok.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)) t[ad] = deger.toLowerCase()
  return t
}

export function temaTokenlari() {
  const css = readFileSync(cssYolu, 'utf8')
  return { acik: blokTokenlari(css.match(/:root\s*\{([^}]*)\}/)[1]) }
}

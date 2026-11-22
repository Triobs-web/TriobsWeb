// Giriş ekranı (spec §10-4): e-posta + şifre. Yalnız API modunda, OturumKapisi gösterir.
// Düzen mobil uygulamanın giriş ekranıyla aynıdır (Lu'meet): ortada amblem ve ad, altında cam kartta form.
// Hatalı giriş, kilit ve askı sunucuda aynı 401'dir: tek, sabit metin.
import { useState } from 'react'
import { girisYap } from '../../api/oturum.js'
import Simge from '../../components/Simge.jsx'
import Amblem from './Amblem.jsx'
import './Giris.css'

export const GIRIS_HATASI = 'E-posta ya da şifre hatalı. 5 hatalı denemeden sonra 15 dk beklenir.'

export function girisHataMetni(hata) {
  if (hata?.durum === 401) return GIRIS_HATASI
  if (hata?.durum === 429) return `Çok fazla deneme. ${hata.bekleSn ? `${hata.bekleSn} sn` : 'Biraz'} sonra yeniden deneyin.`
  if (hata?.durum >= 400 && hata.durum < 500) return GIRIS_HATASI
  return 'Sunucuya bağlanılamıyor. Bağlantıyı kontrol edip yeniden deneyin.'
}

export default function GirisEkrani() {
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [sifreGorunur, setSifreGorunur] = useState(false)
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState(null)

  async function gonder(e) {
    e.preventDefault()
    if (gonderiliyor || !eposta.trim() || !sifre) return
    setGonderiliyor(true)
    setHata(null)
    try {
      await girisYap({ eposta: eposta.trim(), sifre })
      // Oturum açıldı bildirimi kapıyı sonraki adıma geçirir (şifre değiştir / etkinlik seç).
    } catch (h) {
      setHata(girisHataMetni(h))
      setSifre('')
      setGonderiliyor(false)
    }
  }

  return (
    <main className="giris" data-test="giris">
      <div className="giris-ic">
        <Amblem />
        <h1 className="giris-ad">Lu&apos;meet</h1>
        <p className="giris-alt">Size verilen e-posta ve şifreyle giriş yapın.</p>
        <form className="giris-kart" onSubmit={gonder} noValidate>
          <div className="giris-alan">
            <label className="giris-etiket" htmlFor="giris-eposta">E-posta</label>
            <input id="giris-eposta" className="giris-girdi" type="email" autoComplete="username" autoFocus
              value={eposta} onChange={(e) => setEposta(e.target.value)} data-test="giris-eposta" />
          </div>
          <div className="giris-alan">
            <label className="giris-etiket" htmlFor="giris-sifre">Şifre</label>
            <input id="giris-sifre" className="giris-girdi giris-girdi--sifre" type={sifreGorunur ? 'text' : 'password'}
              autoComplete="current-password" value={sifre} onChange={(e) => setSifre(e.target.value)}
              data-test="giris-sifre" />
            <button type="button" className="giris-goz" onClick={() => setSifreGorunur((g) => !g)}
              aria-label={sifreGorunur ? 'Şifreyi gizle' : 'Şifreyi göster'} aria-pressed={sifreGorunur}
              data-test="giris-goz">
              <Simge ad={sifreGorunur ? 'gozKapali' : 'goz'} />
            </button>
          </div>
          {hata && (
            <p className="giris-hata" role="alert" data-test="giris-hata">
              <Simge ad="uyari" boyut={17} />
              <span>{hata}</span>
            </p>
          )}
          <button type="submit" className="giris-gonder" disabled={gonderiliyor || !eposta.trim() || !sifre}
            data-test="giris-gonder">
            {gonderiliyor ? 'Giriş yapılıyor…' : 'Giriş yap'}
          </button>
        </form>
        <p className="giris-not">Şifrenizi unuttuysanız yöneticinize başvurun.</p>
      </div>
    </main>
  )
}

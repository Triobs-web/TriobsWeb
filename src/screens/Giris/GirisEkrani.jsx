// Giriş ekranı (spec §10-4): e-posta + şifre. Yalnız API modunda, OturumKapisi gösterir.
// Mevcut Kart Ver form sınıflarıyla (kartver, kurulum-kutu, kisisec-*); yeni renk/yazı tipi yok.
// Hatalı giriş, kilit ve askı sunucuda aynı 401'dir: tek, sabit metin.
import { useState } from 'react'
import { girisYap } from '../../api/oturum.js'
import '../KartVer/KartVerEkrani.css'
import '../Kurulum/KurulumEkrani.css'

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
    <main className="kartver" data-test="giris">
      <header className="kartver-bas">
        <h1>Giriş</h1>
        <p className="kartver-alt">Yaka kartı paneli — hesabınızla girin</p>
      </header>
      <section className="kurulum-kutu">
        <form className="kisisec-form" onSubmit={gonder} noValidate>
          <label className="kisisec-etiket">E-posta
            <input className="kisisec-girdi" type="email" autoComplete="username" autoFocus value={eposta}
              onChange={(e) => setEposta(e.target.value)} data-test="giris-eposta" />
          </label>
          <label className="kisisec-etiket">Şifre
            <input className="kisisec-girdi" type="password" autoComplete="current-password" value={sifre}
              onChange={(e) => setSifre(e.target.value)} data-test="giris-sifre" />
          </label>
          {hata && <p className="kartsec-uyari" role="alert" data-test="giris-hata">{hata}</p>}
          <div className="kisisec-form-dugmeler">
            <button type="submit" className="kisisec-ekle" disabled={gonderiliyor || !eposta.trim() || !sifre}
              data-test="giris-gonder">
              {gonderiliyor ? 'Giriş yapılıyor…' : 'Giriş yap'}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}

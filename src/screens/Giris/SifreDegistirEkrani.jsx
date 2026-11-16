// Şifre değiştirme (geçici şifreyle ilk giriş; spec §8: o jetonla başka hiçbir uç çalışmaz).
// En az 10 karakter, iki kez. Başarıda sunucu bütün oturumları kapatıp yeni jetonlar verir (oturum.js).
import { useState } from 'react'
import { sifreDegistir } from '../../api/oturum.js'
import '../KartVer/KartVerEkrani.css'
import '../Kurulum/KurulumEkrani.css'

export const EN_KISA_SIFRE = 10

export function yeniSifreHatasi(yeni, tekrar) {
  if (yeni.length < EN_KISA_SIFRE) return `Yeni şifre en az ${EN_KISA_SIFRE} karakter olmalı.`
  if (yeni !== tekrar) return 'Yeni şifreler aynı değil.'
  return null
}

export default function SifreDegistirEkrani({ onTamam, onCikis }) {
  const [eski, setEski] = useState('')
  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState(null)

  async function gonder(e) {
    e.preventDefault()
    if (gonderiliyor) return
    const yerel = !eski ? 'Mevcut (geçici) şifreyi yazın.' : yeniSifreHatasi(yeni, tekrar)
    if (yerel) { setHata(yerel); return }
    setGonderiliyor(true)
    setHata(null)
    try {
      await sifreDegistir(eski, yeni)
      onTamam()
    } catch (h) {
      setHata(h?.durum ? h.message : 'Sunucuya bağlanılamıyor. Yeniden deneyin.')
      setGonderiliyor(false)
    }
  }

  return (
    <main className="kartver" data-test="sifre-degistir">
      <header className="kartver-bas">
        <h1>Şifre değiştir</h1>
        <p className="kartver-alt">Devam etmek için kendi şifrenizi belirleyin (en az {EN_KISA_SIFRE} karakter)</p>
      </header>
      <section className="kurulum-kutu">
        <form className="kisisec-form" onSubmit={gonder} noValidate>
          <label className="kisisec-etiket">Mevcut (geçici) şifre
            <input className="kisisec-girdi" type="password" autoComplete="current-password" autoFocus value={eski}
              onChange={(e) => setEski(e.target.value)} data-test="sifre-eski" />
          </label>
          <label className="kisisec-etiket">Yeni şifre
            <input className="kisisec-girdi" type="password" autoComplete="new-password" value={yeni}
              onChange={(e) => setYeni(e.target.value)} data-test="sifre-yeni" />
          </label>
          <label className="kisisec-etiket">Yeni şifre (tekrar)
            <input className="kisisec-girdi" type="password" autoComplete="new-password" value={tekrar}
              onChange={(e) => setTekrar(e.target.value)} data-test="sifre-tekrar" />
          </label>
          {hata && <p className="kartsec-uyari" role="alert" data-test="sifre-hata">{hata}</p>}
          <div className="kisisec-form-dugmeler">
            <button type="button" className="kartver-geri" onClick={onCikis}>Çıkış</button>
            <button type="submit" className="kisisec-ekle" disabled={gonderiliyor} data-test="sifre-gonder">
              {gonderiliyor ? 'Kaydediliyor…' : 'Şifreyi değiştir'}
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}

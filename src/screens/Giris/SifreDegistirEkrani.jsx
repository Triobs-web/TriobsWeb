// Şifre değiştirme: geçici şifreyle ilk giriş (spec §8: o jetonla başka hiçbir uç çalışmaz) ya da hesap menüsünden
// (`gonullu`: "Mevcut şifre", altta "Vazgeç").
// En az 10 karakter, iki kez. Başarıda sunucu bütün oturumları kapatıp yeni jetonlar verir (oturum.js).
// Düzen mobildeki şifre değiştirme ekranıyla aynı: ortada başlık ve açıklama, cam kartta üç alan, altında "Çıkış yap".
import { useState } from 'react'
import { sifreDegistir } from '../../api/oturum.js'
import Simge from '../../components/Simge.jsx'
import SifreAlani from './SifreAlani.jsx'
import './Giris.css'

export const EN_KISA_SIFRE = 10

export function yeniSifreHatasi(yeni, tekrar) {
  if (yeni.length < EN_KISA_SIFRE) return `Yeni şifre en az ${EN_KISA_SIFRE} karakter olmalı.`
  if (yeni !== tekrar) return 'Yeni şifreler aynı değil.'
  return null
}

export default function SifreDegistirEkrani({ onTamam, onCikis, gonullu = false, onVazgec }) {
  const [eski, setEski] = useState('')
  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [hata, setHata] = useState(null)

  async function gonder(e) {
    e.preventDefault()
    if (gonderiliyor) return
    const yerel = !eski ? (gonullu ? 'Mevcut şifreyi yazın.' : 'Mevcut (geçici) şifreyi yazın.') : yeniSifreHatasi(yeni, tekrar)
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
    <main className="giris" data-test="sifre-degistir">
      <div className="giris-ic">
        <h1 className="giris-ad giris-ad--ikincil">Şifrenizi değiştirin</h1>
        <p className="giris-alt">
          {gonullu
            ? 'Değişince diğer cihazlardaki oturumlar kapanır.'
            : 'Geçici şifreyle giriş yaptınız. Devam etmek için kendinize yeni bir şifre belirleyin.'}
        </p>
        <form className="giris-kart" onSubmit={gonder} noValidate>
          <SifreAlani etiket={gonullu ? 'Mevcut şifre' : 'Geçici şifre'} autoComplete="current-password" autoFocus value={eski}
            onChange={(e) => setEski(e.target.value)} data-test="sifre-eski" />
          <SifreAlani etiket="Yeni şifre" ad="Yeni şifreyi" not={`En az ${EN_KISA_SIFRE} karakter.`} autoComplete="new-password"
            value={yeni} onChange={(e) => setYeni(e.target.value)} data-test="sifre-yeni" />
          <SifreAlani etiket="Yeni şifre (tekrar)" ad="Yeni şifreyi" autoComplete="new-password" value={tekrar}
            onChange={(e) => setTekrar(e.target.value)} data-test="sifre-tekrar" />
          {hata && (
            <p className="giris-hata" role="alert" data-test="sifre-hata">
              <Simge ad="uyari" boyut={17} />
              <span>{hata}</span>
            </p>
          )}
          <button type="submit" className="giris-gonder" disabled={gonderiliyor} data-test="sifre-gonder">
            {gonderiliyor ? 'Değiştiriliyor…' : 'Şifreyi değiştir'}
          </button>
        </form>
        {onVazgec
          ? <button type="button" className="giris-hayalet" onClick={onVazgec} data-test="sifre-vazgec">Vazgeç</button>
          : <button type="button" className="giris-hayalet" onClick={onCikis}>Çıkış yap</button>}
      </div>
    </main>
  )
}

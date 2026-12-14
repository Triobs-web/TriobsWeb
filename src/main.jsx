import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Yerel yazı tipi dosyaları (uzak font yasak: etkinlik yerinde internet olmayabilir). Eğik yazı yalnız gerektiğinde iner.
import '@fontsource-variable/chivo-mono'
import '@fontsource-variable/chivo-mono/wght-italic.css'
import './theme/tokens.css'
import './theme/ortak.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

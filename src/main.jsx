import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n' // initialise localization before rendering the UI
import App from './App.jsx'
import UpdateNotice from './components/UpdateNotice.jsx'
import { startAppUpdates } from './appUpdates.js'

if (import.meta.env.PROD) startAppUpdates() // an open tab moves to a new deploy by itself (see appUpdates.js)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <UpdateNotice />
  </StrictMode>,
)

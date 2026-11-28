import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './config/axiosSetup'
import { warmUpBackend } from './config/api'
import App from './App.jsx'

warmUpBackend()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

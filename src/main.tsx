import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/familjen-grotesk'
import '@fontsource-variable/martian-mono'
import './styles/looks.css'
import './styles/base.css'
import './styles/pages.css'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

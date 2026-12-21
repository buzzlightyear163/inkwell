import { useEffect, useState } from 'react'
import { Sidebar } from './components/Sidebar'
import { SignInModal } from './components/SignIn'
import { CoinSheet } from './components/CoinSheet'
import { ReviewModal } from './components/Review'
import { Home } from './pages/Home'
import { usePath } from './lib/router'
import { Footer } from './components/Footer'

export type Look = 'iron' | 'abyss' | 'ledger'
const LOOKS: { id: Look; name: string }[] = [
  { id: 'iron', name: 'A  Iron gall' },
  { id: 'abyss', name: 'B  Abyss' },
  { id: 'ledger', name: 'C  Ledger' },
]
const SHOW_LOOK_PICKER = true

function initialLook(): Look {
  const q = new URLSearchParams(location.search).get('look') as Look | null
  return q && LOOKS.some((l) => l.id === q) ? q : 'iron'
}

export default function App() {
  const path = usePath()
  const [look, setLook] = useState<Look>(initialLook)

  useEffect(() => {
    document.documentElement.dataset.look = look
  }, [look])

  let page = <Home />
  switch (path) {
    default:
      page = <Home />
  }

  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Sidebar />
      <main id="main" className="main">
        {page}
        <Footer />
      </main>
      <SignInModal />
      <CoinSheet />
      <ReviewModal />
      {SHOW_LOOK_PICKER && (
        <div className="look-picker" role="group" aria-label="Design direction">
          {LOOKS.map((l) => (
            <button
              key={l.id}
              className={look === l.id ? 'is-on' : ''}
              onClick={() => {
                setLook(l.id)
                const u = new URL(location.href)
                u.searchParams.set('look', l.id)
                history.replaceState(null, '', u)
              }}
            >
              {l.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

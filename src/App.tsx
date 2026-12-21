import { Sidebar } from './components/Sidebar'
import { SignInModal } from './components/SignIn'
import { CoinSheet } from './components/CoinSheet'
import { ReviewModal } from './components/Review'
import { Toasts } from './components/Toast'
import { Footer } from './components/Footer'
import { usePath } from './lib/router'
import { Home } from './pages/Home'
import { Launch } from './pages/Launch'
import { Launches } from './pages/Launches'
import { BoardPage } from './pages/BoardPage'
import { Status } from './pages/Status'
import { Holders } from './pages/Holders'
import { Docs } from './pages/Docs'

const ROUTES: Record<string, () => JSX.Element> = {
  '/': Home,
  '/launch': Launch,
  '/launches': Launches,
  '/board': BoardPage,
  '/status': Status,
  '/holders': Holders,
  '/docs': Docs,
}

export default function App() {
  const path = usePath().replace(/\/+$/, '') || '/'
  const Page = ROUTES[path] ?? Home
  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Sidebar />
      <main id="main" className="main">
        <Page />
        <Footer />
      </main>
      <SignInModal />
      <CoinSheet />
      <ReviewModal />
      <Toasts />
    </div>
  )
}

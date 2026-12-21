import { LaunchTicket } from '../components/LaunchTicket'
import { StatusStrip, BlockReadout } from '../components/Live'
import { BoardColumns } from '../components/BoardColumns'
import { linkProps } from '../lib/router'
import { useSession } from '../lib/wallet'
import { openSignIn } from '../components/SignIn'
import { useInk } from '../lib/data'
import { num } from '../lib/format'

export function Home() {
  const session = useSession()
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <Masthead />
          <BlockReadout />
          <h1 className="hero-title">
            <span>Launch on Ink.</span> <span>Pay in SOL.</span>
          </h1>
          <SignatureStroke />
          <p className="hero-lead">
            INKWELL is a launch board for Ink, Kraken's L2, that you run from your Solana wallet. Pick a picture, a name and a
            ticker, set an opening buy, and one SOL transaction opens your coin on an Ink curve. The bag lands at your Ink
            address.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary btn-lg" {...linkProps('/launch')}>
              Launch a coin
            </a>
            {session ? (
              <a className="btn btn-secondary btn-lg" {...linkProps('/board')}>
                Open the Ink board
              </a>
            ) : (
              <button className="btn btn-secondary btn-lg" onClick={() => openSignIn()}>
                Sign in with Solana
              </button>
            )}
          </div>
          <RouteLine />
        </div>
        <LaunchTicket />
      </section>

      <StatusStrip />

      <section className="section" aria-labelledby="board-title">
        <div className="section-head">
          <h2 id="board-title">Ink board</h2>
          <p>Live coins on Ink from GeckoTerminal. Tap one to buy it with SOL.</p>
          <a className="section-link" {...linkProps('/board')}>
            Full board
          </a>
        </div>
        <BoardColumns rows={6} />
      </section>
    </>
  )
}

function RouteLine() {
  const stops = [
    { t: 'Your Solana wallet', s: 'One SOL transaction' },
    { t: 'INKWELL route', s: 'Swaps to ETH, relays to Ink' },
    { t: 'Ink curve', s: 'Hookit or InkyPump' },
    { t: 'Your Ink address', s: 'Bag and creator fees' },
  ]
  return (
    <ol className="route" aria-label="How a launch travels">
      {stops.map((x, i) => (
        <li key={x.t} className="route-stop">
          <span className="route-node" aria-hidden="true">
            {i + 1}
          </span>
          <span className="route-t">{x.t}</span>
          <span className="route-s">{x.s}</span>
        </li>
      ))}
    </ol>
  )
}

function SignatureStroke() {
  return (
    <svg className="signature look-only-iron" viewBox="0 0 620 70" preserveAspectRatio="none" aria-hidden="true">
      <path
        className="signature-path"
        d="M6 44c38-22 64-30 92-14 24 14 6 30-8 22-16-9 22-34 64-30 52 5 64 30 120 26 64-5 84-40 140-38 40 2 52 22 92 22 34 0 60-14 102-30"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
      />
      <circle className="signature-dot" cx="608" cy="16" r="6.5" fill="currentColor" />
    </svg>
  )
}

function Masthead() {
  const ink = useInk().data
  const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="masthead look-only-ledger">
      <span>{date}</span>
      <span>Ink edition, block {ink ? num(ink.block) : '…'}</span>
    </div>
  )
}

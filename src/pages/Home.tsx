import { LaunchTicket } from '../components/LaunchTicket'
import { StatusStrip, BlockReadout, tone } from '../components/Live'
import { BoardColumns } from '../components/BoardColumns'
import { linkProps } from '../lib/router'
import { useSession } from '../lib/wallet'
import { openSignIn } from '../components/SignIn'
import { useBoard, type Coin } from '../lib/data'
import { usd, pct, sym } from '../lib/format'
import { TokenAvatar } from '../components/TokenAvatar'
import { openReview } from '../components/Review'
import { openCoin } from '../components/CoinSheet'
import { CONFIG } from '../config'
import { AskBar } from '../components/AskBar'
import { Tape } from '../components/Tape'
import { CaBar } from '../components/CaBar'

export function Home() {
  const session = useSession()
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <BlockReadout />
          <h1 className="hero-title">
            <span>Launch on Ink.</span> <span>Pay in SOL.</span>
          </h1>
          <p className="hero-lead">
            INKWELL is a launch board for Ink, Kraken's L2, that you run from your Solana wallet. Pick a picture, a name and a ticker, set
            an opening buy, and one SOL transaction opens your coin on an Ink curve. The bag lands at your Ink address.
          </p>
          <AskBar />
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
          <CaBar />
        </div>
        <LaunchTicket />
      </section>

      <StatusStrip />

      <section className="section route-section" aria-label="How a launch travels">
        <RouteLine />
      </section>

      <section className="section" aria-labelledby="board-title">
        <div className="section-head">
          <h2 id="board-title">Ink board</h2>
          <p>Live coins on Ink. Tap one to buy it with SOL.</p>
          <a className="section-link" {...linkProps('/board')}>
            Full board
          </a>
        </div>
        <BoardColumns rows={6} />
      </section>

      <Tape rows={12} />

      <QuickBuy />

      <section className="section" aria-labelledby="paid-title">
        <div className="section-head">
          <h2 id="paid-title">Who gets paid</h2>
          <p>A 1% fee on every buy and sell INKWELL routes to Ink, split three ways.</p>
          <a className="section-link" {...linkProps('/holders')}>
            Holder fees
          </a>
        </div>
        <div className="paid-grid">
          <article className="paid-card">
            <span className="paid-n tnum">0.5%</span>
            <h3>${CONFIG.ticker} holders</h3>
            <p>Paid in ETH on Ink from every coin on the board, not from one coin. Your share follows your bag.</p>
          </article>
          <article className="paid-card">
            <span className="paid-n tnum">0.3%</span>
            <h3>Creators</h3>
            <p>Every trade in your coin pays you, straight to the Ink address you launched with.</p>
          </article>
          <article className="paid-card">
            <span className="paid-n tnum">0.2%</span>
            <h3>The route</h3>
            <p>Covers relayer gas on Ink and the refund when a buy on Ink fails, so your SOL comes back.</p>
          </article>
        </div>
      </section>

      <WhyNow />

      <section className="cta-band">
        <h2>Ink is hot. The Solana money just needs a door.</h2>
        <div className="hero-actions">
          <a className="btn btn-primary btn-lg" {...linkProps('/launch')}>
            Launch a coin
          </a>
          <a className="btn btn-secondary btn-lg" {...linkProps('/docs')}>
            Read how it works
          </a>
        </div>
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

const AMOUNTS = [0.05, 0.1, 0.25, 0.5]

function QuickBuy() {
  const board = useBoard()
  const session = useSession()
  const list = board.data?.trending.slice(0, 6) ?? []
  const buy = (c: Coin, sol: number) => {
    const go = () => openReview({ kind: 'buy', coin: c, sol })
    session ? go() : openSignIn(go)
  }
  return (
    <section className="section" aria-labelledby="qb-title">
      <div className="section-head">
        <h2 id="qb-title">Quick buy, trending on Ink</h2>
        <p>Pick an amount. The route turns your SOL into the coin on Ink.</p>
      </div>
      <div className="qb-grid">
        {list.map((c) => (
          <article key={c.pool} className="qb-card">
            <button className="qb-id" onClick={() => openCoin(c)}>
              <TokenAvatar src={c.image} symbol={c.symbol} seed={c.token} size={40} />
              <span className="coin-id">
                <span className="coin-sym">{sym(c.symbol, 12)}</span>
                <span className="coin-name">{sym(c.name, 20)}</span>
              </span>
              <span className="coin-nums">
                <span className="coin-mcap tnum">{usd(c.mcap)}</span>
                <span className={'coin-metric tnum ' + tone(c.ch1h)}>{pct(c.ch1h)} 1h</span>
              </span>
            </button>
            <div className="qb-amounts" role="group" aria-label={`Buy ${c.symbol}`}>
              {AMOUNTS.map((a) => (
                <button key={a} className="preset" onClick={() => buy(c, a)}>
                  {a} SOL
                </button>
              ))}
            </div>
          </article>
        ))}
        {!list.length &&
          Array.from({ length: 6 }).map((_, i) => <div key={i} className="qb-card coin-row is-skeleton" style={{ minHeight: 112 }} />)}
      </div>
    </section>
  )
}

function WhyNow() {
  const board = useBoard().data
  const biggest = board ? [...board.trending, ...board.top].sort((a, b) => (b.mcap ?? 0) - (a.mcap ?? 0))[0] : null
  return (
    <section className="section" aria-labelledby="why-title">
      <div className="section-head">
        <h2 id="why-title">Why Ink, why now</h2>
      </div>
      <div className="why-grid">
        <article className="why-card">
          <span className="why-k tnum">{board ? usd(board.boardVol24) : '…'}</span>
          <p>
            traded in Ink memecoins in the last 24 hours
            {biggest ? `. The biggest right now is ${sym(biggest.symbol, 12)} at ${usd(biggest.mcap)} market cap` : ''}. Live from the
            board.
          </p>
        </article>
        <article className="why-card">
          <span className="why-k">INK in Q1 2027</span>
          <p>Ink Foundation shared the INK tokenomics on 17 December: 1 billion tokens, launch in Q1 2027, airdrop through Kraken Drops.</p>
        </article>
        <article className="why-card">
          <span className="why-k tnum">$715M</span>
          <p>Money on Ink hit a record of about $715M on 15 December. Ink is where the activity is. INKWELL brings Solana wallets to it.</p>
        </article>
      </div>
    </section>
  )
}

import { useSession, signOut } from '../lib/wallet'
import { useTickets, removeTicket, type Ticket } from '../lib/launches'
import { openSignIn } from '../components/SignIn'
import { linkProps } from '../lib/router'
import { TokenAvatar } from '../components/TokenAvatar'
import { compact, short, usd, num, sym } from '../lib/format'
import { VENUES } from '../components/Review'
import { INK_EXPLORER } from '../lib/data'

export function Launches() {
  const session = useSession()
  const tickets = useTickets(session?.address)

  if (!session) {
    return (
      <div className="page">
        <header className="page-head">
          <h1>Your launches</h1>
          <p>Sign in with your Solana wallet to see the launches and buys you saved.</p>
        </header>
        <div className="empty-card">
          <p>Signing in shows a short text in your wallet. It is a signature, not a transaction, so it costs nothing.</p>
          <button className="btn btn-primary btn-lg" onClick={() => openSignIn()}>
            Sign in with Solana
          </button>
        </div>
      </div>
    )
  }

  const launches = tickets.filter((t) => t.kind === 'launch')
  const buys = tickets.filter((t) => t.kind === 'buy')

  return (
    <div className="page">
      <header className="page-head">
        <h1>Your launches</h1>
        <p>Launches and buys you saved from this wallet. Each one is ready to sign.</p>
      </header>

      <section className="session-card" aria-label="Signed-in wallet">
        <div>
          <span className="strip-label">Signed in with {session.wallet === 'phantom' ? 'Phantom' : 'Solflare'}</span>
          <span className="session-addr mono">{short(session.address, 6, 6)}</span>
          <span className="strip-sub">
            Signature verified on this device,{' '}
            {new Date(session.signedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        </div>
        <div className="session-actions">
          <a className="btn btn-primary" {...linkProps('/launch')}>
            New launch
          </a>
          <button className="btn btn-ghost" onClick={() => signOut()}>
            Sign out
          </button>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Launches</h2>
          <p>{launches.length ? `${launches.length} saved` : 'None yet'}</p>
        </div>
        {launches.length ? (
          <div className="ticket-list">
            {launches.map((t) => (
              <TicketCard key={t.id} t={t} />
            ))}
          </div>
        ) : (
          <div className="empty-card">
            <p>Your saved launches show up here with their picture, the route and the estimated bag.</p>
            <a className="btn btn-secondary" {...linkProps('/launch')}>
              Launch a coin
            </a>
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Buys</h2>
          <p>{buys.length ? `${buys.length} saved` : 'None yet'}</p>
        </div>
        {buys.length ? (
          <div className="ticket-list">
            {buys.map((t) => (
              <TicketCard key={t.id} t={t} />
            ))}
          </div>
        ) : (
          <div className="empty-card">
            <p>Pick any coin on the Ink board and buy it with SOL. Saved buys show up here.</p>
            <a className="btn btn-secondary" {...linkProps('/board')}>
              Open the Ink board
            </a>
          </div>
        )}
      </section>
    </div>
  )
}

function TicketCard({ t }: { t: Ticket }) {
  const isLaunch = t.kind === 'launch'
  const title = isLaunch ? t.launch!.name : sym(t.coin!.symbol, 16)
  const tick = isLaunch ? '$' + t.launch!.ticker : sym(t.coin!.symbol, 12)
  return (
    <article className="tcard">
      <div className="tcard-head">
        {isLaunch ? (
          t.launch!.image ? (
            <img className="avatar" src={t.launch!.image} alt="" width={48} height={48} />
          ) : (
            <span className="avatar avatar-gen" style={{ width: 48, height: 48, ['--h' as string]: 262 }}>
              {t.launch!.ticker.slice(0, 2)}
            </span>
          )
        ) : (
          <TokenAvatar src={t.coin!.image} symbol={t.coin!.symbol} seed={t.coin!.token} size={48} />
        )}
        <div className="tcard-id">
          <strong>{title}</strong>
          <span>
            {isLaunch ? `${tick} on ${VENUES[t.launch!.venue].name}` : `Buy on ${t.coin!.dex}`},{' '}
            {new Date(t.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        </div>
        <span className="status-pill">
          <span className="dot dot-ready" aria-hidden="true" />
          Ready to sign
        </span>
      </div>
      <dl className="tcard-stats">
        <div>
          <dt>{isLaunch ? 'Opening buy' : 'Buy'}</dt>
          <dd className="tnum">{t.sol.toFixed(2)} SOL</dd>
        </div>
        <div>
          <dt>You pay</dt>
          <dd className="tnum">{t.totalSol.toFixed(4)} SOL</dd>
        </div>
        <div>
          <dt>Estimated bag</dt>
          <dd className="tnum">
            {t.tokens > 0 ? `${compact(t.tokens)} ${tick}` : 'None'}
            {t.pctSupply ? `, ${num(t.pctSupply * 100, 2)}%` : ''}
          </dd>
        </div>
        <div>
          <dt>{isLaunch ? 'Market cap after buy' : 'Market cap'}</dt>
          <dd className="tnum">{usd(t.mcapAfterUsd)}</dd>
        </div>
        <div className="wide">
          <dt>Delivered to on Ink</dt>
          <dd className="mono">
            <a href={`${INK_EXPLORER}/address/${t.inkAddress}`} target="_blank" rel="noreferrer">
              {short(t.inkAddress, 8, 6)}
            </a>
          </dd>
        </div>
      </dl>
      <div className="tcard-foot">
        <span className="muted">
          Priced at SOL {usd(t.solUsd)}, ETH {usd(t.ethUsd)}. If the buy on Ink fails, the SOL goes back to your wallet.
        </span>
        <button className="link-btn" onClick={() => removeTicket(t.id)}>
          Remove
        </button>
      </div>
    </article>
  )
}

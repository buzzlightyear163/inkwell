import { useRef, useState } from 'react'
import { useBoard, usePrices, useInk, type Coin, type Board, type Prices, type InkStatus } from '../lib/data'
import { dryRun, quickBuy, MODEL, SPLIT } from '../lib/curve'
import { setDraft, cleanTicker } from '../lib/draft'
import { navigate } from '../lib/router'
import { useSession } from '../lib/wallet'
import { openSignIn } from './SignIn'
import { openReview } from './Review'
import { openCoin } from './CoinSheet'
import { TokenAvatar } from './TokenAvatar'
import { usd, pct, age, compact, num, price, sym } from '../lib/format'
import { gwei, tone } from './Live'
import { CONFIG } from '../config'

/* "Ask INKWELL": a command line over the live board. Everything is     */
/* answered in the browser from the same live data the site shows.      */

type Answer =
  | { kind: 'text'; title: string; body: string; action?: { label: string; run: () => void } }
  | { kind: 'coins'; title: string; coins: Coin[]; metric: (c: Coin) => string }
  | { kind: 'buy'; coin: Coin; sol: number }
  | { kind: 'launch'; ticker: string; sol: number }

const EXAMPLES = [
  'newest coins on Ink',
  'launch INKCAT with 0.25 SOL',
  'buy 0.1 SOL of HKT',
  'trending right now',
  'price of SOL and ETH',
  'Ink gas',
]

function findCoin(board: Board | undefined, q: string): Coin | null {
  if (!board) return null
  const s = q.replace(/^\$/, '').toLowerCase()
  const all = [...board.trending, ...board.top, ...board.fresh]
  return (
    all.find((c) => c.symbol.replace(/^\$/, '').toLowerCase() === s) ??
    all.find((c) => c.name.toLowerCase() === s) ??
    all.find((c) => c.token === s) ??
    null
  )
}

function parse(input: string, board?: Board, prices?: Prices, ink?: InkStatus): Answer {
  const q = input.trim()
  const l = q.toLowerCase()
  const solIn = (m: string | undefined, d: number) => Math.max(0, Math.min(Number(m ?? d) || d, 1))

  // launch TICKER (with) 0.25 SOL
  let m = l.match(/^(?:launch|create|deploy|make)\s+(?:a\s+coin\s+)?(?:called\s+)?\$?([a-z0-9]{2,10})\b(?:.*?(\d*\.?\d+)\s*sol)?/)
  const STOP = new Set(['a', 'an', 'my', 'coin', 'token', 'with', 'for', 'on', 'ink', 'now', 'it'])
  if (m && !STOP.has(m[1])) return { kind: 'launch', ticker: cleanTicker(m[1]), sol: solIn(m[2], 0.25) }
  if (/^(launch|create)\b/.test(l)) return { kind: 'launch', ticker: '', sol: solIn(l.match(/(\d*\.?\d+)\s*sol/)?.[1], 0.25) }

  // buy 0.1 SOL of HKT  |  buy HKT with 0.1 SOL  |  ape HKT
  m = l.match(/^(?:buy|ape|get)\s+(\d*\.?\d+)\s*sol\s+(?:of\s+|in\s+|worth\s+of\s+)?\$?([\w.]+)/)
  let ticker: string | undefined = m?.[2]
  let amt: string | undefined = m?.[1]
  if (!m) {
    m = l.match(/^(?:buy|ape|get)\s+\$?([\w.]+)(?:\s+(?:with|for)\s+(\d*\.?\d+)\s*sol)?/)
    ticker = m?.[1]
    amt = m?.[2]
  }
  if (ticker) {
    const c = findCoin(board, ticker)
    if (!c)
      return {
        kind: 'text',
        title: `No ${ticker.toUpperCase()} on the Ink board right now`,
        body: 'Check the spelling, or open the full board to search by name or 0x address.',
        action: { label: 'Open the Ink board', run: () => navigate('/board') },
      }
    return { kind: 'buy', coin: c, sol: Math.max(0.01, Math.min(Number(amt ?? 0.1) || 0.1, 5)) }
  }

  if (/\b(new|newest|latest|fresh|just launched)\b/.test(l))
    return { kind: 'coins', title: 'Newest coins on Ink', coins: board?.fresh.slice(0, 5) ?? [], metric: (c) => `${age(c.created)} old` }
  if (/\b(trend|trending|hot|pumping|movers?)\b/.test(l))
    return {
      kind: 'coins',
      title: 'Trending on Ink, last hour',
      coins: board?.trending.slice(0, 5) ?? [],
      metric: (c) => `${pct(c.ch1h)} 1h`,
    }
  if (/\b(volume|most traded|top|biggest)\b/.test(l))
    return {
      kind: 'coins',
      title: 'Most traded on Ink, 24 hours',
      coins: board?.top.slice(0, 5) ?? [],
      metric: (c) => `${usd(c.vol24)} vol`,
    }

  if (/\b(gas|block|chain|status|rpc)\b/.test(l)) {
    const swap = ink && prices ? ((ink.gasPriceGwei * 150_000) / 1e9) * prices.eth : null
    return {
      kind: 'text',
      title: ink ? `Ink is at block ${num(ink.block)}` : 'Reading Ink…',
      body: ink
        ? `Gas is ${gwei(ink.gasPriceGwei)}, so a swap on Ink costs ${swap != null && swap < 0.01 ? 'under $0.01' : usd(swap)}. Blocks land about every second.`
        : 'The Ink RPC has not answered yet.',
      action: { label: 'Open Ink status', run: () => navigate('/status') },
    }
  }
  if (/\b(price|sol|eth|solana|ethereum)\b/.test(l) && prices)
    return {
      kind: 'text',
      title: `SOL ${price(prices.sol)}, ETH ${price(prices.eth)}`,
      body: `1 SOL buys ${(prices.sol / prices.eth).toFixed(5)} ETH on Ink before fees. SOL ${pct(prices.sol24)} and ETH ${pct(prices.eth24)} in 24 hours.`,
    }
  if (/\b(fee|fees|holder|holders|earn|paid|pay|split|creator)\b/.test(l))
    return {
      kind: 'text',
      title: `1% per routed trade, ${SPLIT.holders * 100}% of it to $${CONFIG.ticker} holders`,
      body: `Holders get ${(MODEL.platformFee * SPLIT.holders * 100).toFixed(1)}% of every buy and sell INKWELL routes, in ETH on Ink. Creators get ${(MODEL.platformFee * SPLIT.creator * 100).toFixed(1)}% of trades in their coin. The rest pays relayer gas and refunds.`,
      action: { label: 'Open holder fees', run: () => navigate('/holders') },
    }
  if (/\b(how|what|why|help|work)\b/.test(l))
    return {
      kind: 'text',
      title: 'One SOL transaction opens your coin on Ink',
      body: 'INKWELL swaps your SOL to ETH, relays it to Ink, creates the coin on InkyPump or Hookit and sends the bag to your Ink address. No bridge, no new wallet, no ETH.',
      action: { label: 'Read the docs', run: () => navigate('/docs') },
    }

  const c = findCoin(board, q)
  if (c) return { kind: 'coins', title: `${sym(c.symbol)} on Ink`, coins: [c], metric: (x) => `${pct(x.ch1h)} 1h, ${usd(x.vol24)} vol` }

  return {
    kind: 'text',
    title: 'Try a launch, a buy or a question about Ink',
    body: 'For example: "launch INKCAT with 0.25 SOL", "buy 0.1 SOL of HKT", "newest coins on Ink" or "Ink gas".',
  }
}

export function AskBar() {
  const board = useBoard().data
  const prices = usePrices().data
  const ink = useInk().data
  const session = useSession()
  const [q, setQ] = useState('')
  const [ans, setAns] = useState<Answer | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const ask = (text: string) => {
    setQ(text)
    setAns(parse(text, board, prices, ink))
  }

  return (
    <div className="ask">
      <form
        className="ask-bar"
        onSubmit={(e) => {
          e.preventDefault()
          if (q.trim()) ask(q)
        }}
      >
        <label htmlFor="ask-input" className="ask-prompt">
          Ask INKWELL
        </label>
        <input
          id="ask-input"
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="buy 0.1 SOL of HKT"
          autoComplete="off"
          spellCheck={false}
        />
        <button className="btn btn-primary btn-sm" type="submit">
          Ask
        </button>
      </form>
      <div className="ask-examples" aria-label="Examples">
        {EXAMPLES.map((x) => (
          <button key={x} type="button" className="ask-chip" onClick={() => ask(x)}>
            {x}
          </button>
        ))}
      </div>
      {ans && (
        <div className="ask-answer" role="status">
          <AnswerView ans={ans} signedIn={!!session} prices={prices} ink={ink} />
        </div>
      )}
    </div>
  )
}

function AnswerView({ ans, signedIn, prices, ink }: { ans: Answer; signedIn: boolean; prices?: Prices; ink?: InkStatus }) {
  if (ans.kind === 'text')
    return (
      <>
        <strong className="ask-title">{ans.title}</strong>
        <p>{ans.body}</p>
        {ans.action && (
          <button className="link-btn" onClick={ans.action.run}>
            {ans.action.label}
          </button>
        )}
      </>
    )
  if (ans.kind === 'coins')
    return (
      <>
        <strong className="ask-title">{ans.title}</strong>
        {ans.coins.length ? (
          <ul className="ask-coins">
            {ans.coins.map((c) => (
              <li key={c.pool}>
                <button onClick={() => openCoin(c)}>
                  <TokenAvatar src={c.image} symbol={c.symbol} seed={c.token} size={26} />
                  <span className="coin-sym">{sym(c.symbol, 12)}</span>
                  <span className="tnum">{usd(c.mcap)}</span>
                  <span className={'muted tnum ' + tone(c.ch1h)}>{ans.metric(c)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>The board is still loading. Ask again in a moment.</p>
        )}
      </>
    )
  if (ans.kind === 'buy') {
    const est = prices ? quickBuy(ans.sol, prices.sol, ans.coin.priceUsd, ans.coin.liq) : null
    const go = () => openReview({ kind: 'buy', coin: ans.coin, sol: ans.sol })
    return (
      <>
        <strong className="ask-title">
          Buy {ans.sol} SOL of {sym(ans.coin.symbol, 12)}
        </strong>
        <p>
          {est
            ? `About ${compact(est.tokens)} ${sym(ans.coin.symbol, 12)} at ${usd(ans.coin.mcap)} market cap, ${(est.impact * 100).toFixed(2)}% price impact. `
            : ''}
          Trades on {ans.coin.dex}. The bag lands at your Ink address.
        </p>
        <div className="ask-actions">
          <button className="btn btn-primary btn-sm" onClick={() => (signedIn ? go() : openSignIn(go))}>
            {signedIn ? 'Review buy' : 'Sign in to buy'}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => openCoin(ans.coin)}>
            See the coin
          </button>
        </div>
      </>
    )
  }
  const run = prices ? dryRun(ans.sol, prices.sol, prices.eth, ink?.gasPriceGwei ?? 0.001) : null
  const T = ans.ticker ? '$' + ans.ticker : 'your coin'
  return (
    <>
      <strong className="ask-title">
        Launch {T} with {ans.sol} SOL
      </strong>
      <p>
        {run && ans.sol > 0
          ? `Estimated bag ${compact(run.tokens)} ${ans.ticker ? T : 'tokens'}, ${num(run.pctSupply * 100, 2)}% of supply. Market cap after your buy ${usd(run.mcapAfterUsd, { digits: 2 })}. You pay ${run.totalSol.toFixed(4)} SOL in total.`
          : 'Your coin opens on an Ink curve with no opening buy.'}
      </p>
      <div className="ask-actions">
        <button
          className="btn btn-primary btn-sm"
          onClick={() => {
            setDraft({ ...(ans.ticker ? { ticker: ans.ticker } : {}), openSol: ans.sol })
            navigate('/launch')
          }}
        >
          Finish the launch
        </button>
      </div>
    </>
  )
}

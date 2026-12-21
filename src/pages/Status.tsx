import { useEffect, useState } from 'react'
import { useInk, usePrices, useBoard, inkRpc, INK_CHAIN_ID, INK_EXPLORER } from '../lib/data'
import { num, price, usd, age } from '../lib/format'
import { gwei, useNow } from '../components/Live'

type Blk = { n: number; ts: number; txs: number; gasUsed: number; gasLimit: number; baseFee: number | null }

function useRecentBlocks(head?: number) {
  const [blocks, setBlocks] = useState<Blk[]>([])
  useEffect(() => {
    if (!head) return
    let live = true
    const want = Array.from({ length: 10 }, (_, i) => head - i)
    inkRpc(want.map((n) => ({ method: 'eth_getBlockByNumber', params: ['0x' + n.toString(16), false] })))
      .then((res: any[]) => {
        if (!live) return
        setBlocks(
          res.filter(Boolean).map((b) => ({
            n: parseInt(b.number, 16),
            ts: parseInt(b.timestamp, 16) * 1000,
            txs: b.transactions.length,
            gasUsed: parseInt(b.gasUsed, 16),
            gasLimit: parseInt(b.gasLimit, 16),
            baseFee: b.baseFeePerGas ? parseInt(b.baseFeePerGas, 16) / 1e9 : null,
          })),
        )
      })
      .catch(() => {})
    return () => {
      live = false
    }
    // refresh the table every ~5 blocks
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [head ? Math.floor(head / 5) : 0])
  return blocks
}

function useRpcHealth() {
  const [rows, setRows] = useState<{ url: string; ms: number | null; ok: boolean }[]>([])
  useEffect(() => {
    const urls = ['https://rpc-gel.inkonchain.com', 'https://rpc-qnd.inkonchain.com']
    const run = () =>
      Promise.all(
        urls.map(async (url) => {
          const t0 = performance.now()
          try {
            const r = await fetch(url, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }),
            })
            const j = await r.json()
            return { url, ms: Math.round(performance.now() - t0), ok: parseInt(j.result, 16) === INK_CHAIN_ID }
          } catch {
            return { url, ms: null, ok: false }
          }
        }),
      ).then(setRows)
    run()
    const t = setInterval(run, 20_000)
    return () => clearInterval(t)
  }, [])
  return rows
}

export function Status() {
  const ink = useInk()
  const prices = usePrices().data
  const board = useBoard().data
  const now = useNow(1000)
  const b = ink.data
  const blocks = useRecentBlocks(b?.block)
  const rpc = useRpcHealth()
  const avgBlock =
    blocks.length > 1 ? (blocks[0].ts - blocks[blocks.length - 1].ts) / 1000 / (blocks[0].n - blocks[blocks.length - 1].n) : null
  const tps = blocks.length > 1 && avgBlock ? blocks.reduce((a, x) => a + x.txs, 0) / blocks.length / avgBlock : null
  const ethPerTx = b && prices ? ((b.gasPriceGwei * 150_000) / 1e9) * prices.eth : null

  return (
    <div className="page">
      <header className="page-head">
        <h1>Ink status</h1>
        <p>Read straight from Ink's public RPC, chain {INK_CHAIN_ID}. This is what a launch through INKWELL lands on.</p>
      </header>

      <div className="stat-grid">
        <div className="stat-card stat-hero">
          <span className="readout-label">Latest block</span>
          <span className="readout-digits big">{b ? num(b.block) : '…'}</span>
          <span className="strip-sub">
            {b ? `${Math.max(0, Math.round((now - b.blockTime) / 1000))}s ago, ${b.txs} transactions` : 'connecting'}
          </span>
        </div>
        <div className="stat-card">
          <span className="strip-label">Gas price</span>
          <span className="strip-value tnum">{b ? gwei(b.gasPriceGwei) : '…'}</span>
          <span className="strip-sub">{b?.baseFeeGwei != null ? `Base fee ${gwei(b.baseFeeGwei)}` : ''}</span>
        </div>
        <div className="stat-card">
          <span className="strip-label">A swap on Ink costs about</span>
          <span className="strip-value tnum">{ethPerTx != null ? (ethPerTx < 0.01 ? '<$0.01' : usd(ethPerTx)) : '…'}</span>
          <span className="strip-sub">150,000 gas at live price</span>
        </div>
        <div className="stat-card">
          <span className="strip-label">Block time</span>
          <span className="strip-value tnum">{avgBlock ? avgBlock.toFixed(2) + 's' : '…'}</span>
          <span className="strip-sub">average of the last 10 blocks</span>
        </div>
        <div className="stat-card">
          <span className="strip-label">ETH and SOL</span>
          <span className="strip-value tnum">{prices ? price(prices.eth) : '…'}</span>
          <span className="strip-sub">{prices ? `SOL ${price(prices.sol)}, 1 SOL = ${(prices.sol / prices.eth).toFixed(5)} ETH` : ''}</span>
        </div>
        <div className="stat-card">
          <span className="strip-label">Throughput</span>
          <span className="strip-value tnum">{tps != null ? tps.toFixed(1) + ' tx/s' : '…'}</span>
          <span className="strip-sub">over the last 10 blocks</span>
        </div>
        <div className="stat-card">
          <span className="strip-label">Ink memecoin volume, 24h</span>
          <span className="strip-value tnum">{board ? usd(board.boardVol24) : '…'}</span>
          <span className="strip-sub">top {board?.top.length ?? '…'} coins on the board</span>
        </div>
      </div>

      <div className="two-col">
        <section className="panel">
          <h2 className="panel-title">Recent blocks</h2>
          <div className="table-wrap">
            <table className="board-table compact">
              <thead>
                <tr>
                  <th scope="col">Block</th>
                  <th scope="col">Age</th>
                  <th scope="col">Transactions</th>
                  <th scope="col">Gas used</th>
                  <th scope="col">Base fee</th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((x) => (
                  <tr key={x.n}>
                    <td className="tnum">
                      <a href={`${INK_EXPLORER}/block/${x.n}`} target="_blank" rel="noreferrer">
                        {num(x.n)}
                      </a>
                    </td>
                    <td className="tnum">{age(x.ts, now)}</td>
                    <td className="tnum">{x.txs}</td>
                    <td className="tnum">{((x.gasUsed / x.gasLimit) * 100).toFixed(1)}%</td>
                    <td className="tnum">{x.baseFee != null ? gwei(x.baseFee) : '–'}</td>
                  </tr>
                ))}
                {!blocks.length && (
                  <tr>
                    <td colSpan={5} className="coin-empty">
                      Reading blocks from Ink…
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel">
          <h2 className="panel-title">Connections</h2>
          <ul className="conn">
            {rpc.map((r) => (
              <li key={r.url}>
                <span className={'dot ' + (r.ok ? 'dot-live' : 'dot-down')} aria-hidden="true" />
                <span className="conn-name">{new URL(r.url).host}</span>
                <span className="conn-meta tnum">{r.ok ? `${r.ms} ms` : 'not answering'}</span>
              </li>
            ))}
            <li>
              <span className={'dot ' + (board ? 'dot-live' : 'dot-down')} aria-hidden="true" />
              <span className="conn-name">api.geckoterminal.com</span>
              <span className="conn-meta">Ink board</span>
            </li>
            <li>
              <span className={'dot ' + (prices ? 'dot-live' : 'dot-down')} aria-hidden="true" />
              <span className="conn-name">{prices?.source === 'GeckoTerminal' ? 'api.geckoterminal.com' : 'api.coingecko.com'}</span>
              <span className="conn-meta">SOL and ETH</span>
            </li>
          </ul>
          <dl className="facts">
            <div>
              <dt>Network</dt>
              <dd>Ink, Kraken's L2 on the OP Stack</dd>
            </div>
            <div>
              <dt>Chain ID</dt>
              <dd className="tnum">{INK_CHAIN_ID}</dd>
            </div>
            <div>
              <dt>Gas token</dt>
              <dd>ETH</dd>
            </div>
            <div>
              <dt>Explorer</dt>
              <dd>
                <a href={INK_EXPLORER} target="_blank" rel="noreferrer">
                  explorer.inkonchain.com
                </a>
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  )
}

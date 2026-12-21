import { MODEL, SPLIT } from '../lib/curve'
import { num } from '../lib/format'
import { INK_CHAIN_ID } from '../lib/data'
import { CONFIG } from '../config'

const SECTIONS = [
  { id: 'what', t: 'What INKWELL is' },
  { id: 'launch', t: 'How a launch works' },
  { id: 'buy', t: 'Buying Ink coins with SOL' },
  { id: 'address', t: 'Your Ink address' },
  { id: 'fees', t: 'Fees and who gets paid' },
  { id: 'curve', t: 'The curve model' },
  { id: 'signin', t: 'Signing in' },
  { id: 'refunds', t: 'Refunds' },
  { id: 'data', t: 'Where the data comes from' },
  { id: 'faq', t: 'Questions' },
]

export function Docs() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Docs</h1>
        <p>How INKWELL takes a Solana wallet onto Ink, who gets paid, and what every number on the site is based on.</p>
      </header>
      <div className="docs">
        <nav className="docs-toc" aria-label="On this page">
          {SECTIONS.map((s) => (
            <a key={s.id} href={'#' + s.id}>
              {s.t}
            </a>
          ))}
        </nav>
        <article className="docs-body">
          <section id="what">
            <h2>What INKWELL is</h2>
            <p>
              INKWELL is a launch board for Ink, Kraken's L2. You run it from your Solana wallet. You can launch a coin on an Ink curve or
              buy any coin trading on Ink, and you pay in SOL. There is no bridge to use, no EVM wallet to fund and no ETH to buy first.
            </p>
            <p>
              Ink memecoins are moving and the money behind them is on Ink, but most memecoin traders sit on Solana. INKWELL is the door
              between the two.
            </p>
          </section>

          <section id="launch">
            <h2>How a launch works</h2>
            <ol>
              <li>Sign in with Phantom or Solflare. Your wallet signs a short text, which proves the address is yours.</li>
              <li>Pick a picture, a name and a ticker, choose InkyPump or Hookit, and set an opening buy between 0 and 1 SOL.</li>
              <li>Enter the Ink address that should receive your bag and your creator fees.</li>
              <li>Check the dry run: the bag, the market cap after your buy and every fee, priced live.</li>
              <li>Review and save the launch. One SOL transaction from your wallet carries the whole launch.</li>
              <li>
                INKWELL swaps the SOL to ETH and relays it to Ink. The curve creates your coin, makes the opening buy and sends the bag to
                your Ink address.
              </li>
            </ol>
          </section>

          <section id="buy">
            <h2>Buying Ink coins with SOL</h2>
            <p>
              Every coin on the Ink board can be bought with SOL. Pick a coin, choose an amount and review the buy. The route swaps your SOL
              to ETH, buys the coin on its Ink pool and sends the tokens to your Ink address. The estimate uses the coin's live price and
              pool depth.
            </p>
          </section>

          <section id="address">
            <h2>Your Ink address</h2>
            <p>
              Ink is an EVM chain, so your Ink address starts with 0x. Any EVM wallet works: MetaMask, Rabby, Kraken Wallet and others.
              INKWELL checks the checksum, reads the address on Ink and warns you if it is a contract. Tokens and creator fees go to this
              address, so copy it from your wallet rather than typing it.
            </p>
          </section>

          <section id="fees">
            <h2>Fees and who gets paid</h2>
            <p>
              INKWELL charges {MODEL.platformFee * 100}% on every buy and sell it routes. The swap and relay to Ink costs about{' '}
              {MODEL.routeFee * 100}%. A new coin also pays the Ink curve's create fee of {MODEL.launchFeeEth} ETH plus Ink gas, which is a
              fraction of a cent.
            </p>
            <table className="cost docs-table">
              <tbody>
                <tr>
                  <th scope="row">${CONFIG.ticker} holders</th>
                  <td>{SPLIT.holders * 100}% of the fee, paid in ETH on Ink</td>
                </tr>
                <tr>
                  <th scope="row">The coin's creator</th>
                  <td>{SPLIT.creator * 100}% of the fee on their coin, sent to their Ink address</td>
                </tr>
                <tr>
                  <th scope="row">The route</th>
                  <td>{SPLIT.treasury * 100}% for relayer gas and refunds</td>
                </tr>
              </tbody>
            </table>
            <p>
              Holders are paid from the whole board: every coin launched or bought through INKWELL counts, not just one. Your share is your
              ${CONFIG.ticker} balance over the total supply. Set your payout address on the Holder fees page.
            </p>
          </section>

          <section id="curve">
            <h2>The curve model</h2>
            <p>The dry run uses a pump-style constant-product curve priced in ETH:</p>
            <table className="cost docs-table">
              <tbody>
                <tr>
                  <th scope="row">Supply</th>
                  <td className="tnum">{num(MODEL.supply)} tokens</td>
                </tr>
                <tr>
                  <th scope="row">Virtual reserves</th>
                  <td className="tnum">
                    {MODEL.vEth} ETH and {num(MODEL.vTok)} tokens
                  </td>
                </tr>
                <tr>
                  <th scope="row">Tokens on the curve</th>
                  <td className="tnum">{num(MODEL.curveTokens)}</td>
                </tr>
                <tr>
                  <th scope="row">Graduation</th>
                  <td className="tnum">{MODEL.gradEth} ETH raised</td>
                </tr>
                <tr>
                  <th scope="row">Start market cap</th>
                  <td className="tnum">{((MODEL.vEth / MODEL.vTok) * MODEL.supply).toFixed(3)} ETH</td>
                </tr>
              </tbody>
            </table>
            <p>
              Tokens out = virtual tokens − (virtual ETH × virtual tokens) ÷ (virtual ETH + ETH in). The ETH in is your opening buy after
              fees, converted at live SOL and ETH prices. The result is an estimate: other buys landing first change the price.
            </p>
          </section>

          <section id="signin">
            <h2>Signing in</h2>
            <p>
              INKWELL only ever asks your wallet to sign a plain sign-in text. It is not a transaction. It costs nothing, moves no funds and
              gives INKWELL no access to your wallet. The text names this site, your address, a random nonce and the time, so it cannot be
              reused elsewhere. The site checks the signature on your device and keeps you signed in for seven days.
            </p>
          </section>

          <section id="refunds">
            <h2>Refunds</h2>
            <p>
              If the buy on Ink fails, for example because the curve has moved past your price, the SOL goes back to your wallet. The route
              share of the fee covers the gas for that.
            </p>
          </section>

          <section id="data">
            <h2>Where the data comes from</h2>
            <ul>
              <li>
                Ink board: GeckoTerminal, network ink, with logos from DexScreener. Majors, stablecoins and tokenized stocks are filtered
                out.
              </li>
              <li>Ink status: Ink's public RPC, chain {INK_CHAIN_ID}, at rpc-gel.inkonchain.com with rpc-qnd.inkonchain.com as backup.</li>
              <li>SOL and ETH prices: CoinGecko, with GeckoTerminal as backup.</li>
            </ul>
            <p>The Ink board lists coins trading on Ink. A coin shows under Launched through INKWELL only once it was launched here.</p>
          </section>

          <section id="faq">
            <h2>Questions</h2>
            <h3>Do I need ETH or an EVM wallet with funds?</h3>
            <p>No. You need an Ink address to receive tokens, which any EVM wallet gives you for free. You pay everything in SOL.</p>
            <h3>Can I sell from INKWELL?</h3>
            <p>Your tokens sit at your Ink address, so you can sell them on any Ink DEX with that wallet.</p>
            <h3>Which curve should I pick?</h3>
            <p>
              InkyPump graduates to InkySwap with burned LP. Hookit launches through a Uniswap v4 hook and graduates to Uniswap v4. Both use
              the same dry-run model on this site.
            </p>
            <h3>Is ${CONFIG.ticker} on Ink?</h3>
            <p>No. ${CONFIG.ticker} trades on Solana, on pump.fun. Holder fees are paid in ETH on Ink to the payout address you set.</p>
          </section>
        </article>
      </div>
    </div>
  )
}

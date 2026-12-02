// Volatility-Normalized Momentum Rider — stocks-race-24h-20261202-0400.
//
// Trades NVDAX, QQQX, SPYX and TSLAX against USDC on 1-minute bars.
// Entry: the 25-bar return's z-score against its trailing 120-bar
// distribution exceeds 0.75. Exit: a 0.8% trailing stop below the peak
// close since entry. Long-only; each buy spends at most 50% of equity.
// All decisions are deterministic functions of the bars seen so far:
// no clock, no randomness, no environment reads. Prices are kept as
// float64 closes (raw close / 10^price_scale), the same arithmetic the
// reference Python model uses, so the dev-window behaviour matches it.

import { runBars, type BarsState, type Batch, type OrderInput } from './vendor/makefun-bars.ts';

const SYMBOLS = ['NVDAX', 'QQQX', 'SPYX', 'TSLAX'] as const;
const LOOKBACK = 25; // bars for the momentum return
const VOL_WINDOW = 120; // bars for the z-score distribution
const Z_THRESHOLD = 0.75; // buy when the z-score exceeds this
const TRAIL_PCT = 0.8; // trailing stop: percent below the peak close
const MAX_SLIPPAGE_BPS = 200; // 2%: above the largest 1-minute move in dev (79 bps)

// Close history per symbol, scored bars only (warm-up bars excluded),
// as USDC prices (raw close / 10^price_scale).
const closes = new Map<string, number[]>();
// Trailing-stop peak close per symbol since entry (null while flat).
const peak = new Map<string, number | null>();

// Z-score of the latest LOOKBACK-bar return against the trailing
// VOL_WINDOW-bar distribution of LOOKBACK-bar returns. Returns null
// before enough history exists (fewer than VOL_WINDOW + LOOKBACK bars)
// or when the distribution is degenerate (zero spread).
function zScore(hist: number[]): number | null {
  const k = hist.length - 1;
  if (k < VOL_WINDOW + LOOKBACK) return null;
  let mu = 0;
  const rets: number[] = [];
  for (let j = k - VOL_WINDOW; j < k; j++) {
    const r = hist[j] / hist[j - LOOKBACK] - 1;
    rets.push(r);
    mu += r;
  }
  mu /= VOL_WINDOW;
  let vsum = 0;
  for (const r of rets) {
    const d = r - mu;
    vsum += d * d;
  }
  const sd = Math.sqrt(vsum / VOL_WINDOW);
  if (!(sd > 0)) return null;
  const cur = hist[k] / hist[k - LOOKBACK] - 1;
  return (cur - mu) / sd;
}

await runBars({
  onBatch(state: BarsState, batch: Batch): OrderInput[] {
    // Record this batch's closes (scored bars only) before deciding.
    if (!state.warmingUp) {
      for (const b of batch.bars) {
        const scale = state.symbols.get(b.symbol)?.price_scale ?? 7;
        const arr = closes.get(b.symbol) ?? [];
        arr.push(Number(BigInt(b.c)) / 10 ** scale);
        closes.set(b.symbol, arr);
      }
    }
    if (state.warmingUp) return [];
    const orders: OrderInput[] = [];
    const minNotional = BigInt(state.hello.fees.min_notional_quote_units);
    let remainingCash = state.cash;
    for (const sym of SYMBOLS) {
      const hist = closes.get(sym);
      if (hist === undefined || hist.length === 0) continue;
      const price = hist[hist.length - 1];
      const pos = state.positions.get(sym);
      if (pos !== undefined && pos.qty > 0n) {
        // Holding: track the peak close, exit on the trailing stop.
        const prev = peak.get(sym) ?? null;
        const np = prev === null || price > prev ? price : prev;
        peak.set(sym, np);
        if (price <= np * (1 - TRAIL_PCT / 100)) {
          orders.push({ side: 'sell', symbol: sym, qty: pos.qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
          peak.set(sym, null);
        }
      } else {
        // Flat: reset the peak, buy when the z-score fires. Size the buy
        // by the harness's own weight cap for the symbol (50% of equity
        // while flat), never more than the cash left for this reply.
        peak.set(sym, null);
        const z = zScore(hist);
        if (z !== null && z > Z_THRESHOLD) {
          const room = state.weightRoom(sym);
          const amount = room < remainingCash ? room : remainingCash;
          if (amount >= minNotional) {
            orders.push({ side: 'buy', symbol: sym, notional_quote_units: amount, max_slippage_bps: MAX_SLIPPAGE_BPS });
            remainingCash -= amount;
          }
        }
      }
    }
    return orders;
  },
});

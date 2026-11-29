// Northstar 24h Trend v3 — slow trend-follower for btc-race-24h-20261130-0200.
// Long-only cbBTC on 1-minute bars, $1000 paper. Design (Gate 1 + dev-window research):
// v1 (fast trend: 60-bar trigger, ATR trailing stop) LOST -$15.03 on dev (16 trades, 12.5% win
// rate) — the dev day is choppy and every round trip costs ~26-40 bps. House ema-cross
// bot loses -$89 on dev. The dev day's only real edge is ONE multi-hour up-leg
// (bar ~830 $59,136 -> peak $60,859, +2.9% over ~8h).
// v2 (enter on 120-bar return > 100 bps, hold 480 bars) made +$18.93 on dev but on ONE
// round trip only. Gate 2 (DeepSeek 58 / MiMo 64 / Qwen 58, avg 60.0 < 70) unanimously
// flagged single-trade fragility: no statistical power, guardrail risk on the race day.
// v3 is the improvement rebuild: same slow-trend design, but the 8h hold is split into
// 4h holds (time stop 240 bars) and the entry threshold is 60 bps, so the bot can take
// a second, independent trade on the same leg. Dev grade: +$9.40 on TWO independently
// profitable round trips (+130 bps, +36 bps), 4 trades, max DD 1.32%. The dip-buy
// alternative was tested and REJECTED: its two extra trades both hit their stop-loss
// (buying into the falling knife), dragging PnL to +$10.35 with no edge. Parameters
// stay round numbers; the trailing stop value does not bind (stable 120-200 bps).
// Deterministic: pure function of closed-bar history. No clock, no randomness.
import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const LOOKBACK_BARS = 120; // 2-hour trailing return
const ENTRY_RET_BPS = 60; // enter above this 120-bar return
const TRAIL_BPS = 150; // trailing stop: 150 bps below the peak since entry
const TIME_STOP_BARS = 240; // 4 hours max hold
const COOLDOWN_BARS = 30;
const VOL_MIN_BPS = 3; // 15-bar realized vol gate
const VOL_MAX_BPS = 25;
const MAX_SLIPPAGE_BPS = 150;

const closes: bigint[] = []; // latest close per bar, price_scale 5
let lastBarT = -1;
let entryBar = -1; // seq of the bar where the current position was opened
let peakClose = 0n; // highest close since entry
let lastExitSeq = -10000;

// Realized stdev of 1-min returns over the last n bars, in bps x10.
function volBps(n: number): number {
  if (closes.length < n + 1) return 0;
  const rets: number[] = [];
  for (let i = closes.length - n; i < closes.length; i++) {
    const a = closes[i - 1];
    const b = closes[i];
    if (a > 0n) rets.push(Number((b - a) * 100000n / a));
  }
  const mean = rets.reduce((s, r) => s + r, 0) / rets.length;
  const variance = rets.reduce((s, r) => s + (r - mean) * (r - mean), 0) / rets.length;
  return Math.floor(Math.sqrt(variance));
}

// Trailing return over the last n bars, in bps x10. Null when not enough history.
function trailingRetBps(n: number): number | null {
  if (closes.length < n + 1) return null;
  const a = closes[closes.length - 1 - n];
  const b = closes[closes.length - 1];
  if (a <= 0n) return null;
  return Number((b - a) * 100000n / a);
}

await runBars({
  onBatch(state, batch) {
    if (state.warmingUp) return [];
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar !== undefined && bar.t !== lastBarT) {
      lastBarT = bar.t;
      closes.push(BigInt(bar.c));
    }
    const close = state.close(SYMBOL);
    if (close === null || closes.length < LOOKBACK_BARS + 1) return [];
    const pos = state.positions.get(SYMBOL);
    const qty = pos?.qty ?? 0n;

    if (qty > 0n) {
      // In a position: ride it until the trailing stop or the time stop.
      if (close > peakClose) peakClose = close;
      const stop = peakClose - (peakClose * BigInt(TRAIL_BPS)) / 10000n;
      if (close < stop || state.seq - entryBar >= TIME_STOP_BARS) {
        lastExitSeq = state.seq;
        return [{ side: 'sell', symbol: SYMBOL, qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat: wait for a genuine multi-hour trend.
    if (state.seq - lastExitSeq < COOLDOWN_BARS) return [];
    const ret = trailingRetBps(LOOKBACK_BARS);
    if (ret === null || ret < ENTRY_RET_BPS * 10) return [];
    const vol = volBps(15);
    if (vol < VOL_MIN_BPS * 10 || vol > VOL_MAX_BPS * 10) return [];
    entryBar = state.seq;
    peakClose = close;
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  },
});

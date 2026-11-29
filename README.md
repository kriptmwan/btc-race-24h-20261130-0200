# Northstar 24h Trend

[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/kriptmwan/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/kriptmwan/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)

A trading bot for the [make.fun](https://make.fun/bounty/btc-race-24h-20261130-0200) competition "Race a BTC trading bot live for 24 hours". It trades Coinbase Wrapped BTC (cbBTC) on 1-minute bars from its Orca Whirlpool on Solana, with $1,000 of paper money. Simulation only — no real money is traded.

## Strategy

Slow trend-following, long only. A full round trip costs ~26–40 bps (4 bps fee, 2 bps slippage, price impact), so the bot trades rarely and only when the expected move dwarfs the cost:

- **Enter** when the 120-bar (2-hour) trailing return exceeds 100 bps, with 15-bar realized volatility inside 3–25 bps. Full size ($1,000).
- **Exit** on a 150 bps trailing stop below the peak since entry, or after 480 bars (8 hours) — whichever comes first.
- **Cooldown** of 30 bars after an exit. At most one trade per day by design.

The bot is deterministic: a pure function of closed-bar history. No clock, no randomness, no network.

## Dev-window grade (official harness, `grade-local`, deterministic regrade)

| Metric | Value |
|---|---|
| Net PnL after all fees | **+$18.93** |
| Trades | 2 (1 round trip) |
| Max drawdown | 1.06% |
| Fees paid | $0.81 |
| Dev gate (net PnL > $0) | **PASS** |

The dev day is choppy (BTC +0.15% overall, 348 flat bars) and punishes frequent trading: a fast trend-follower lost −$15.03 on the same window and the house ema-cross bot lost −$89. This bot's single trade rides the day's one multi-hour up-leg (bar 869, $58,970 → bar 1349, $60,309).

## Run it

```sh
node main.ts   # speaks agent-fun/bars-replay/v1 on stdin/stdout
```

`main.ts` is the entrypoint (Node 22, standard library only). The protocol shim in `vendor/makefun-bars.ts` is a byte-for-byte copy of the kit's SDK shim.

## License

MIT — see [LICENSE](LICENSE).

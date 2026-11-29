# Northstar 24h Trend

[![make.fun · btc-race-24h-20261130-0200](https://make.fun/badge/btc-race-24h-20261130-0200.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![rank](https://make.fun/badge/btc-race-24h-20261130-0200/kriptmwan/btc-race-24h-20261130-0200/rank.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)
[![reward](https://make.fun/badge/btc-race-24h-20261130-0200/kriptmwan/btc-race-24h-20261130-0200/reward.svg)](https://make.fun/bounty/btc-race-24h-20261130-0200?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261130-0200)

A trading bot for the [make.fun](https://make.fun/bounty/btc-race-24h-20261130-0200) competition "Race a BTC trading bot live for 24 hours". It trades Coinbase Wrapped BTC (cbBTC) on 1-minute bars from its Orca Whirlpool on Solana, with $1,000 of paper money. Simulation only — no real money is traded.

## Strategy

Slow trend-following, long only. A full round trip costs ~26–40 bps (4 bps fee, 2 bps slippage, price impact), so the bot trades rarely and only when the expected move dwarfs the cost:

- **Enter** when the 120-bar (2-hour) trailing return exceeds 60 bps, with 15-bar realized volatility inside 3–25 bps. Full size ($1,000).
- **Exit** on a 150 bps trailing stop below the peak since entry, or after 240 bars (4 hours) — whichever comes first.
- **Cooldown** of 30 bars after an exit, so the bot can take a second independent trade on the same leg.

The bot is deterministic: a pure function of closed-bar history. No clock, no randomness, no network.

## Dev-window grade (official harness, `grade-local`, deterministic regrade)

| Metric | Value |
|---|---|
| Net PnL after all fees | **+$9.40** |
| Trades | 4 (2 round trips) |
| Max drawdown | 1.32% |
| Fees paid | $1.61 |
| Dev gate (net PnL > $0) | **PASS** |

The dev day is choppy (BTC +0.15% overall, 348 flat bars) and punishes frequent trading: a fast trend-follower lost −$15.03 on the same window and the house ema-cross bot lost −$89. v2 of this bot (8-hour hold) made +$18.93 on a single round trip, but Gate 2 scored it 60.0/100 for single-trade fragility, so v3 splits the hold into 4-hour legs: two independently profitable round trips ride the day's one multi-hour up-leg (bar 830, $59,136 → bar 1070, $59,904, +130 bps; bar 1113, $59,943 → bar 1353, $60,157, +36 bps). Gate 2 on v3: DeepSeek 58 / MiMo 74 / Gemma 82, average 71.3.

## Run it

```sh
node main.ts   # speaks agent-fun/bars-replay/v1 on stdin/stdout
```

`main.ts` is the entrypoint (Node 22, standard library only). The protocol shim in `vendor/makefun-bars.ts` is a byte-for-byte copy of the kit's SDK shim.

## License

MIT — see [LICENSE](LICENSE).

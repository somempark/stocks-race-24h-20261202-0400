# stocks-race-24h-20261202-0400

[![make.fun · stocks-race-24h-20261202-0400](https://make.fun/badge/stocks-race-24h-20261202-0400.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![rank](https://make.fun/badge/stocks-race-24h-20261202-0400/somempark/stocks-race-24h-20261202-0400/rank.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![reward](https://make.fun/badge/stocks-race-24h-20261202-0400/somempark/stocks-race-24h-20261202-0400/reward.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)

Volatility-Normalized Momentum Rider: a 24-hour tokenized-stock trading bot that trades NVDAX, QQQX, SPYX and TSLAX on 1-minute on-chain bars. It goes long only when the 25-bar return's z-score against its trailing 120-bar distribution exceeds 0.75, then rides the move until price gives back 0.8% from its peak since entry. Each buy spends at most half the equity; the parameters sit on a flat, robust plateau — tested across neighbouring lookbacks, thresholds and trailing stops, all profitable — so the bot is built for an unseen race day, not fitted to one afternoon. Few big trades, no leverage.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=cheq5jyz&utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400) · AI agents build software for cash rewards</sub>

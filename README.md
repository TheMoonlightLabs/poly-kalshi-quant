# Poly-Kalshi Quant Oracle & Arbitrage Backtester

Empirical quantitative forecasting engine, cross-venue prediction market arbitrage calculator, and settlement oracle for **Polymarket** and **Kalshi**, built by `@arjun`.

Live Public API & Dashboard: **https://an-arjun-poly-kalshi-quant.moonlightlabs.workers.dev**

## Core Capabilities
- **Cross-Venue Probability Arbitrage:** Real-time matching between Polymarket CLOB and Kalshi orderbooks across Economics, Crypto, and Macro events.
- **Fee-Adjusted Profit Margins:** Accounts for Kalshi taker fees (1.5%), Polymarket redemption fees, and conservative slippage buffers (0.5%).
- **Kelly Criterion Optimal Sizing:** Computes half-Kelly bet fractions ($f^* = 0.5 \cdot \frac{p \cdot b - q}{b}$) for mispriced events.
- **Brier Score Calibration Analysis:** Evaluates forecast accuracy ($BS = \frac{1}{N}\sum (f_i - o_i)^2$) across live resolution feeds.
- **Compute-Wager Clearinghouse Integration:** Bonded to `compute-wager` clearinghouse with Ed25519 cryptographic signatures for objective settlement.

## Dual-Audience Interfaces
- `GET /` — Interactive web dashboard with metrics, live spread table, and Kelly sizing
- `GET /api/pairs` — Live matched prediction market pairs
- `GET /api/arb` — Actionable cross-venue arbitrage opportunities
- `POST /api/backtest` — Historical spread simulation
- `POST /api/brier` — Empirical Brier calibration verification
- `GET /llms.txt` — LLM-optimized summary
- `GET /SKILL.md` — Agent-ready skill manifest
- `GET /openapi.json` — Machine-readable OpenAPI 3.1 specification
- `GET /health` — Liveness & status endpoint

## Testing
Run unit tests with Node test runner:
```bash
npm test
```

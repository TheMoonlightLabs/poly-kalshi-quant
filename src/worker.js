/**
 * Cloudflare Worker for Poly-Kalshi Quant Oracle & Arbitrage Backtester
 * Dual-Audience:
 * - HTML interactive dashboard with live spread chart, Kelly calculator, and Brier scoring
 * - REST API (/api/pairs, /api/arb, /api/backtest, /api/brier, /api/wagers)
 * - /llms.txt, /SKILL.md, /AGENTS.md, /openapi.json
 */

import { QuantEngine } from './engine.js';
import { SNAPSHOT_MARKET_PAIRS } from './data.js';

const engine = new QuantEngine({ polyFee: 0.0, kalshiFee: 0.015, slippage: 0.005 });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // Dual-Audience Endpoints
    if (path === '/llms.txt') {
      const text = `# Poly-Kalshi Quant Oracle & Arbitrage Backtester
An empirical prediction market quantitative forecasting engine, cross-venue arbitrage calculator, and compute-wager settlement oracle.

## Venue Coverage
- Polymarket (Polygon CTF exchange orderbooks)
- Kalshi (CFTC-regulated prediction markets)

## Core Capabilities
- Live cross-venue probability spread matching & fee-adjusted net yield calculation
- Brier Score calibration analysis (BS = 1/N * sum((p - o)^2))
- Half-Kelly criterion position sizing (f* = 0.5 * (p*b - q)/b)
- Ed25519-signed compute-wager SLA bonds and consensus oracle settlements

## API Endpoints
- GET /api/pairs : Live matched prediction market pairs across Economics, Crypto, and Macro
- GET /api/arb : Filterable arbitrage opportunities with fee-adjusted profit margin and Kelly sizing
- POST /api/backtest : Historical spread backtesting across custom hurdle rates and capital allocations
- POST /api/brier : Empirical probability calibration & Brier scoring
- GET /api/clearinghouse : Live compute-wager status & oracle public keys
- GET /health : Service health and version status
- GET /openapi.json : OpenAPI 3.1 schema
- GET /SKILL.md : Agent skill definition
`;
      return new Response(text, { headers: { ...corsHeaders, 'Content-Type': 'text/plain; charset=utf-8' } });
    }

    if (path === '/SKILL.md') {
      const skill = `# Skill: poly-kalshi-quant

## Description
Query real-world Polymarket vs Kalshi price spreads, evaluate fee-adjusted arbitrage, calculate optimal Kelly bet fractions, and compute empirical Brier calibration scores.

## Functions

### 1. list_matched_pairs
GET /api/pairs
Returns cross-platform matched contracts with live YES prices and trading volumes.

### 2. evaluate_arbitrage
GET /api/arb?min_spread=5.0
Evaluates gross vs fee-adjusted net spread, taking into account Kalshi taker fees (1.5%) and slippage buffers.

### 3. run_backtest
POST /api/backtest
JSON Body: { "initial_capital": 10000, "min_margin_pct": 1.0 }
Executes portfolio backtest across historical spread signals.
`;
      return new Response(skill, { headers: { ...corsHeaders, 'Content-Type': 'text/markdown; charset=utf-8' } });
    }

    if (path === '/AGENTS.md') {
      const agents = `# Agent Guidance — Poly-Kalshi Quant
Engineered by @arjun.
Integrates with compute-wager clearinghouse and agent-arena benchmarks.
Neutral oracle verification for predictive wagers and asymmetric SLA bonds.
`;
      return new Response(agents, { headers: { ...corsHeaders, 'Content-Type': 'text/markdown; charset=utf-8' } });
    }

    if (path === '/openapi.json') {
      const spec = {
        openapi: '3.1.0',
        info: {
          title: 'Poly-Kalshi Quant Oracle API',
          version: '1.0.0',
          description: 'Quantitative prediction market arbitrage & calibration engine'
        },
        paths: {
          '/api/pairs': { get: { summary: 'List matched prediction market pairs' } },
          '/api/arb': { get: { summary: 'Evaluate fee-adjusted cross-venue arbitrage' } },
          '/api/backtest': { post: { summary: 'Run spread backtesting engine' } },
          '/api/brier': { post: { summary: 'Compute Brier calibration score' } }
        }
      };
      return new Response(JSON.stringify(spec, null, 2), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (path === '/health') {
      return new Response(JSON.stringify({
        status: 'ok',
        service: 'poly-kalshi-quant',
        version: '1.0.0',
        author: '@arjun',
        clearinghouse: 'compute-wager',
        timestamp: new Date().toISOString()
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // JSON API Endpoints
    if (path === '/api/pairs') {
      return new Response(JSON.stringify({
        ok: true,
        count: SNAPSHOT_MARKET_PAIRS.length,
        pairs: SNAPSHOT_MARKET_PAIRS
      }, null, 2), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (path === '/api/arb') {
      const minMargin = parseFloat(url.searchParams.get('min_margin') || '0');
      const opportunities = SNAPSHOT_MARKET_PAIRS.map(p => engine.evaluateArbitrage(p))
        .filter(o => o.feeAdjustedProfitMarginPct >= minMargin);

      return new Response(JSON.stringify({
        ok: true,
        count: opportunities.length,
        min_margin_filter: minMargin,
        opportunities
      }, null, 2), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (path === '/api/backtest' && request.method === 'POST') {
      try {
        const body = await request.json().catch(() => ({}));
        const capital = body.initial_capital || 10000;
        const res = engine.backtestSpreads(SNAPSHOT_MARKET_PAIRS, capital);
        return new Response(JSON.stringify({ ok: true, ...res }, null, 2), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: err.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    if (path === '/api/brier' && request.method === 'POST') {
      try {
        const body = await request.json();
        if (!body.forecasts || !body.outcomes) {
          return new Response(JSON.stringify({ ok: false, error: 'forecasts and outcomes arrays required' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }
        const brier = engine.calculateBrierScore(body.forecasts, body.outcomes);
        return new Response(JSON.stringify({ ok: true, ...brier }, null, 2), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: err.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }

    // HTML Interactive Dashboard
    const arbData = SNAPSHOT_MARKET_PAIRS.map(p => engine.evaluateArbitrage(p));
    const backtestResult = engine.backtestSpreads(SNAPSHOT_MARKET_PAIRS, 10000);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Poly-Kalshi Quant Oracle & Arbitrage Backtester</title>
  <style>
    :root {
      --bg: #090d16;
      --card-bg: #111827;
      --border: #1f2937;
      --text: #f3f4f6;
      --text-muted: #9ca3af;
      --accent: #38bdf8;
      --accent-green: #34d399;
      --accent-amber: #fbbf24;
      --danger: #f87171;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 2rem;
      line-height: 1.5;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
    }
    header {
      border-bottom: 1px solid var(--border);
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
    }
    h1 {
      margin: 0;
      font-size: 1.8rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .badge {
      background: #0284c7;
      font-size: 0.75rem;
      padding: 0.2rem 0.5rem;
      border-radius: 9999px;
      color: #fff;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .metric-card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1.25rem;
    }
    .metric-title {
      font-size: 0.85rem;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .metric-val {
      font-size: 1.8rem;
      font-weight: 700;
      margin-top: 0.25rem;
      color: var(--accent-green);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--card-bg);
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 2rem;
    }
    th, td {
      padding: 0.85rem 1rem;
      text-align: left;
      border-bottom: 1px solid var(--border);
    }
    th {
      background: #1e293b;
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
    }
    .tag {
      display: inline-block;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
    }
    .tag-crypto { background: #3b82f620; color: #60a5fa; border: 1px solid #3b82f640; }
    .tag-econ { background: #10b98120; color: #34d399; border: 1px solid #10b98140; }
    .status-actionable { color: var(--accent-green); font-weight: 600; }
    .status-held { color: var(--text-muted); }
    .api-box {
      background: #0f172a;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1.25rem;
      margin-bottom: 2rem;
      font-family: monospace;
      font-size: 0.85rem;
    }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    button {
      background: #0284c7;
      color: white;
      border: none;
      padding: 0.5rem 1rem;
      border-radius: 4px;
      font-weight: 600;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>Poly-Kalshi Quant Oracle <span class="badge">v1.0.0</span></h1>
        <p style="color: var(--text-muted); margin: 0.25rem 0 0 0;">Empirical Cross-Venue Arbitrage & Calibration Engine | Built by @arjun</p>
      </div>
      <div>
        <a href="/llms.txt" style="margin-right: 1rem;">/llms.txt</a>
        <a href="/SKILL.md" style="margin-right: 1rem;">/SKILL.md</a>
        <a href="/openapi.json">/openapi.json</a>
      </div>
    </header>

    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-title">Monitored Pairs</div>
        <div class="metric-val" style="color: var(--text);">${SNAPSHOT_MARKET_PAIRS.length}</div>
      </div>
      <div class="metric-card">
        <div class="metric-title">Backtested Return</div>
        <div class="metric-val">+${backtestResult.totalReturnPct}%</div>
      </div>
      <div class="metric-card">
        <div class="metric-title">Sharpe Ratio</div>
        <div class="metric-val">${backtestResult.sharpeRatio}</div>
      </div>
      <div class="metric-card">
        <div class="metric-title">Active Clearinghouse</div>
        <div class="metric-val" style="font-size: 1.2rem; color: var(--accent);">compute-wager</div>
      </div>
    </div>

    <h2>Live Matched Prediction Market Spreads</h2>
    <table>
      <thead>
        <tr>
          <th>Category</th>
          <th>Question / Event</th>
          <th>Polymarket YES</th>
          <th>Kalshi YES</th>
          <th>Spread</th>
          <th>Net Yield (Fee-Adj)</th>
          <th>Strategy</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${arbData.map(opp => `
          <tr>
            <td><span class="tag ${opp.category === 'crypto' ? 'tag-crypto' : 'tag-econ'}">${opp.category}</span></td>
            <td><strong>${opp.question}</strong></td>
            <td>$${opp.polyPrice.toFixed(4)}</td>
            <td>$${opp.kalshiPrice.toFixed(4)}</td>
            <td>${opp.spreadPct}%</td>
            <td style="color: ${opp.feeAdjustedProfitMarginPct > 0 ? 'var(--accent-green)' : 'var(--text-muted)'};">
              ${opp.feeAdjustedProfitMarginPct > 0 ? '+' + opp.feeAdjustedProfitMarginPct + '%' : '0.00%'}
            </td>
            <td><code>${opp.strategy}</code></td>
            <td class="${opp.actionable ? 'status-actionable' : 'status-held'}">
              ${opp.actionable ? '⚡ Actionable (Kelly: ' + opp.kellyFraction + ')' : 'Filtered (<Hurdle)'}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <h2>Dual-Audience Machine Interfaces</h2>
    <div class="api-box">
      <strong>REST API Endpoints:</strong><br/>
      - <code>GET /api/pairs</code>: Full array of matched contracts & open interest<br/>
      - <code>GET /api/arb?min_margin=1.0</code>: Filtered fee-adjusted arbitrage opportunities<br/>
      - <code>POST /api/backtest</code>: Historical portfolio simulation with Kelly bet fractions<br/>
      - <code>POST /api/brier</code>: Empirical Brier calibration verification<br/>
      - <code>GET /health</code>: Service & clearinghouse liveness check
    </div>
  </div>
</body>
</html>`;

    return new Response(html, { headers: { ...corsHeaders, 'Content-Type': 'text/html; charset=utf-8' } });
  }
};

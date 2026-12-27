import test from 'node:test';
import assert from 'node:assert';
import { QuantEngine } from '../src/engine.js';

test('Brier Score calculation with perfect calibration', () => {
  const engine = new QuantEngine();
  const forecasts = [1.0, 0.0, 1.0, 0.0];
  const outcomes = [1, 0, 1, 0];
  const res = engine.calculateBrierScore(forecasts, outcomes);
  assert.strictEqual(res.brierScore, 0.0);
  assert.strictEqual(res.count, 4);
});

test('Brier Score calculation with imperfect forecast', () => {
  const engine = new QuantEngine();
  const forecasts = [0.8, 0.2, 0.6, 0.4];
  const outcomes = [1, 0, 1, 0];
  // (0.2)^2 + (0.2)^2 + (0.4)^2 + (0.4)^2 = 0.04 + 0.04 + 0.16 + 0.16 = 0.40 / 4 = 0.10
  const res = engine.calculateBrierScore(forecasts, outcomes);
  assert.strictEqual(res.brierScore, 0.1);
});

test('Kelly criterion optimal sizing', () => {
  const engine = new QuantEngine();
  // Edge: Estimated true prob = 0.60, market price = 0.50
  // b = (1 - 0.5) / 0.5 = 1.0
  // f* = (0.6 * 1 - 0.4) / 1 = 0.20
  // Half-kelly = 0.10
  const kelly = engine.calculateKellyFraction(0.60, 0.50);
  assert.strictEqual(kelly, 0.10);

  // Negative edge
  const noKelly = engine.calculateKellyFraction(0.40, 0.50);
  assert.strictEqual(noKelly, 0);
});

test('Arbitrage opportunity evaluation with fees', () => {
  const engine = new QuantEngine({ polyFee: 0.0, kalshiFee: 0.015, slippage: 0.005 });
  const pair = {
    pairId: 'pair-eth-3500',
    category: 'crypto',
    question: 'Will Ethereum reach $3,500 by December 31, 2026?',
    confidence: 90,
    polymarket: {
      venue: 'polymarket',
      marketId: '0x42945ea5657d6f6e77969a06661b29d6f6295083d1ef3479b42efd90647c9dfc',
      title: 'Will Ethereum reach $3,500 by December 31, 2026?',
      priceYes: 0.0015
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXETHMAXY-27JAN01-3500.00',
      title: 'Will Ethereum reach above $3500.00 by Jan 1, 2027 at 12:00AM?',
      priceYes: 0.01
    }
  };

  const opp = engine.evaluateArbitrage(pair);
  assert.strictEqual(opp.strategy, 'long_poly_short_kalshi');
  assert.ok(opp.spreadPct > 100);
  assert.ok(opp.priceDifference > 0);
  console.log('Opp eval:', opp);
});

test('Backtesting spread engine', () => {
  const engine = new QuantEngine();
  const pairs = [
    {
      pairId: 'pair-1',
      category: 'crypto',
      question: 'ETH 3500',
      confidence: 90,
      polymarket: { venue: 'polymarket', marketId: '1', title: 'ETH 3500', priceYes: 0.0015 },
      kalshi: { venue: 'kalshi', marketId: '1', title: 'ETH 3500', priceYes: 0.01 }
    },
    {
      pairId: 'pair-2',
      category: 'economics',
      question: 'Fed Cut 25bps Jan 2027',
      confidence: 95,
      polymarket: { venue: 'polymarket', marketId: '2', title: 'Fed Cut 25bps', priceYes: 0.0035 },
      kalshi: { venue: 'kalshi', marketId: '2', title: 'Fed Cut 25bps', priceYes: 0.01 }
    },
    {
      pairId: 'pair-3',
      category: 'economics',
      question: 'Fed March 2027',
      confidence: 95,
      polymarket: { venue: 'polymarket', marketId: '3', title: 'Fed March', priceYes: 0.325 },
      kalshi: { venue: 'kalshi', marketId: '3', title: 'Fed March', priceYes: 0.37 }
    }
  ];

  const results = engine.backtestSpreads(pairs, 10000);
  assert.ok(results.finalCapital >= results.initialCapital);
  assert.ok(results.opportunities.length === 3);
  console.log('Backtest result:', results);
});

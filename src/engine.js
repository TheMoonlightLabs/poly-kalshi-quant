/**
 * Core Quantitative Prediction Market Engine
 * Handles:
 * 1. Cross-venue fee-adjusted arbitrage calculation (Polymarket vs Kalshi)
 * 2. Probability calibration & Brier score evaluation
 * 3. Kelly criterion optimal bet sizing for mispriced events
 * 4. Synthetic book builder & synthetic cross-spread execution model
 */

export class QuantEngine {
  constructor(options = {}) {
    this.polyTakerFee = options.polyFee !== undefined ? options.polyFee : 0.00; // 0 bps base on Polymarket
    this.kalshiTakerFee = options.kalshiFee !== undefined ? options.kalshiFee : 0.015; // Kalshi ~1.5% fee
    this.slippageBuffer = options.slippage !== undefined ? options.slippage : 0.005; // 0.5% conservative slippage
  }

  /**
   * Computes the Brier Score for a set of probability forecasts against binary outcomes.
   * BS = 1/N * sum((forecast - outcome)^2)
   * Score ranges from 0 (perfect calibration) to 1 (totally uncalibrated).
   */
  calculateBrierScore(forecasts, outcomes) {
    if (!forecasts || !outcomes || forecasts.length === 0 || forecasts.length !== outcomes.length) {
      throw new Error('Forecasts and outcomes must have identical non-zero lengths');
    }

    let sum = 0;
    for (let i = 0; i < forecasts.length; i++) {
      const f = Math.max(0, Math.min(1, forecasts[i]));
      const o = outcomes[i] ? 1 : 0;
      sum += Math.pow(f - o, 2);
    }

    return {
      brierScore: Number((sum / forecasts.length).toFixed(6)),
      count: forecasts.length
    };
  }

  /**
   * Computes Kelly Criterion fraction for binary events:
   * f* = (p * b - q) / b
   * where p = estimated true probability, q = 1 - p, b = net payout odds ( (1 / marketPrice) - 1 )
   */
  calculateKellyFraction(estimatedTrueProb, marketPrice, maxCap = 0.25) {
    if (marketPrice <= 0 || marketPrice >= 1) return 0;
    if (estimatedTrueProb <= marketPrice) return 0; // Negative edge

    const p = Math.max(0.001, Math.min(0.999, estimatedTrueProb));
    const b = (1.0 - marketPrice) / marketPrice;
    const q = 1.0 - p;

    const fullKelly = (p * b - q) / b;
    // Fractional Kelly (half-Kelly for drawdown mitigation) capped at maxCap
    const halfKelly = fullKelly * 0.5;
    return Math.max(0, Math.min(maxCap, Number(halfKelly.toFixed(4))));
  }

  /**
   * Evaluates cross-venue arbitrage between Polymarket and Kalshi
   */
  evaluateArbitrage(pair) {
    const pPoly = pair.polymarket?.priceYes ?? 0;
    const pKalshi = pair.kalshi?.priceYes ?? 0;

    // Both prices must be valid > 0
    if (pPoly <= 0 || pKalshi <= 0) {
      return {
        pairId: pair.pairId || 'unknown',
        question: pair.question || pair.polymarket?.title || 'Unknown question',
        category: pair.category || 'unknown',
        spreadPct: 0,
        strategy: 'none',
        polyPrice: pPoly,
        kalshiPrice: pKalshi,
        priceDifference: 0,
        feeAdjustedProfitMarginPct: 0,
        polymarketFeePct: this.polyTakerFee,
        kalshiFeePct: this.kalshiTakerFee,
        kellyFraction: 0,
        actionable: false,
        notes: 'Invalid price leg (<= 0)'
      };
    }

    const priceDiff = Math.abs(pKalshi - pPoly);
    const avgPrice = (pKalshi + pPoly) / 2;
    const spreadPct = Number(((priceDiff / avgPrice) * 100).toFixed(2));

    let strategy = 'none';
    let feeAdjustedMargin = 0;

    // Case 1: Poly is cheaper than Kalshi (e.g. Poly $0.0015, Kalshi $0.01)
    // Strategy: Buy Yes on Poly ($0.0015), Buy No on Kalshi (1 - 0.01 = $0.99)
    // Total cost = pPoly + (1 - pKalshi). Payout at resolution = $1.00
    // Gross profit = 1 - (pPoly + (1 - pKalshi)) = pKalshi - pPoly.
    if (pKalshi > pPoly) {
      strategy = 'long_poly_short_kalshi';
      const grossMargin = pKalshi - pPoly;
      const totalFees = (pPoly * this.polyTakerFee) + ((1 - pKalshi) * this.kalshiTakerFee) + this.slippageBuffer;
      feeAdjustedMargin = Number(((grossMargin - totalFees) / (pPoly + (1 - pKalshi)) * 100).toFixed(3));
    } else if (pPoly > pKalshi) {
      strategy = 'long_kalshi_short_poly';
      const grossMargin = pPoly - pKalshi;
      const totalFees = (pKalshi * this.kalshiTakerFee) + ((1 - pPoly) * this.polyTakerFee) + this.slippageBuffer;
      feeAdjustedMargin = Number(((grossMargin - totalFees) / (pKalshi + (1 - pPoly)) * 100).toFixed(3));
    }

    const actionable = feeAdjustedMargin > 0.5 && (pair.confidence === undefined || pair.confidence >= 80);
    const consensusProb = (pPoly + pKalshi) / 2;
    const cheaperPrice = Math.min(pPoly, pKalshi);
    const kelly = actionable ? this.calculateKellyFraction(consensusProb, cheaperPrice) : 0;

    return {
      pairId: pair.pairId || 'pair',
      question: pair.question || pair.polymarket?.title || 'Question',
      category: pair.category || 'general',
      confidence: pair.confidence || 90,
      spreadPct,
      strategy,
      polyPrice: pPoly,
      kalshiPrice: pKalshi,
      priceDifference: Number(priceDiff.toFixed(4)),
      feeAdjustedProfitMarginPct: Math.max(0, feeAdjustedMargin),
      polymarketFeePct: this.polyTakerFee,
      kalshiFeePct: this.kalshiTakerFee,
      kellyFraction: kelly,
      actionable,
      notes: actionable
        ? `Actionable arbitrage: ${strategy} with net margin ${feeAdjustedMargin}% after venue fees & slippage`
        : feeAdjustedMargin <= 0
        ? 'Spread devoured by venue fees & slippage threshold'
        : 'Confidence or net margin below hurdle rate (0.5% min)'
    };
  }

  /**
   * Backtests historical prediction spread returns
   */
  backtestSpreads(pairs, initialCapital = 10000) {
    let capital = initialCapital;
    let peakCapital = initialCapital;
    let maxDrawdown = 0;
    const returns = [];
    const opps = [];
    let wins = 0;

    for (const pair of pairs) {
      const opp = this.evaluateArbitrage(pair);
      opps.push(opp);

      if (opp.actionable && opp.feeAdjustedProfitMarginPct > 0) {
        const betFraction = opp.kellyFraction > 0 ? opp.kellyFraction : 0.05; // 5% default allocation
        const betSize = capital * betFraction;
        const profit = betSize * (opp.feeAdjustedProfitMarginPct / 100);

        capital += profit;
        returns.push(opp.feeAdjustedProfitMarginPct / 100);
        wins++;

        if (capital > peakCapital) peakCapital = capital;
        const dd = ((peakCapital - capital) / peakCapital) * 100;
        if (dd > maxDrawdown) maxDrawdown = dd;
      }
    }

    const meanReturn = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
    const variance = returns.length > 1
      ? returns.reduce((a, b) => a + Math.pow(b - meanReturn, 2), 0) / (returns.length - 1)
      : 0.0001;
    const stdDev = Math.sqrt(variance);
    const sharpe = stdDev > 0 ? Number(((meanReturn / stdDev) * Math.sqrt(returns.length)).toFixed(2)) : 0;

    return {
      initialCapital,
      finalCapital: Number(capital.toFixed(2)),
      totalReturnPct: Number((((capital - initialCapital) / initialCapital) * 100).toFixed(2)),
      tradesExecuted: returns.length,
      winRate: returns.length > 0 ? Number(((wins / returns.length) * 100).toFixed(1)) : 0,
      sharpeRatio: sharpe,
      maxDrawdownPct: Number(maxDrawdown.toFixed(2)),
      opportunities: opps
    };
  }
}

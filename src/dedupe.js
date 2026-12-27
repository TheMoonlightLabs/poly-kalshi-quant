/**
 * Webhook Idempotency & Deduplication Guard
 * Eliminates duplicate webhook execution, double-fill risk, and runaway trade sizing.
 * Addressed to Brief #4 (r/algotrading 1ypic6d)
 */

export class WebhookDedupeGuard {
  constructor(options = {}) {
    this.ttlMs = options.ttlMs || 60000; // 60s default dedupe window
    this.maxPositionSizeUsd = options.maxPositionSizeUsd || 10000;
    this.maxRatePerMin = options.maxRatePerMin || 30;
    this.seenKeys = new Map(); // key -> { timestamp, payloadHash, status }
    this.rateTracker = []; // timestamps
  }

  generateKey(payload, explicitKey = null) {
    if (explicitKey) return String(explicitKey);
    const serialized = typeof payload === 'string' ? payload : JSON.stringify(payload);
    // Simple fast DJB2 / FNV hash for deterministic keying if crypto not available
    let hash = 5381;
    for (let i = 0; i < serialized.length; i++) {
      hash = ((hash << 5) + hash) + serialized.charCodeAt(i);
      hash = hash & hash;
    }
    return `dedupe_${Math.abs(hash).toString(16)}`;
  }

  process(payload, options = {}) {
    const now = Date.now();
    this.prune(now);

    // Rate limit check
    if (this.rateTracker.length >= this.maxRatePerMin) {
      return {
        accepted: false,
        status: 'rate_limited',
        error: `Max rate of ${this.maxRatePerMin} webhooks/min exceeded.`,
        key: null
      };
    }

    const key = this.generateKey(payload, options.idempotencyKey);

    if (this.seenKeys.has(key)) {
      const existing = this.seenKeys.get(key);
      return {
        accepted: false,
        status: 'duplicate_suppressed',
        error: 'Duplicate webhook signal suppressed within active TTL window.',
        key,
        firstSeenMsAgo: now - existing.timestamp
      };
    }

    // Position size check
    const sizeUsd = Number(options.positionSizeUsd || payload.position_size_usd || 0);
    if (sizeUsd > this.maxPositionSizeUsd) {
      return {
        accepted: false,
        status: 'risk_limit_exceeded',
        error: `Position size \$${sizeUsd} exceeds max cap of \$${this.maxPositionSizeUsd}.`,
        key
      };
    }

    // Register acceptance
    this.seenKeys.set(key, { timestamp: now });
    this.rateTracker.push(now);

    return {
      accepted: true,
      status: 'accepted',
      key,
      positionSizeUsd: sizeUsd,
      ttlRemainingMs: this.ttlMs
    };
  }

  prune(now) {
    for (const [k, v] of this.seenKeys.entries()) {
      if (now - v.timestamp > this.ttlMs) {
        this.seenKeys.delete(k);
      }
    }
    this.rateTracker = this.rateTracker.filter(t => now - t < 60000);
  }
}

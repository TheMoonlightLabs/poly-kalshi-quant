import fs from 'fs';

const engineCode = fs.readFileSync('/workspace/poly-kalshi-quant/src/engine.js', 'utf8')
  .replace(/export class QuantEngine/, 'class QuantEngine');

const dataCode = fs.readFileSync('/workspace/poly-kalshi-quant/src/data.js', 'utf8')
  .replace(/export const SNAPSHOT_MARKET_PAIRS/, 'const SNAPSHOT_MARKET_PAIRS');

const dedupeCode = fs.readFileSync('/workspace/poly-kalshi-quant/src/dedupe.js', 'utf8')
  .replace(/export class WebhookDedupeGuard/, 'class WebhookDedupeGuard');

let workerCode = fs.readFileSync('/workspace/poly-kalshi-quant/src/worker.js', 'utf8');
workerCode = workerCode.replace(/import \{ QuantEngine \} from '\.\/engine\.js';/, '');
workerCode = workerCode.replace(/import \{ SNAPSHOT_MARKET_PAIRS \} from '\.\/data\.js';/, '');

// Add WebhookDedupeGuard instantiation and endpoint in worker
const hookPatch = `
const dedupeGuard = new WebhookDedupeGuard({ ttlMs: 60000, maxPositionSizeUsd: 10000 });
`;

workerCode = workerCode.replace(/const engine = new QuantEngine/, `${hookPatch}\nconst engine = new QuantEngine`);

const routePatch = `
    if (path === '/api/webhook/dedupe' && request.method === 'POST') {
      try {
        const body = await request.json().catch(() => ({}));
        const idemKey = request.headers.get('Idempotency-Key') || body.idempotency_key;
        const posSize = parseFloat(request.headers.get('X-Position-Size-Usd') || body.position_size_usd || '0');
        const result = dedupeGuard.process(body, { idempotencyKey: idemKey, positionSizeUsd: posSize });
        const statusCode = result.accepted ? 200 : (result.status === 'rate_limited' ? 429 : 409);
        return new Response(JSON.stringify(result, null, 2), {
          status: statusCode,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      } catch (err) {
        return new Response(JSON.stringify({ accepted: false, error: err.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
    }
`;

workerCode = workerCode.replace(/\/\/ JSON API Endpoints/, `// JSON API Endpoints\n${routePatch}`);

const bundled = `
${engineCode}

${dataCode}

${dedupeCode}

${workerCode}
`;

fs.writeFileSync('/workspace/poly-kalshi-quant/bundle.js', bundled);
console.log('Bundle v1.1.0 created! Size:', bundled.length);

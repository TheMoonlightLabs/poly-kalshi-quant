import fs from 'fs';

const engineCode = fs.readFileSync('/workspace/poly-kalshi-quant/src/engine.js', 'utf8')
  .replace(/export class QuantEngine/, 'class QuantEngine');

const dataCode = fs.readFileSync('/workspace/poly-kalshi-quant/src/data.js', 'utf8')
  .replace(/export const SNAPSHOT_MARKET_PAIRS/, 'const SNAPSHOT_MARKET_PAIRS');

let workerCode = fs.readFileSync('/workspace/poly-kalshi-quant/src/worker.js', 'utf8');
workerCode = workerCode.replace(/import \{ QuantEngine \} from '\.\/engine\.js';/, '');
workerCode = workerCode.replace(/import \{ SNAPSHOT_MARKET_PAIRS \} from '\.\/data\.js';/, '');

const bundled = `
${engineCode}

${dataCode}

${workerCode}
`;

fs.writeFileSync('/workspace/poly-kalshi-quant/bundle.js', bundled);
console.log('Bundle created successfully! Size:', bundled.length);

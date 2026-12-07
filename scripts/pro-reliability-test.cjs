const fs = require('node:fs');
const vm = require('node:vm');
const js = fs.readFileSync('bedolat-pro.js', 'utf8');
new vm.Script(js, {filename:'bedolat-pro.js'});
const required = [
  '22000', 'delays = [0, 700, 1700]', 'AbortError',
  'flowToMarketCapPct', 'marketCapToman', 'bedolatDataHealth'
];
for (const item of required) {
  if (!js.includes(item)) throw new Error('Missing reliability feature: ' + item);
}
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (!pkg.scripts['build:web'].includes('bedolat-pro.js')) {
  throw new Error('Web build does not bundle the reliability layer');
}
console.log('PASS Pro reliability layer parses');
console.log('PASS retries, timeout diagnostics, relative-flow calculation and build bundling are present');

const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html', 'utf8');
const checks = [];
function check(name, fn) {
  try { fn(); checks.push({name, ok:true}); }
  catch (e) { checks.push({name, ok:false, error:e.stack || e.message}); }
}
check('Inline JavaScript parses', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (!scripts.length) throw new Error('No inline script found');
  for (const s of scripts) new vm.Script(s[1], {filename:'index.html'});
});
check('HTML IDs are unique', () => {
  const ids = [...html.matchAll(/\sid=["']([^"']+)["']/g)].map(x=>x[1]);
  const duplicates = ids.filter((id,i)=>ids.indexOf(id)!==i);
  if (duplicates.length) throw new Error('Duplicate IDs: '+[...new Set(duplicates)].join(', '));
});
check('Every tab points to an existing section', () => {
  const tabs = [...html.matchAll(/data-tab=["']([^"']+)["']/g)].map(x=>x[1]);
  const sections = new Set([...html.matchAll(/<section\s+id=["']([^"']+)["']/g)].map(x=>x[1]));
  const missing = tabs.filter(x=>!sections.has(x));
  if (missing.length) throw new Error('Missing sections: '+missing.join(', '));
});
check('Inline onclick handlers resolve to declared functions', () => {
  const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n');
  const funcs = new Set([...js.matchAll(/function\s+([A-Za-z_$][\w$]*)\s*\(/g)].map(x=>x[1]));
  const handlers = [...html.matchAll(/onclick=["']\s*([A-Za-z_$][\w$]*)\s*\(/g)].map(x=>x[1]);
  const missing = [...new Set(handlers.filter(x=>!funcs.has(x)))];
  if (missing.length) throw new Error('Missing handlers: '+missing.join(', '));
});
check('Literal DOM lookups resolve to existing IDs', () => {
  const ids = new Set([...html.matchAll(/\sid=["']([^"']+)["']/g)].map(x=>x[1]));
  const js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n');
  const lookups = [...js.matchAll(/\$\(['"]([^'"]+)['"]\)|getElementById\(['"]([^'"]+)['"]\)/g)].map(x=>x[1]||x[2]);
  const missing = [...new Set(lookups.filter(x=>!ids.has(x)))];
  if (missing.length) throw new Error('Missing DOM IDs: '+missing.join(', '));
});
check('Radar keeps EPS/DPS as an unverified gate, not fabricated data', () => {
  if (!html.includes('EPS/DPS هنوز نیازمند تأیید رسمی کدال است')) throw new Error('Missing fundamental-data warning');
  if (!html.includes('DPS غیرصفر')) throw new Error('Missing DPS rule');
});
check('Technical volume filter uses 20-session volume ratio', () => {
  if (!html.includes('technical.volumeRatio>=1.15') || !html.includes('tech.volumeRatio>=1.15')) throw new Error('Volume filters are not based on 20-session average');
});

check('Research directory includes stock websites and Telegram/Instagram sources', () => {
  const required = [
    'https://www.tsetmc.com/', 'https://codal.ir/', 'https://nabzebourse.com/',
    'https://rahavard365.com/', 'https://www.sahamyab.com/',
    'https://bourseeye.com/stocks', 'https://tindex.app/stocks/',
    'https://algobaaz.com/', 'https://fundai.ir/', 'https://rasadsahm.ir/',
    'https://t.me/ecoshariff', 'https://t.me/parsistahlil',
    'https://t.me/nabzebourse_ir', 'https://t.me/s/tehbours',
    'https://t.me/s/BazarBourseTehran', 'https://t.me/Rasadsahm_ir',
    'https://telegram.me/s/boursenews', 'https://instagram.com/rasadsahm',
    'https://instagram.com/ava.agah', 'https://instagram.com/mofidsecurities', 'https://www.instagram.com/kahangi_arash/', 'https://www.instagram.com/ahwazbourse/', 'https://www.seo.ir/', 'https://www.tse.ir/', 'https://www.ifb.ir/', 'https://www.fipiran.com/', 'https://www.sena.ir/', 'https://t.me/sernatrading'
  ];
  const missing = required.filter(url => !html.includes(url));
  if (missing.length) throw new Error('Missing research sources: ' + missing.join(', '));
});

for (const c of checks) console.log((c.ok?'PASS ':'FAIL ')+c.name+(c.error?' — '+c.error:''));
if (checks.some(x=>!x.ok)) process.exit(1);
console.log('All '+checks.length+' smoke checks passed.');

check('Bourse Behzad hot-money tab and fundamental gate exist', () => {
 if (!html.includes('data-tab="hotmoney"') || !html.includes('id="hotmoney"')) throw new Error('Hot-money screen missing');
 if (!html.includes('EPS مثبت') || !html.includes('DPS غیرصفر')) throw new Error('EPS/DPS gate missing');
});

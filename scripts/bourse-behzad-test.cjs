const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('bourse-behzad-strategy.js','utf8');
new vm.Script(src,{filename:'bourse-behzad-strategy.js'});
for(const s of ['flowToMarketCapPct','netIcash','avgBuy','avgSell','eps','dps','codal.ir','volumeRatio>=1.15','trendUp']) if(!src.includes(s)) throw new Error('Missing strategy gate: '+s);
console.log('PASS Bourse Behzad strategy module syntax and required gates');

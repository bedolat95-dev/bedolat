const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('bedolat-enrichment.js','utf8');
new vm.Script(src,{filename:'bedolat-enrichment.js'});
for(const token of ['GetInstrumentInfo/','zTitad','flowToMarketCapPct','__bedolatWhales','bedolatMarketCapCacheStatus']){
 if(!src.includes(token)) throw new Error('Missing enrichment feature: '+token);
}
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
if(!pkg.scripts['build:web'].includes('bedolat-enrichment.js')) throw new Error('Enrichment script not bundled');
console.log('PASS enrichment layer parses');
console.log('PASS instrument share-count lookup, relative-flow metric and build bundling present');

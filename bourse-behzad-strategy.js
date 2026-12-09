/* Bourse Behzad — transparent hot-money strategy layer.
 * Uses TSETMC market-flow data loaded by the host app.
 * EPS/DPS remain a mandatory, manually documented Codal gate until a reliable official feed is integrated.
 */
(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const STORE = 'bourse_behzad_fundamentals_v1';
 const num = v => {
  if(v===null || v===undefined || v==='') return 0;
  const s=String(v).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,]/g,'').trim();
  const n=Number(s); return Number.isFinite(n)?n:0;
 };
 const fa = v => Number(v||0).toLocaleString('fa-IR');
 const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const read = () => { try { return JSON.parse(localStorage.getItem(STORE)||'{}')||{}; } catch (_) { return {}; } };
 const write = x => localStorage.setItem(STORE,JSON.stringify(x));
 let latestRows = [];
 let technicalResults = {};
 function ratioOf(row) {
  const m=row.metrics||{};
  return Number.isFinite(Number(m.flowToMarketCapPct)) && Number(m.marketCapToman)>0 ? Number(m.flowToMarketCapPct) : null;
 }
 function rankRows() {
  const rows=(window.__bedolatWhales||[]).map(r=>({...r,hotRatio:ratioOf(r)}));
  rows.sort((a,b)=>(b.hotRatio??-Infinity)-(a.hotRatio??-Infinity));
  return rows;
 }
 function validCodal(url) {
  try { const u=new URL(url); return u.protocol==='https:' && (u.hostname==='codal.ir'||u.hostname==='www.codal.ir'); }
  catch (_) { return false; }
 }
 function hasFundamentals(f) {
  return Number(f.eps)>0 && Number(f.dps)>0 && validCodal(f.url) && !!String(f.date||'').trim();
 }
 function fundamentalState(f) {
  return hasFundamentals(f) ? 'ثبت شد؛ تطبیق با سند رسمی لازم است' : 'تأیید نشده؛ عبور از فیلتر بنیادی مسدود است';
 }
 function render() {
  const box=$('bourseHotMoneyRows'), fund=$('bourseFundamentalRows');
  if(!box||!fund) return;
  if(!latestRows.length) {
   box.innerHTML='<p class="muted">داده جریان پول در دسترس نیست. بازار را دوباره به‌روزرسانی کن.</p>';
   fund.innerHTML='<p class="muted">نمادی برای بررسی بنیادی وجود ندارد.</p>';
   return;
  }
  box.innerHTML='<div class="watch-scroll"><table><thead><tr><th>رتبه</th><th>نماد</th><th>نسبت پول داغ</th><th>خالص ورود حقیقی</th><th>سرانه خرید / فروش</th><th>ارزش بازار</th></tr></thead><tbody>'+
   latestRows.slice(0,40).map((r,i)=>'<tr><td>'+fa(i+1)+'</td><td><b>'+esc(r.symbol)+'</b></td><td>'+
    (r.hotRatio===null?'<span class="pill warn">داده ناکافی</span>':r.hotRatio.toFixed(4)+'%')+
    '</td><td>'+fa(Math.round(r.metrics?.netIcash||0))+' تومان</td><td>'+fa(Math.round(r.metrics?.avgBuy||0))+' / '+fa(Math.round(r.metrics?.avgSell||0))+
    '</td><td>'+fa(Math.round(r.metrics?.marketCapToman||0))+' تومان</td></tr>').join('')+'</tbody></table></div>';
  const saved=read();
  fund.innerHTML=latestRows.slice(0,25).map(r=>{
   const f=saved[r.symbol]||{};
   const result=technicalResults[r.symbol]||'پس از ثبت EPS و DPS، بررسی تکنیکال انجام می‌شود.';
   return '<div class="stock" data-symbol="'+esc(r.symbol)+'"><div class="row"><b class="symbol">'+esc(r.symbol)+'</b><span class="pill">EPS و DPS الزامی</span></div>'+
    '<div class="formgrid"><div class="field"><label>EPS (ریال)</label><input type="number" step="any" data-field="eps" value="'+esc(f.eps??'')+'" placeholder="باید مثبت باشد"></div>'+
    '<div class="field"><label>DPS (ریال)</label><input type="number" step="any" data-field="dps" value="'+esc(f.dps??'')+'" placeholder="باید بزرگ‌تر از صفر باشد"></div>'+
    '<div class="field"><label>تاریخ گزارش کدال</label><input type="text" data-field="date" value="'+esc(f.date??'')+'" placeholder="مثلاً ۱۴۰۵/۰۹/۱۵"></div>'+
    '<div class="field"><label>پیوند سند کدال</label><input type="url" data-field="url" value="'+esc(f.url??'')+'" placeholder="https://codal.ir/..."></div></div>'+
    '<div class="actions"><button class="btn primary" data-save="'+esc(r.symbol)+'">ثبت اطلاعات بنیادی</button><span class="muted" data-state>'+fundamentalState(f)+'</span></div>'+
    '<div class="muted" data-signal>وضعیت استراتژی: '+esc(result)+'</div></div>';
  }).join('');
  fund.querySelectorAll('button[data-save]').forEach(btn=>btn.addEventListener('click',()=>saveFundamental(btn)));
 }
 function saveFundamental(btn) {
  const card=btn.closest('[data-symbol]'),symbol=card.dataset.symbol,entry={};
  card.querySelectorAll('[data-field]').forEach(el=>entry[el.dataset.field]=el.value.trim());
  entry.eps=num(entry.eps); entry.dps=num(entry.dps);
  const all=read(); all[symbol]=entry; write(all);
  card.querySelector('[data-state]').textContent=fundamentalState(entry);
  card.querySelector('[data-signal]').textContent='وضعیت استراتژی: '+(hasFundamentals(entry)?'در انتظار بررسی تکنیکال':'فیلتر بنیادی عبور نکرده؛ سیگنال مسدود است');
 }
 async function runTechnicalGate() {
  const saved=read(), eligible=latestRows.filter(r=>{
   const f=saved[r.symbol]||{};
   return hasFundamentals(f) && r.hotRatio!==null && r.hotRatio>0 &&
    Number(r.metrics?.netIcash)>0 && Number(r.metrics?.avgBuy)>Number(r.metrics?.avgSell);
  }).slice(0,20);
  let checked=0,passed=0;
  for(const row of eligible) {
   let result='تاریخچه تکنیکال دریافت نشد؛ عبور نکرد';
   try {
    if(typeof window.getTechnical!=='function') throw new Error('ماژول تکنیکال در دسترس نیست');
    const t=await window.getTechnical(row.id);
    checked++;
    if(t.available && t.trendUp && t.volumeRatio>=1.15) {
     passed++; result='واجد شرایط بررسی خرید؛ روند صعودی و حجم تأیید شد';
    } else result='عبور نکرد: روند یا حجم تأیید نشد';
   } catch (_) { checked++; }
   technicalResults[row.symbol]=result;
  }
  render();
  return {checked,passed};
 }
 async function run() {
  const status=$('bourseScanStatus'),time=$('bourseScanTime'),button=$('bourseRunScan');
  if(!status||!button)return;
  button.disabled=true; button.textContent='در حال دریافت داده…';
  status.textContent='در حال دریافت داده تابلو و جریان حقیقی/حقوقی از TSETMC…';
  try {
   if(typeof window.refreshMarket!=='function') throw new Error('ماژول دریافت داده بازار بارگذاری نشده است.');
   await window.refreshMarket();
   await new Promise(resolve=>setTimeout(resolve,250));
   latestRows=rankRows();
   if(!latestRows.length) throw new Error('داده جریان پول دریافت نشد؛ اتصال شبکه یا وضعیت بازار را بررسی کن.');
   const valid=latestRows.filter(r=>r.hotRatio!==null).length;
   status.textContent='دریافت شد: '+fa(latestRows.length)+' نماد دارای ورود خالص پول؛ '+fa(valid)+
    ' نماد با ارزش بازار قابل محاسبه. فرمول: خالص ورود حقیقی ÷ ارزش بازار × ۱۰۰.';
   time.textContent='آخرین دریافت: '+new Date().toLocaleString('fa-IR');
   render();
   const gate=await runTechnicalGate();
   const note=document.createElement('p'); note.className='muted';
   note.textContent='بررسی تکنیکال پس از فیلتر بنیادی: '+fa(gate.checked)+' نماد بررسی شد؛ '+fa(gate.passed)+
    ' مورد از شرط روند صعودی و حجم ۱٫۱۵ برابر میانگین ۲۰ جلسه عبور کرد. EPS/DPS باید با سند کدال تطبیق داده شود.';
   $('bourseFundamentalRows').prepend(note);
  } catch(e) {
   status.textContent='اسکن کامل نشد: '+e.message;
   latestRows=[]; render();
  } finally {
   button.disabled=false; button.textContent='دریافت داده و شکار نمادها';
  }
 }
 document.addEventListener('DOMContentLoaded',()=>{const b=$('bourseRunScan');if(b)b.addEventListener('click',run);});
 window.bourseBehzadScan=run;
})();

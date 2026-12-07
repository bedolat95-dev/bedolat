/* Bedolat Pro reliability layer.
 * This layer improves transient TSETMC network failures and ranks net retail flow
 * relative to verified share-count/market-cap fields when those fields are present.
 * It deliberately leaves market-cap ratios unavailable when share count is missing.
 */
(() => {
  'use strict';
  const BASE = 'https://cdn.tsetmc.com/api';
  const health = new Map();
  const fa = n => Number(n).toLocaleString('fa-IR');
  const safe = v => {
    if (v === null || v === undefined || v === '') return 0;
    const s = String(v).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,]/g, '').trim();
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };
  const updateHealth = (path, ok, detail) => {
    health.set(path, {ok, detail, at: new Date()});
    let panel = document.getElementById('bedolatHealthPanel');
    if (!panel) {
      const anchor = document.getElementById('marketMessage');
      if (!anchor) return;
      panel = document.createElement('div');
      panel.id = 'bedolatHealthPanel';
      panel.className = 'result';
      anchor.insertAdjacentElement('afterend', panel);
    }
    const rows = [...health.entries()].slice(-8).reverse();
    panel.innerHTML = '<b>پایش اتصال منابع داده</b>' + rows.map(([p, x]) =>
      '<div class="stock"><span class="pill ' + (x.ok ? '' : 'warn') + '">' + (x.ok ? 'موفق' : 'ناموفق') +
      '</span> <span class="small">' + String(p).replace(/[&<>"]/g, '') + '</span><div class="muted">' +
      String(x.detail).replace(/[&<>"]/g, '') + ' • ' + x.at.toLocaleTimeString('fa-IR') + '</div></div>'
    ).join('');
  };

  // Replace the one-shot fetch with bounded retry/backoff and clearer HTTP diagnostics.
  window.api = async function(path) {
    const delays = [0, 700, 1700];
    let lastError;
    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt]) await new Promise(resolve => setTimeout(resolve, delays[attempt]));
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 22000);
      try {
        const response = await fetch(BASE + path, {
          method: 'GET',
          headers: {Accept: 'application/json'},
          signal: controller.signal,
          cache: 'no-store',
          credentials: 'omit'
        });
        if (!response.ok) {
          const err = new Error('HTTP ' + response.status);
          err.status = response.status;
          if (response.status < 500 && response.status !== 429) throw err;
          throw err;
        }
        const data = await response.json();
        if (data && data.message === 'General Error Detected') throw new Error(data.message);
        updateHealth(path, true, 'داده دریافت شد');
        return data;
      } catch (err) {
        lastError = err;
        const retryable = err.name === 'AbortError' || err.status === 429 || err.status >= 500 ||
          err instanceof TypeError || /network|fetch/i.test(err.message || '');
        if (!retryable || attempt === delays.length - 1) break;
      } finally {
        clearTimeout(timer);
      }
    }
    const message = lastError && lastError.name === 'AbortError'
      ? 'مهلت ۲۲ ثانیه‌ای تمام شد؛ پس از ۳ تلاش'
      : (lastError && lastError.message ? lastError.message : 'خطای شبکه');
    updateHealth(path, false, message);
    throw new Error(message);
  };

  // Use TSETMC's outstanding-share count and last traded/closing price only when present.
  const oldFlowMetrics = window.flowMetrics;
  if (typeof oldFlowMetrics === 'function') {
    window.flowMetrics = function(x, q) {
      const m = oldFlowMetrics(x, q);
      const inst = (q && q.instrument) || {};
      const shares = safe((q && (q.zTitad || q.numberOfShares || q.shareCount)) ||
        inst.zTitad || inst.numberOfShares || inst.shareCount ||
        (x && x.instrument && (x.instrument.zTitad || x.instrument.numberOfShares)));
      const marketCapToman = shares > 0 && m.price > 0 ? (shares * m.price) / 10 : 0;
      return Object.assign({}, m, {
        sharesOutstanding: shares || null,
        marketCapToman: marketCapToman || null,
        flowToMarketCapPct: marketCapToman > 0 ? (m.netIcash / marketCapToman) * 100 : null
      });
    };
  }

  // Show a separate, transparent ranking by net حقیقی inflow / market value.
  const oldRenderFlow = window.renderFlow;
  if (typeof oldRenderFlow === 'function') {
    window.renderFlow = function() {
      oldRenderFlow();
      const rows = (window.__bedolatWhales || []).filter(x =>
        x.metrics && Number.isFinite(x.metrics.flowToMarketCapPct)
      ).sort((a, b) => b.metrics.flowToMarketCapPct - a.metrics.flowToMarketCapPct);
      let panel = document.getElementById('bedolatRelativeFlowPanel');
      if (!panel) {
        panel = document.createElement('div');
        panel.id = 'bedolatRelativeFlowPanel';
        panel.className = 'result';
        const target = document.getElementById('moneyFlowList');
        if (target) target.insertAdjacentElement('afterend', panel);
      }
      if (!panel) return;
      panel.innerHTML = '<b>رتبه‌بندی ورود پول نسبت به ارزش بازار</b>' +
        '<p class="muted">درصد = خالص خرید حقیقی امروز ÷ ارزش بازار برآوردشده × ۱۰۰. ارزش بازار فقط با تعداد سهام قابل‌اتکا محاسبه می‌شود؛ نمادهای فاقد این داده از این رتبه‌بندی حذف می‌شوند.</p>' +
        (rows.length ? rows.slice(0, 20).map((x, i) =>
          '<div class="stock"><b>' + fa(i + 1) + '. ' + String(x.symbol).replace(/[&<>"]/g, '') +
          '</b><div class="muted">ورود خالص حقیقی: ' + fa(Math.round(x.metrics.netIcash)) +
          ' تومان • ارزش بازار: ' + fa(Math.round(x.metrics.marketCapToman)) +
          ' تومان • نسبت ورود پول: ' + x.metrics.flowToMarketCapPct.toFixed(4) + '%</div></div>'
        ).join('') : '<p class="muted">تعداد سهام یا ارزش بازار در پاسخ دریافتی موجود نیست؛ نسبت ساخته یا حدس زده نمی‌شود.</p>');
    };
  }

  // Keep the wider radar's market-cap lookup consistent with the flow calculation.
  window.radarMarketCap = function(q) {
    const inst = (q && q.instrument) || {};
    const shares = safe((q && (q.zTitad || q.numberOfShares || q.shareCount)) ||
      inst.zTitad || inst.numberOfShares || inst.shareCount);
    const price = safe(q && (q.pClosing || q.pDrCotVal || q.pc || q.pl));
    return shares > 0 && price > 0 ? shares * price / 10 : 0;
  };

  window.bedolatDataHealth = () => [...health.entries()].map(([source, x]) => ({
    source, ok: x.ok, detail: x.detail, at: x.at.toISOString()
  }));
})();

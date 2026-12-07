/* Bedolat market-cap enrichment.
 * Fetches the official instrument-info record for ranked candidates and adds
 * share count only when the API returns a recognized field. No guessed market cap.
 */
(() => {
  'use strict';
  const originalRefresh = window.refreshMarket;
  const originalWideRadar = window.runWideRadar;
  const originalRenderFlow = window.renderFlow;
  const cache = new Map();
  const num = v => {
    if (v === null || v === undefined || v === '') return 0;
    const s = String(v).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٬,]/g, '').trim();
    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
  };
  const firstPositive = (obj, keys) => {
    for (const key of keys) {
      const n = num(obj && obj[key]);
      if (n > 0) return n;
    }
    return 0;
  };
  async function instrumentInfo(insCode) {
    if (cache.has(insCode)) return cache.get(insCode);
    const promise = (async () => {
      const data = await window.api('/Instrument/GetInstrumentInfo/' + encodeURIComponent(insCode));
      const info = data && (data.instrumentInfo || data.instrumentInfoDto || data);
      if (!info || typeof info !== 'object') throw new Error('ساختار اطلاعات نماد نامعتبر است');
      const shares = firstPositive(info, ['zTitad','numberOfShares','shareCount','sharesOutstanding','qTotShare']);
      return {info, shares};
    })();
    cache.set(insCode, promise);
    try { return await promise; } catch (e) { cache.delete(insCode); throw e; }
  }
  async function enrichRows(rows, concurrency = 4) {
    let cursor = 0, ok = 0, failed = 0;
    async function worker() {
      while (cursor < rows.length) {
        const row = rows[cursor++];
        try {
          const result = await instrumentInfo(row.id);
          if (result.shares > 0) {
            row.q = row.q || {};
            row.q.zTitad = result.shares;
            row.q.instrument = Object.assign({}, row.q.instrument || {}, {zTitad: result.shares});
            row.q.marketCapToman = result.shares * num(row.q.pClosing || row.q.pDrCotVal || row.q.pc || row.q.pl) / 10;
            if (row.m) {
              row.m.sharesOutstanding = result.shares;
              row.m.marketCapToman = row.q.marketCapToman || null;
              row.m.flowToMarketCapPct = row.m.marketCapToman > 0 ? row.m.netIcash / row.m.marketCapToman * 100 : null;
            }
            ok++;
          } else failed++;
        } catch (_) { failed++; }
      }
    }
    await Promise.all(Array.from({length: Math.min(concurrency, rows.length)}, worker));
    return {ok, failed};
  }
  if (typeof originalRefresh === 'function') {
    window.refreshMarket = async function(...args) {
      const result = await originalRefresh.apply(this, args);
      const rows = (window.__bedolatWhales || []).slice(0, 60);
      if (rows.length) {
        const state = await enrichRows(rows);
        if (typeof window.renderFlow === 'function') window.renderFlow();
        const panel = document.getElementById('bedolatMarketCapStatus');
        const target = document.getElementById('bedolatHealthPanel') || document.getElementById('marketMessage');
        const node = panel || document.createElement('div');
        node.id = 'bedolatMarketCapStatus';
        node.className = 'small muted';
        node.textContent = 'تطبیق تعداد سهام از اطلاعات نماد TSETMC: ' + state.ok +
          ' نماد دارای داده معتبر؛ ' + state.failed + ' نماد فاقد داده یا ناموفق. نسبت ورود پول فقط برای داده معتبر نمایش داده می‌شود.';
        if (!panel && target) target.insertAdjacentElement('afterend', node);
      }
      return result;
    };
  }
  if (typeof originalWideRadar === 'function') {
    window.runWideRadar = async function(...args) {
      const rows = (window.__bedolatWhales || []).slice(0, 60).map(row => ({
        id: String(row.id || ''),
        q: row.q,
        m: row.metrics
      })).filter(x => x.id);
      if (rows.length) {
        const state = await enrichRows(rows);
        const target = document.getElementById('wideRadarStatus');
        if (target) target.textContent = 'تطبیق تعداد سهام TSETMC: ' + state.ok +
          ' نماد معتبر، ' + state.failed + ' ناموفق؛ ادامه غربالگری…';
      }
      return originalWideRadar.apply(this, args);
    };
  }
  window.bedolatMarketCapCacheStatus = () => ({cached: cache.size});
})();

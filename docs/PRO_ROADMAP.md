# Bedolat Pro — Product & Engineering Roadmap

## Product goal
Build Bedolat as a professional Iranian-equities research and decision-support platform. It must prioritize traceable evidence, data freshness, risk controls, and measurable signal performance. It must never present unverified fundamentals or fabricated market values as facts.

## Product principles
1. **Evidence before signals:** every displayed metric carries its source, observation time, and verification state.
2. **No fabricated fundamentals:** EPS and DPS are eligible only when reconciled to a dated Codal disclosure. A candidate is blocked if EPS is not positive or DPS is zero/negative/unknown.
3. **Whole-market honesty:** show coverage counts and exclusions. Never describe a partial sample as a full-market scan.
4. **Explainable scoring:** show component scores, inputs, missing data, and invalidation conditions.
5. **No execution in early releases:** research and alerts first; brokerage order placement requires a separate security and compliance review.
6. **Measure every signal:** preserve timestamped snapshots and evaluate forward returns, drawdown, hit rate, and benchmark-relative performance.

## Target architecture

### Mobile client
- Android app (Capacitor shell initially) with RTL/Persian-first interface.
- Dashboard, market breadth, sector leadership, symbol screener, symbol detail, watchlists, alerts, portfolio/risk tools, source directory, and signal journal.
- Offline cache clearly labelled with its last successful update time.
- Accessible controls, loading/empty/error states, and resilient network handling.

### Data and service layer
- Market-data adapter for TSETMC with schema validation, retries, rate limits, and explicit coverage metadata.
- Codal disclosure adapter for financial statements, earnings, dividend decisions, and report dates.
- Normalized instrument, daily-price, intraday-quote, trade-flow, financial-period, disclosure, and signal records.
- Persistent database for historical snapshots, user watchlists, alerts, and signal outcomes.
- Scheduled ingestion and monitoring; no scraping of private or access-controlled content.

### Research engines
- **Market regime:** index trend, breadth, turnover, participation, and risk-on/risk-off context.
- **Sector leadership:** relative strength, breadth, turnover, and sustained money flow by industry.
- **Flow radar:** net retail flow, buyer/seller power, abnormal volume, and multi-session persistence. Public flow data is not proof of a named whale or beneficial owner.
- **Technical engine:** trend, moving averages, RSI/MACD, volatility, support/resistance, volume versus 20-session average, and invalidation level.
- **Fundamental engine:** revenue and profit trends, margins, cash flow, debt, valuation, EPS, and DPS, each linked to a dated official disclosure.
- **Candidate ranking:** transparent weighted score with hard eligibility gates; missing critical inputs lower confidence or block a signal.
- **Signal journal/backtest:** immutable signal snapshots and out-of-sample evaluation including costs, slippage assumptions, drawdown, and benchmark comparison.

## Signal policy
A symbol may be labelled:
- **Buy candidate:** all mandatory data gates pass and technical/flow conditions are met.
- **Watch:** promising but one or more confirmation conditions are missing.
- **No signal:** failed eligibility, weak evidence, stale data, or unacceptable risk.

For the dedicated pharmaceutical watch:
- EPS must be positive.
- DPS must be strictly greater than zero.
- Both must be verified against official Codal disclosures.
- If no pharmaceutical symbol passes, display exactly: **«سیگنال خرید دارویی نداریم»**.

A score is not a promise of return. Every candidate must show entry zone, invalidation/stop level, nearby resistance, risk/reward estimate, source timestamps, and reasons it could fail.

## Delivery phases and acceptance criteria

### Phase 0 — Reliability baseline (current)
- Keep the current app installable while separating business logic from presentation.
- Audit all controls, navigation, empty/error states, and network failure paths.
- Make smoke tests deterministic and add unit tests for parsing, scoring gates, and risk calculations.
- Build APK from the exact tested commit; publish artifact only after successful CI.

### Phase 1 — Trusted market data
- Replace sample-limited claims with explicit market coverage.
- Normalize quote, daily history, index, sector, and investor-flow data.
- Display source, fetched-at time, market session date, and staleness warning.
- Acceptance: known symbols reconcile against source records; partial/failed fetches are visible and never silently scored as complete.

### Phase 2 — Professional screener and sector radar
- Rank all covered industries using relative strength, breadth, turnover, and flow persistence.
- Screen large and smaller-cap candidates separately.
- Acceptance: each ranking can be reproduced from saved inputs and has an explanation.

### Phase 3 — Codal-backed fundamental engine
- Parse and reconcile official reports, EPS and dividend decisions.
- Track fiscal period, consolidated/standalone basis, report date, and restatements.
- Acceptance: no buy candidate passes without verified positive EPS and non-zero DPS where those gates are required.

### Phase 4 — Technical engine and risk desk
- Add multi-timeframe indicators, support/resistance, volatility-aware position sizing, and portfolio exposure.
- Acceptance: calculations are unit-tested against known fixtures; each setup has an explicit invalidation level.

### Phase 5 — AI research assistant and source intelligence
- Summarize evidence from trusted sources with citations and publication dates.
- Distinguish news, opinion, promotion, and official disclosure.
- Never treat social-media claims as verified financial data.

### Phase 6 — Signal journal, backtesting, and alerts
- Record every generated signal and its inputs.
- Measure forward performance, hit rate, max drawdown, turnover, and benchmark-relative results.
- Acceptance: no cherry-picked deletion of failed signals; reports include sample size and test window.

## Current baseline and known limitations
- Current repository is a single-page HTML/JavaScript app packaged with Capacitor.
- The current smoke test checks script parsing, duplicate IDs, tab targets, handler names, DOM lookup IDs, selected EPS/DPS warnings, a volume-ratio rule, and research-source URLs.
- These checks are useful but do **not** prove that every control works in a real Android WebView.
- Current market radar uses a public TSETMC endpoint and has previously been described as checking a limited sample of symbols. It must not be called a full-market scanner until coverage is implemented and verified.
- Codal-backed automatic fundamental extraction, durable backend storage, full historical backtesting, and AI evidence retrieval are not yet complete.
- The current app does not place brokerage orders.

## Release discipline
- Every release is tied to a Git commit.
- CI must pass JavaScript/static checks and Android debug build before an APK is called ready.
- Release notes state what is implemented, partially implemented, and not implemented.
- Never claim real-device testing unless a real device test was actually performed.

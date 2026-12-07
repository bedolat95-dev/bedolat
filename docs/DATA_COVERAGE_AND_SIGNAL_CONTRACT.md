# Bedolat Pro — Data coverage and signal research contract

## What the current patch changes
- TSETMC requests now use a bounded three-attempt retry policy, a 22-second per-attempt timeout, no-store caching, and per-endpoint health diagnostics.
- A separate ranking estimates net retail inflow as a percentage of market value when the response contains a usable outstanding-share count and price.
- If share count is absent, the relative-flow metric is shown as unavailable. The app must not infer a market cap from missing fields.
- The new reliability layer is bundled by `npm run build:web` and has a dedicated static test.

## Important data-source distinction
Codal is the official disclosure source for financial statements, capital changes, earnings and dividend decisions. It is not the live watchlist feed for daily net retail cash flow. Daily net حقیقی/حقوقی flow comes from the exchange market data feed (TSETMC or another authorized market-data provider). Market capitalization needs a verified share count and a current price; the share count can be reconciled with official company disclosures/capital-change notices.

## Relative-flow calculation
`net retail inflow / market capitalization * 100`
- Net retail inflow is calculated from the exchange's buyer/seller volume and price fields.
- Market capitalization is calculated only when outstanding shares and price are present and valid.
- The app should show both the absolute amount and the ratio. A high ratio in a small-cap stock is not, by itself, a buy signal; liquidity, free float, price limits, abnormal volume, multi-session persistence and manipulation risk must also be checked.

## Required source-adapter stages
Each source must have a separate adapter and status:
1. Official/structured data: TSETMC and Codal.
2. Licensed or public research data: Rahavard, Agah, Mofid, Rasad Sahm, Tindex, Cheshm Bourse, Fandai, Algobaz and other sources only where permitted access or an official API/feed exists.
3. News and public analyst opinions: Nabz Bourse, Bourse News, public Telegram channels and public pages.
4. User comments and analyst commentary must be stored as opinion evidence with author/source, URL, publication time, symbol, extracted claim and confidence. They must never overwrite official financial facts.
5. Login-only, CAPTCHA-protected, private or access-controlled content must not be scraped or represented as reviewed. If a source is unavailable, show that explicitly.

## Signal gates and ranking
- Hard fundamental gate: EPS positive and DPS strictly greater than zero, verified against the latest applicable Codal disclosures and reporting basis. Unknown values do not pass.
- Flow score: net retail inflow, inflow/market-cap ratio, buyer power, large-trade proxy and multi-session persistence.
- Technical score: trend, relative volume, momentum, support/resistance and invalidation level.
- Sentiment score: only dated, attributable, public analyst/news/commentary evidence; separate bullish and bearish claims and discount promotional/unverified posts.
- Candidate ranking must be reproducible and show component scores, source timestamps, coverage, stale data, conflicts and missing inputs.
- A source's silence or failure is not a positive vote. Never fabricate analyst consensus.

## Current limitations after this patch
The current release is still a single-page client app. This patch does not create a server-side proxy, Codal parser, licensed-data integration, automated analyst-comment collector, or full-market historical database. TSETMC may still be unreachable from some networks because browser-side retries cannot bypass CORS, ISP or provider restrictions. Full automation of analyst comments requires permitted source access and a backend ingestion service.

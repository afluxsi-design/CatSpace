# Commercial measurement — CatSpace, 27 December 2026

Keep evidence and outcomes separate. A page in the sitemap is not indexed traffic, an outbound link is not a click, and a click is not a sale.

| Metric | Source | State |
|---|---|---|
| Search queries, impressions, clicks, CTR, average position | Google Search Console, official domain property | Verified; actual performance data not supplied |
| Bing organic traffic | Bing Webmaster Tools | Not configured in this run |
| Page views and visits | Cloudflare Web Analytics if enabled for official site | Configuration and counts not confirmed |
| Finder search, result/no-match/clarification, comparison | Existing RC1 conversion-session-v07 pilot (local opt-in) | Recovered in archive; not a production measurement provider |
| Authorized outbound affiliate clicks, ordered items, commissions | Amazon Associates reports, exact supplied tracking IDs | Account/tag evidence recovered; actual reports not supplied |
| Guide-to-Finder and product outbound activity | Future consent-aware first-party event measurement | Not active; no new network, storage or remote D1 writes in this run |

Review using the same reporting period (Panama business timezone; source timezone may differ). Record real counts, not projections. CTR = search clicks / impressions when denominator >0. Affiliate conversion rate = attributed orders or ordered items / eligible Amazon clicks using the report's own definition; do not assume an order is a commission. Record returns/adjustments and paid commissions separately. Search Console counts clicks from Google; do not equate them to site sessions or Amazon click reports. No traffic generation, purchases by owner, fabricated attribution or special tracking parameters.

The existing query-route-map.tsv preserves 86 hypotheses; route-to-conversion.tsv joins them by target route to a specific problem, existing Finder CTA and compatibility/commercial gate. 18 existing commercial routes covered; one category route has zero mapped hypotheses but remains linked in the site. No new volume claims. Use actual Search Console query data to refine these rows; keep the 11 historical Keyword Planner ranges separate.

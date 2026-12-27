# Catalog review batch 25 — prepared, not executed
27 December 2026. Authorization is required before any production D1 write. These files are proposals, not automatic migrations. The repository's published application and production D1 are unchanged.

Four single-statement SQL files are provided for a single grouped owner intervention after a backup: add evidence, add the two verified wall mounting fields, conditionally publish SET02, then read the results. A partially executed prior batch or an already active product is preserved. Verify the current database before applying; actual counts may differ. Do not bypass identity, duplicate ASIN, source or conflicting specification checks.

## Evidence decisions
- SET02 gray B0D2GZ4S1Q: existing owner screenshot, exact cached Amazon listing and manufacturer family evidence. Only mount type and 16-inch stud spacing; do not infer a safe load or overall dimensions.
- UPCT330C01 B0D7Q3VQCM: cached listing matches manufacturer model/color. Two configurations cannot be collapsed to one footprint. Manufacturer page currently reports sold out; Amazon availability not confirmed. Keep review.
- UPCT18WS B078H9DCTX: cached Amazon identity confirmed Light Gray; title and dimensions differ and manufacturer UPCT18W family specification describes Smoke Grey. Keep review.
- AM01-AMT0204DGY B0CP7PKH81: cached Amazon listing and secondary record support model; manufacturer's family page dimensions and selection do not establish exact variant geometry. Keep review.
- SET12 B0FN45VYPS: cached Amazon and third-party manual page found; no authenticated manufacturer instructions for the exact variant. Keep review.
- Secondary leads Anywish, Pecute, HAPYKITYS, JUNSPOW remain unapproved; no additional numerical specifications from conflicting or non-primary listings.
No live offer, price, image rights or sales verification. No copyrighted Amazon image download or reuse. Use documented permissions from manufacturer or authorized Amazon program content through a permitted source; do not use a generated likeness as an exact product photograph.

## Actual local test execution
SQLite 3.46.1. Reconstructed from owner's three CSV exports, earlier tested D1 scripts and documented S82/F83 approval states, not a fresh live export. Base 38 products, 4 active, 30 sources, 41 specifications. Proposed outcome 38/5/39/43. Seven cases passed: expected counts/integrity/idempotence and unchanged pending rows; mismatch variant; missing source; contradictory stud spacing; duplicate ASIN; preserve already active row; partial prior source insert. Original RC1 archive independently rerun with Node 22.16.0: 234/234. Not a full regression of the current host. No browser or remote writes tested.

## Original evidence recovered
Original V0.6 query-map-v04.csv: 70 distinct rows, all unverified volume. page-manifest-v05.json: ten guide keys. products-v06.json: 34 research records. Existing keyword-baseline.tsv: 11 partial historical November Keyword Planner ranges, targeting and full export not recovered. Existing query-route-map.tsv contains 86 hypotheses as of integration 23. Keep these evidence types separate.

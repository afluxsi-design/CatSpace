WITH incoming(asin,brand,category,variant,kind,url,notes) AS (VALUES
('B0D2GZ4S1Q','FUKUMARU','CAT-WALL','Gray / SET02 provisional','manufacturer','https://fukumarupet.com/products/fukumaru-cat-wall-shelves-stable-safe-4-in-1-furniture-set','Four components; designed for 16-inch on-center studs. Overall dimensions and load scope unconfirmed.'),
('B0D2GZ4S1Q','FUKUMARU','CAT-WALL','Gray / SET02 provisional','amazon','https://www.amazon.com/dp/B0D2GZ4S1Q','Owner screenshot plus cached US listing match gray SET02. No current price or stock claim.'),
('B0D7Q3VQCM','Feandrea','CAT-TREE','UPCT330C01, Grass Green and Camel Brown','amazon','https://www.amazon.com/dp/B0D7Q3VQCM','Cached listing confirms UPCT330C01, color and two configurations. Manufacturer store sold out; current Amazon availability unknown. Remain pending.'),
('B078H9DCTX','Feandrea','CAT-TREE','UPCT18WS / light gray (provisional)','amazon','https://www.amazon.com/dp/B078H9DCTX','Cached listing confirms UPCT18WS Light Gray. Title and dimension table differ; manufacturer family data also differs. Remain pending.'),
('B078H9DCTX','Feandrea','CAT-TREE','UPCT18WS / light gray (provisional)','other','https://www.songmics.com/products/feandrea-67-cat-tree-condo-with-scratching-post-upct18?variant=43722118234361','Manufacturer family reference UPCT18W; specification text describes Smoke Grey and dimensions differ. Not exact variant evidence.'),
('B0CP7PKH81','PAWZ Road','CAT-TREE','AM01-AMT0204DGY / Dark Gray','amazon','https://www.amazon.com/dp/B0CP7PKH81','Cached US listing and secondary model record support dark gray 72-inch family. Exact manufacturer geometry and individual load remain unresolved.'),
('B0CP7PKH81','PAWZ Road','CAT-TREE','AM01-AMT0204DGY / Dark Gray','other','https://www.pawzroad.com/collections/grey/products/pawz-road-plush-indoor-72-inches-large-cat-tree','Manufacturer family page; selected color and dimensional table do not establish exact variant. Do not transfer weight or size.'),
('B0FN45VYPS','FUKUMARU','CAT-WALL','SET12 / Beige-2 (provisional)','amazon','https://www.amazon.com/dp/B0FN45VYPS','Cached US listing available for review; exact manufacturer variant and mounting instructions still required.'),
('B0FN45VYPS','FUKUMARU','CAT-WALL','SET12 / Beige-2 (provisional)','other','https://manuals.plus/asin/B0FN45VYPS','Third-party manual page; not authenticated manufacturer instructions. No compatibility values inferred.')
)
INSERT INTO product_sources(product_id,source_type,source_name,source_url,notes,checked_at)
SELECT p.product_id,i.kind,'Catalog evidence 2026-12-27',i.url,i.notes,'2026-12-27'
FROM incoming i JOIN products p ON p.product_id='AMZ-'||i.asin AND p.asin=i.asin AND p.brand=i.brand AND p.category_id=i.category AND p.variant=i.variant
WHERE p.marketplace='US' AND p.amazon_url='https://www.amazon.com/dp/'||i.asin AND p.status='review' AND p.verification_status IN ('pending','needs_review')
AND NOT EXISTS (SELECT 1 FROM products x WHERE x.asin=p.asin AND x.marketplace=p.marketplace AND x.product_id<>p.product_id)
AND NOT EXISTS (SELECT 1 FROM product_sources s WHERE s.product_id=p.product_id AND s.source_type=i.kind AND s.source_url=i.url AND s.checked_at='2026-12-27');

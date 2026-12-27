WITH required(spec_key,spec_value,unit) AS (VALUES ('mountType','wall',NULL),('studSpacingIn','16','in'))
INSERT INTO product_specs(product_id,spec_key,spec_value,unit,notes,source_id,verified_at)
SELECT p.product_id,r.spec_key,r.spec_value,r.unit,'Manufacturer documentation; verify installation.',s.source_id,'2026-12-27'
FROM products p CROSS JOIN required r JOIN product_sources s ON s.source_id=(SELECT MIN(x.source_id) FROM product_sources x WHERE x.product_id=p.product_id AND x.source_type='manufacturer' AND x.source_url='https://fukumarupet.com/products/fukumaru-cat-wall-shelves-stable-safe-4-in-1-furniture-set' AND x.checked_at='2026-12-27')
WHERE p.product_id='AMZ-B0D2GZ4S1Q' AND p.asin='B0D2GZ4S1Q' AND p.brand='FUKUMARU' AND p.category_id='CAT-WALL' AND p.marketplace='US' AND p.variant='Gray / SET02 provisional' AND p.amazon_url='https://www.amazon.com/dp/B0D2GZ4S1Q' AND p.status='review' AND p.verification_status IN ('pending','needs_review') AND NOT EXISTS (SELECT 1 FROM products x WHERE x.asin=p.asin AND x.marketplace=p.marketplace AND x.product_id<>p.product_id)
AND NOT EXISTS (SELECT 1 FROM product_specs x WHERE x.product_id=p.product_id AND x.spec_key=r.spec_key);

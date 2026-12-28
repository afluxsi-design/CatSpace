-- Single read-only SELECT. Export the result as CSV; never apply as a migration.
-- No Amazon tags, URLs, account settings, notes, tokens or private audit data are returned.
WITH totals AS (
 SELECT (SELECT COUNT(*) FROM products) AS db_products,
        (SELECT COUNT(*) FROM product_sources) AS db_sources,
        (SELECT COUNT(*) FROM product_specs) AS db_specs,
        (SELECT COUNT(*) FROM products p JOIN categories c ON c.category_id=p.category_id
          WHERE p.status='active' AND p.verification_status='verified' AND c.active=1) AS db_public
), source_counts AS (
 SELECT product_id, COUNT(*) AS sources,
        SUM(CASE WHEN source_type='manufacturer' AND checked_at IS NOT NULL AND checked_at<>'' THEN 1 ELSE 0 END) AS dated_manufacturer_sources
 FROM product_sources GROUP BY product_id
), spec_counts AS (
 SELECT s.product_id, COUNT(*) AS specs,
        SUM(CASE WHEN src.source_id IS NOT NULL AND src.source_type='manufacturer' AND src.checked_at IS NOT NULL AND src.checked_at<>'' AND s.verified_at IS NOT NULL AND s.verified_at<>'' THEN 1 ELSE 0 END) AS dated_manufacturer_specs,
        SUM(CASE WHEN src.source_id IS NULL THEN 1 ELSE 0 END) AS unlinked_specs
 FROM product_specs s LEFT JOIN product_sources src ON src.source_id=s.source_id AND src.product_id=s.product_id GROUP BY s.product_id
)
SELECT t.db_products,t.db_sources,t.db_specs,t.db_public,
 p.product_id,p.name,p.brand,p.category_id,p.asin,p.marketplace,p.variant,p.status,p.verification_status,p.verified_at,
 CASE WHEN p.product_id IS NULL THEN NULL WHEN p.status='active' AND p.verification_status='verified' AND c.active=1 THEN 1 ELSE 0 END AS public_visible,
 CASE WHEN p.product_id IS NULL THEN NULL WHEN p.marketplace='US' AND length(p.asin)=10 AND p.amazon_url='https://www.amazon.com/dp/'||p.asin THEN 1 ELSE 0 END AS stored_us_destination_matches,
 COALESCE(sc.sources,0) AS sources, COALESCE(sc.dated_manufacturer_sources,0) AS dated_manufacturer_sources,
 COALESCE(sp.specs,0) AS specs, COALESCE(sp.dated_manufacturer_specs,0) AS dated_manufacturer_specs,COALESCE(sp.unlinked_specs,0) AS unlinked_specs,
 (SELECT COUNT(*) FROM products x WHERE x.product_id<>p.product_id AND x.marketplace=p.marketplace AND x.asin=p.asin AND x.status NOT IN ('archived','replaced')) AS other_current_same_asin,
 (SELECT COUNT(*) FROM product_sources s WHERE s.product_id=p.product_id AND s.source_type='manufacturer' AND s.source_url=p.manufacturer_url AND s.checked_at IS NOT NULL AND s.checked_at<>'') AS dated_exact_manufacturer_url,
 (SELECT COALESCE(json_group_array(json_object('source_id',q.source_id,'type',q.source_type,'checked_at',q.checked_at,'matches_product_manufacturer',q.matches_product_manufacturer)),'[]') FROM (SELECT s.source_id,s.source_type,s.checked_at,CASE WHEN s.source_type='manufacturer' AND s.source_url=p.manufacturer_url THEN 1 ELSE 0 END AS matches_product_manufacturer FROM product_sources s WHERE s.product_id=p.product_id ORDER BY s.source_id) q) AS sources_json,
 (SELECT COALESCE(json_group_array(json_object('spec_id',q.spec_id,'key',q.spec_key,'value',q.spec_value,'unit',q.unit,'source_id',q.source_id,'verified_at',q.verified_at)),'[]') FROM (SELECT s.spec_id,s.spec_key,s.spec_value,s.unit,s.source_id,s.verified_at FROM product_specs s WHERE s.product_id=p.product_id AND s.spec_key IN ('maxLoadLb','maxCats','loadScope','mountType','anchorRequired','footprintWidthIn','footprintDepthIn','heightIn','minGlassWidthIn','minGlassHeightIn','minClearWidthIn','baseWidthIn','baseDepthIn','wallWidthIn','wallHeightIn','wallProjectionIn','studSpacingIn','studCount','requiredProjectionIn','bedWidthIn','bedDepthIn','foldClearanceIn','minSillSlotDepthIn','maxSillDepthIn') ORDER BY s.spec_id) q) AS fit_specs_json
FROM totals t LEFT JOIN products p ON 1=1 LEFT JOIN categories c ON c.category_id=p.category_id
LEFT JOIN source_counts sc ON sc.product_id=p.product_id LEFT JOIN spec_counts sp ON sp.product_id=p.product_id
ORDER BY p.category_id,p.product_id;

-- READ ONLY. Run against an authorized D1 export or console, never as a migration.
-- Inspect the four reviewed IDs and any ASIN collisions before preparing a change.
SELECT product_id, name, brand, category_id, asin, marketplace, variant,
       manufacturer_url, status, verification_status, verified_at
FROM products
WHERE product_id IN ('WINDOW-001','WINDOW-002','WINDOW-004','TREE-002')
   OR asin IN ('B0F9FB86V8','B0CBTXSBFW','B07HMVB68D','B08MQ7ZD4G')
ORDER BY product_id;

SELECT s.product_id, s.spec_key, s.spec_value, s.unit, s.verified_at,
       src.source_type, src.source_url, src.checked_at
FROM product_specs s
LEFT JOIN product_sources src ON src.source_id=s.source_id AND src.product_id=s.product_id
WHERE s.product_id IN ('WINDOW-001','WINDOW-002','WINDOW-004','TREE-002')
ORDER BY s.product_id, s.spec_key, s.spec_id;

SELECT p.product_id,p.category_id,p.asin,p.status,p.verification_status,
 (SELECT COUNT(*) FROM product_sources s WHERE s.product_id=p.product_id) AS sources,
 (SELECT COUNT(*) FROM product_specs s WHERE s.product_id=p.product_id) AS specifications
FROM products p WHERE p.status='active' OR p.product_id IN ('AMZ-B0D2GZ4S1Q','AMZ-B0D7Q3VQCM','AMZ-B078H9DCTX','AMZ-B0CP7PKH81','AMZ-B0FN45VYPS')
ORDER BY p.category_id,p.product_id;

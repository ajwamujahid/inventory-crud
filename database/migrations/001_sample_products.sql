INSERT INTO products (name, sku, price, quantity)
SELECT
  CONCAT(ELT(MOD(number - 1, 10) + 1, 'Desk Lamp', 'Notebook', 'Storage Bin',
    'Water Bottle', 'Monitor Stand', 'USB Cable', 'Wall Clock', 'Bookend',
    'Desk Mat', 'Pen Set'), ' ', LPAD(number, 3, '0')),
  CONCAT('SAMPLE-', LPAD(number, 3, '0')),
  (499 + MOD(number * 137, 9500)) / 100,
  MOD(number * 7, 41)
FROM (
  SELECT ones.n + tens.n * 10 + hundreds.n * 100 + 1 AS number
  FROM (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3
    UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7
    UNION ALL SELECT 8 UNION ALL SELECT 9) AS ones
  CROSS JOIN (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3
    UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7
    UNION ALL SELECT 8 UNION ALL SELECT 9) AS tens
  CROSS JOIN (SELECT 0 n UNION ALL SELECT 1 UNION ALL SELECT 2
    UNION ALL SELECT 3 UNION ALL SELECT 4) AS hundreds
) AS samples
ON DUPLICATE KEY UPDATE sku = products.sku;

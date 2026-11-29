-- ============================================================================
-- SQL Views Read-Only untuk Tim Data Science (Timezone Resmi: WITA / Asia/Makassar)
-- Jalankan di PostgreSQL setelah tabel utama termigrasi.
-- ============================================================================

-- 1. Penjualan harian per produk (hanya transaksi COMPLETED, agregasi tanggal WITA)
DROP VIEW IF EXISTS v_daily_product_sales;
CREATE VIEW v_daily_product_sales AS
SELECT
  DATE(t.created_at AT TIME ZONE 'Asia/Makassar') AS sale_date,
  ti.product_id,
  ti.product_name,
  SUM(ti.quantity)::INTEGER AS units_sold,
  SUM(ti.subtotal)::INTEGER AS revenue
FROM transactions t
JOIN transaction_items ti ON ti.transaction_id = t.id
WHERE t.status = 'COMPLETED'
GROUP BY 1, 2, 3;

-- 2. Ringkasan transaksi harian (hanya transaksi COMPLETED, agregasi tanggal WITA)
DROP VIEW IF EXISTS v_daily_summary;
CREATE VIEW v_daily_summary AS
SELECT
  DATE(created_at AT TIME ZONE 'Asia/Makassar') AS sale_date,
  COUNT(*)::INTEGER AS total_transactions,
  SUM(total_amount)::INTEGER AS total_revenue
FROM transactions
WHERE status = 'COMPLETED'
GROUP BY 1;

-- 3. Detail item transaksi untuk analisis jam ramai & market basket (WITA)
DROP VIEW IF EXISTS v_transaction_item_analytics;
CREATE VIEW v_transaction_item_analytics AS
SELECT
  t.id AS transaction_id,
  t.invoice_no,
  t.created_at,
  (t.created_at AT TIME ZONE 'Asia/Makassar') AS created_at_wita,
  DATE(t.created_at AT TIME ZONE 'Asia/Makassar') AS sale_date,
  EXTRACT(HOUR FROM (t.created_at AT TIME ZONE 'Asia/Makassar'))::INTEGER AS sale_hour_wita,
  ti.product_id,
  ti.product_name,
  ti.unit_price,
  ti.quantity,
  ti.subtotal
FROM transactions t
JOIN transaction_items ti ON ti.transaction_id = t.id
WHERE t.status = 'COMPLETED';

-- 4. Snapshot stok produk terkini (untuk perhitungan days_until_stockout & restok)
DROP VIEW IF EXISTS v_product_stock_snapshot;
CREATE VIEW v_product_stock_snapshot AS
SELECT
  p.id AS product_id,
  p.name AS product_name,
  c.name AS category_name,
  p.price,
  p.stock AS current_stock,
  p.min_stock,
  p.unit,
  p.is_active,
  p.updated_at
FROM products p
LEFT JOIN categories c ON c.id = p.category_id;

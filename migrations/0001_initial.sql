PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name_az TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_ru TEXT NOT NULL,
  price_azn INTEGER NOT NULL CHECK(price_azn >= 0),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  delivery TEXT NOT NULL CHECK(delivery IN ('courier','pickup')),
  address TEXT NOT NULL DEFAULT '',
  payment TEXT NOT NULL CHECK(payment IN ('cash','transfer')),
  note TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL,
  subtotal_azn INTEGER NOT NULL CHECK(subtotal_azn >= 0),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','confirmed','preparing','shipped','completed','cancelled')),
  source TEXT NOT NULL DEFAULT 'website'
);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
INSERT OR IGNORE INTO products(id,name_az,name_en,name_ru,price_azn) VALUES
('OD-CT01','CITRUS 01 / KAPÜŞONLU SVİTŞOT','CITRUS 01 / HOODIE','CITRUS 01 / ХУДИ',89),
('OD-CT02','CITRUS 02 / KAPÜŞONLU SVİTŞOT','CITRUS 02 / HOODIE','CITRUS 02 / ХУДИ',89),
('OD-CT03','CITRUS 03 / FUTBOLKA','CITRUS 03 / T-SHIRT','CITRUS 03 / ФУТБОЛКА',49);

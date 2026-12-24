CREATE TABLE IF NOT EXISTS inventory (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL CHECK(size IN ('S','M','L','XL','2XL')),
  stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0 AND stock <= 9999),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY(product_id,size)
);

-- A database-level guard prevents overselling when two customers order the last item together.
CREATE TRIGGER IF NOT EXISTS orders_check_inventory
BEFORE INSERT ON orders
BEGIN
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM json_each(NEW.items_json) AS item
    LEFT JOIN inventory AS inv
      ON inv.product_id = json_extract(item.value,'$.productId')
     AND inv.size = json_extract(item.value,'$.size')
    WHERE inv.stock IS NULL OR inv.stock < CAST(json_extract(item.value,'$.quantity') AS INTEGER)
  ) THEN RAISE(ABORT,'INSUFFICIENT_STOCK') END;
END;

CREATE TRIGGER IF NOT EXISTS orders_decrement_inventory
AFTER INSERT ON orders
BEGIN
  UPDATE inventory
     SET stock = stock - (
       SELECT CAST(json_extract(item.value,'$.quantity') AS INTEGER)
       FROM json_each(NEW.items_json) AS item
       WHERE json_extract(item.value,'$.productId') = inventory.product_id
         AND json_extract(item.value,'$.size') = inventory.size
     ),
     updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
   WHERE EXISTS (
     SELECT 1 FROM json_each(NEW.items_json) AS item
      WHERE json_extract(item.value,'$.productId') = inventory.product_id
        AND json_extract(item.value,'$.size') = inventory.size
   );
END;

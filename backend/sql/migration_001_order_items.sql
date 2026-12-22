-- Migration 001: Add order_items table for multiple uniforms & multiple materials per order
USE konveksi_almuslimah;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  uniform_type VARCHAR(150) NOT NULL,
  materials TEXT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(12,2) DEFAULT NULL,
  subtotal DECIMAL(12,2) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- Backfill existing orders that do not have order_items yet
INSERT INTO order_items (order_id, uniform_type, materials, quantity, unit_price, subtotal)
SELECT
  o.id,
  'Seragam',
  JSON_ARRAY(o.material_type),
  o.quantity,
  o.unit_price,
  o.total_price
FROM orders o
WHERE NOT EXISTS (
  SELECT 1 FROM order_items oi WHERE oi.order_id = o.id
);

-- Migration 004: Add product_categories master table
USE konveksi_almuslimah;

CREATE TABLE IF NOT EXISTS product_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO product_categories (name, description) VALUES
('Seragam Sekolah', 'Seragam harian sekolah SD, SMP, SMA'),
('Seragam Olahraga', 'Kaos dan training olahraga sekolah'),
('Seragam Muslim', 'Busana muslim sekolah, madrasah, dan TPQ'),
('Toga Wisuda', 'Toga wisuda anak & dewasa beserta tabung selongong'),
('Pakaian Dinas', 'Seragam PDH/PDL organisasi dan instansi'),
('Atribut & Medali', 'Medali, pin, topi/peci, dan atribut sekolah'),
('Lainnya', 'Produk konveksi lainnya');

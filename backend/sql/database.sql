-- Database Schema for Konveksi Almuslimah
CREATE DATABASE IF NOT EXISTS konveksi_almuslimah CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE konveksi_almuslimah;

-- 1. Users (Admin / Staff)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'staff') DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Settings (Profil Konveksi, WA, Alamat, Email, Jam Operasional)
CREATE TABLE IF NOT EXISTS settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  site_name VARCHAR(150) NOT NULL DEFAULT 'Konveksi Almuslimah',
  tagline VARCHAR(255) DEFAULT 'Konveksi dalam Kebaikan, Bersama Menjahit Masa Depan',
  whatsapp VARCHAR(30) NOT NULL DEFAULT '083129083854',
  email VARCHAR(120) DEFAULT 'admin@konveksialmuslimah.com',
  address TEXT NOT NULL,
  operational_hours TEXT NOT NULL,
  about_text TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Banners (Manajemen Banner Landing Page)
CREATE TABLE IF NOT EXISTS banners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  subtitle TEXT,
  image VARCHAR(255) NOT NULL,
  cta_text VARCHAR(100) DEFAULT 'Pesan Sekarang',
  cta_link VARCHAR(255) DEFAULT '/pelanggan-tetap',
  is_active TINYINT(1) DEFAULT 1,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. Master Materials (Jenis Bahan)
CREATE TABLE IF NOT EXISTS materials (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(255),
  for_catalog TINYINT(1) NOT NULL DEFAULT 1,
  for_order TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4b. Master Uniform Types (Jenis Seragam)
CREATE TABLE IF NOT EXISTS uniform_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4c. Master Product Categories (Kategori Produk)
CREATE TABLE IF NOT EXISTS product_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Products (Katalog Produk Pelanggan Baru)
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(100) DEFAULT 'Seragam Sekolah',
  material VARCHAR(150) DEFAULT NULL,
  description LONGTEXT,
  price DECIMAL(12,2) DEFAULT 0,
  show_price TINYINT(1) DEFAULT 1,
  image VARCHAR(255) DEFAULT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 6. Orders (Pesanan Pelanggan Tetap & Manual Admin)
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(50) NOT NULL UNIQUE,
  school_name VARCHAR(200) NOT NULL,
  customer_name VARCHAR(150) NOT NULL,
  material_type VARCHAR(150) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(12,2) DEFAULT NULL,
  total_price DECIMAL(12,2) DEFAULT NULL,
  phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  notes TEXT DEFAULT NULL,
  status ENUM('pending', 'confirmed', 'production', 'completed', 'cancelled') DEFAULT 'pending',
  order_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 7. Order Items (Multiple Seragam & Multiple Bahan per Order)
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

-- 8. Order Images (Foto Seragam Multiple per Order)
CREATE TABLE IF NOT EXISTS order_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  image_path VARCHAR(255) NOT NULL,
  caption VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_images_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- ==========================================
-- SAMPLE DATA
-- ==========================================

-- Default Admin (password: admin123, hashed with bcrypt $2b$10$)
INSERT INTO users (name, email, password, role) VALUES
('Administrator Almuslimah', 'admin@konveksialmuslimah.com', '$2a$10$rXQPiPQnG6wJo/NClGVOH.JGBb/sR5rn9RGTJRsxMG65fxIjI9oDO', 'admin')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Default Settings from Konveksi Almuslimah Brochure
INSERT INTO settings (id, site_name, tagline, whatsapp, email, address, operational_hours, about_text) VALUES
(1,
 'Konveksi Almuslimah',
 'Tampil Rapi, Kompak, dan Penuh Semangat Bersama Konveksi Almuslimah!',
 '083129083854',
 'admin@konveksialmuslimah.com',
 'Kebon Timuk, Jalan Pancordao - Kembang Kerang 2, Desa Aik Darek, Kec. Batukliang, Lombok Tengah, NTB',
 'Pagi: 08.00 - 12.30 | Istirahat: 12.30 - 13.30 | Siang/Sore: 13.30 - 17.00',
 'Konveksi dalam Kebaikan, Bersama Menjahit Masa Depan. Kami melayani pembuatan Seragam Sekolah, Seragam Olahraga, Seragam Muslim, Toga Wisuda Anak & Dewasa, Medali, Pin, Tabung Wisuda (Selongong), Pakaian Dinas (Organisasi), PDH, Manasik Haji Anak, Jas Anak, dan Atribut Sekolah dengan bonus menarik seperti Topi/Peci, Mug/Tumbler, Map, dan Stiker Eksklusif.'
)
ON DUPLICATE KEY UPDATE site_name = VALUES(site_name);

-- Sample Materials
INSERT INTO materials (name, description) VALUES
('American Drill', 'Kain drill kuat, tebal, dan rapi untuk seragam sekolah & PDH'),
('Japan Drill', 'Kain drill premium lembut dan adem untuk seragam dinas & sekolah'),
('Nagata Drill', 'Kain drill berkualitas tinggi, warna tahan lama'),
('Oxford', 'Kain kemeja seragam sekolah standar nasional'),
('Katun Combed 24s', 'Kaos olahraga & kegiatan sekolah nyaman menyerap keringat'),
('Lotto / Diadora', 'Bahan celana & jaket training olahraga'),
('Wolfis / Wollpeach', 'Bahan gamis, seragam muslim, dan jilbab jatuh & tidak menerawang'),
('Satin / Gabardine', 'Bahan toga wisuda dan jubah formal')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- Sample Uniform Types
INSERT INTO uniform_types (name, description) VALUES
('Seragam Sekolah', 'Seragam harian SD, SMP, SMA, dan Madrasah'),
('Seragam Olahraga', 'Kaos dan celana training olahraga sekolah'),
('Seragam Muslim', 'Busana muslim sekolah, TPQ, dan Madrasah'),
('Toga Wisuda', 'Toga wisuda anak & dewasa beserta tabung selongong'),
('Pakaian Dinas (PDH)', 'Seragam PDH/PDL guru, instansi, dan organisasi'),
('Manasik Haji Anak', 'Perlengkapan pakaian manasik haji anak'),
('Jas Anak', 'Jas almamater dan jas formal anak'),
('Atribut & Lainnya', 'Medali, pin, topi/peci, dan atribut sekolah')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- Sample Product Categories
INSERT INTO product_categories (name, description) VALUES
('Seragam Sekolah', 'Seragam harian sekolah SD, SMP, SMA'),
('Seragam Olahraga', 'Kaos dan training olahraga sekolah'),
('Seragam Muslim', 'Busana muslim sekolah, madrasah, dan TPQ'),
('Toga Wisuda', 'Toga wisuda anak & dewasa beserta tabung selongong'),
('Pakaian Dinas', 'Seragam PDH/PDL organisasi dan instansi'),
('Atribut & Medali', 'Medali, pin, topi/peci, dan atribut sekolah'),
('Lainnya', 'Produk konveksi lainnya')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- Sample Products
INSERT INTO products (name, category, material, description, price, show_price, image, is_active) VALUES
('Seragam Sekolah Lengkap (SD/SMP/SMA)', 'Seragam Sekolah', 'Oxford & Nagata Drill', '<p>Paket pembuatan <strong>Seragam Sekolah</strong> lengkap mulai dari kemeja, celana/rok, dasi, hingga atribut bordir logo sekolah.</p><ul><li>Jahitan rapi standar konveksi profesional</li><li>Tersedia berbagai ukuran anak hingga remaja</li><li>Gratis konsultasi desain &amp; bonus menarik untuk pemesanan kolektif</li></ul>', 135000, 1, NULL, 1),
('Seragam Olahraga Sekolah & Training', 'Seragam Olahraga', 'Katun Combed 24s & Lotto', '<p>Setelan <strong>Seragam Olahraga</strong> nyaman dipakai beraktivitas di sekolah. Menggunakan bahan kaos yang menyerap keringat dan celana training yang lentur.</p><ul><li>Sablon / bordir logo sekolah awet</li><li>Pilihan kombinasi warna bebas custom</li></ul>', 115000, 1, NULL, 1),
('Toga Wisuda Anak & Dewasa + Tabung Selongong', 'Toga Wisuda', 'Satin & Gabardine', '<p>Menyediakan paket lengkap <strong>Toga Wisuda</strong> untuk TK/PAUD, SD, SMP, SMA, hingga Perguruan Tinggi lengkap dengan topi toga, kalung medali, pin, dan tabung wisuda (selongong).</p>', 165000, 1, NULL, 1),
('Seragam Muslim & Manasik Haji Anak', 'Seragam Muslim', 'Wolfis / Toyobo', '<p>Busana muslim sekolah, seragam TPQ/Madrasah, serta perlengkapan <strong>Manasik Haji Anak</strong> dan Jas Anak dengan bahan adem dan nyaman.</p>', 145000, 0, NULL, 1),
('Pakaian Dinas Harian (PDH) & Organisasi', 'Pakaian Dinas', 'American Drill / Japan Drill', '<p>Pembuatan <strong>PDH / PDL Organisasi</strong>, seragam guru, dan pakaian dinas instansi dengan bordir komputer presisi tinggi.</p>', 155000, 1, NULL, 1);

-- Sample Orders
INSERT INTO orders (order_code, school_name, customer_name, material_type, quantity, unit_price, total_price, phone, address, notes, status, order_date) VALUES
('ORD-202612-001', 'SDN 1 Aik Darek', 'Bpk. Ahmad Fauzi', 'Nagata Drill', 120, 125000, 15000000, '081917223344', 'Desa Aik Darek, Kec. Batukliang, Lombok Tengah', 'Seragam batik & merah putih kelas 1', 'production', '2026-12-10'),
('ORD-202612-002', 'MTs Al-Ikhlas Batukliang', 'Ibu Siti Aminah', 'Oxford', 85, 130000, 11050000, '085239887766', 'Batukliang, Lombok Tengah', 'Include bordir badge sekolah', 'confirmed', '2026-12-15'),
('ORD-202612-003', 'TK Pertiwi Lombok Tengah', 'Ibu Hj. Fatimah', 'Katun Combed 24s', 60, NULL, NULL, '087864112233', 'Praya, Lombok Tengah', 'Seragam olahraga & paket manasik haji', 'pending', '2026-12-20');

-- Sample Order Items
INSERT INTO order_items (order_id, uniform_type, materials, quantity, unit_price, subtotal) VALUES
(1, 'Seragam Sekolah', '["Nagata Drill","Oxford"]', 120, 125000, 15000000),
(2, 'Seragam Sekolah', '["Oxford"]', 85, 130000, 11050000),
(3, 'Seragam Olahraga', '["Katun Combed 24s","Lotto / Diadora"]', 60, NULL, NULL);

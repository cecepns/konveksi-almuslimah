-- Migration 002: Add uniform_types master table for Jenis Seragam
USE konveksi_almuslimah;

CREATE TABLE IF NOT EXISTS uniform_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO uniform_types (name, description) VALUES
('Seragam Sekolah', 'Seragam harian SD, SMP, SMA, dan Madrasah'),
('Seragam Olahraga', 'Kaos dan celana training olahraga sekolah'),
('Seragam Muslim', 'Busana muslim sekolah, TPQ, dan Madrasah'),
('Toga Wisuda', 'Toga wisuda anak & dewasa beserta tabung selongong'),
('Pakaian Dinas (PDH)', 'Seragam PDH/PDL guru, instansi, dan organisasi'),
('Manasik Haji Anak', 'Perlengkapan pakaian manasik haji anak'),
('Jas Anak', 'Jas almamater dan jas formal anak'),
('Atribut & Lainnya', 'Medali, pin, topi/peci, dan atribut sekolah');

const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const UPLOAD_DIR_NAME = process.env.UPLOAD_DIR || 'uploads-konveksi-muslimah';
const UPLOAD_DIR = path.join(__dirname, UPLOAD_DIR_NAME);
const JWT_SECRET = process.env.JWT_SECRET || 'konveksi_almuslimah_secret_2026';

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : '*',
  credentials: true,
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use('/uploads', express.static(UPLOAD_DIR));

// MySQL Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'konveksi_almuslimah',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true,
});

// Auto-ensure order_items table exists for multi-uniform orders
const ensureOrderItemsTable = async () => {
  try {
    await pool.query(`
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
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS uniform_types (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL UNIQUE,
        description VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM uniform_types');
    if (cnt === 0) {
      await pool.query(
        `INSERT IGNORE INTO uniform_types (name, description) VALUES
        ('Seragam Sekolah', 'Seragam harian SD, SMP, SMA, dan Madrasah'),
        ('Seragam Olahraga', 'Kaos dan celana training olahraga sekolah'),
        ('Seragam Muslim', 'Busana muslim sekolah, TPQ, dan Madrasah'),
        ('Toga Wisuda', 'Toga wisuda anak & dewasa beserta tabung selongong'),
        ('Pakaian Dinas (PDH)', 'Seragam PDH/PDL guru, instansi, dan organisasi'),
        ('Manasik Haji Anak', 'Perlengkapan pakaian manasik haji anak'),
        ('Jas Anak', 'Jas almamater dan jas formal anak'),
        ('Atribut & Lainnya', 'Medali, pin, topi/peci, dan atribut sekolah')`
      );
    }

    // Ensure materials has for_catalog and for_order columns
    const [matCols] = await pool.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'materials' AND COLUMN_NAME IN ('for_catalog', 'for_order')`
    );
    const colNames = matCols.map((c) => c.COLUMN_NAME);
    if (!colNames.includes('for_catalog')) {
      await pool.query('ALTER TABLE materials ADD COLUMN for_catalog TINYINT(1) NOT NULL DEFAULT 1');
    }
    if (!colNames.includes('for_order')) {
      await pool.query('ALTER TABLE materials ADD COLUMN for_order TINYINT(1) NOT NULL DEFAULT 1');
    }

    // Ensure product_categories table exists and is seeded
    await pool.query(`
      CREATE TABLE IF NOT EXISTS product_categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(120) NOT NULL UNIQUE,
        description VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    const [[{ catCnt }]] = await pool.query('SELECT COUNT(*) AS catCnt FROM product_categories');
    if (catCnt === 0) {
      await pool.query(
        `INSERT IGNORE INTO product_categories (name, description) VALUES
        ('Seragam Sekolah', 'Seragam harian sekolah SD, SMP, SMA'),
        ('Seragam Olahraga', 'Kaos dan training olahraga sekolah'),
        ('Seragam Muslim', 'Busana muslim sekolah, madrasah, dan TPQ'),
        ('Toga Wisuda', 'Toga wisuda anak & dewasa beserta tabung selongong'),
        ('Pakaian Dinas', 'Seragam PDH/PDL organisasi dan instansi'),
        ('Atribut & Medali', 'Medali, pin, topi/peci, dan atribut sekolah'),
        ('Lainnya', 'Produk konveksi lainnya')`
      );
    }
  } catch (err) {
    console.error('Warning ensureOrderItemsTable:', err.message);
  }
};
ensureOrderItemsTable();
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format file harus berupa gambar (JPG, PNG, WEBP, GIF)'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
});

// Helper Utilities
const sanitizeText = (val) => (typeof val === 'string' ? val.trim() : '');

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
};

const buildPaginationResponse = (data, page, limit, total) => ({
  success: true,
  data,
  pagination: {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  },
});

const removeUploadedFile = (relativePath) => {
  if (!relativePath) return;
  const filename = path.basename(relativePath);
  const fullPath = path.join(UPLOAD_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
};

// Auth Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, message: 'Akses ditolak. Token tidak ditemukan.' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token tidak valid atau sudah kedaluwarsa.' });
  }
};

// ==========================================
// HEALTH CHECK
// ==========================================
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ success: true, message: 'Server & Database terhubung dengan baik' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database belum terhubung', error: error.message });
  }
});

// ==========================================
// AUTH ROUTES
// ==========================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = sanitizeText(req.body.email).toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email dan password wajib diisi.' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Terjadi kesalahan saat login.', error: error.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const email = sanitizeText(req.body.email).toLowerCase();
    const password = String(req.body.password || '');

    if (!name || !email || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Nama, email valid, dan password minimal 6 karakter wajib diisi.',
      });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, 'admin']
    );

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: { id: result.insertId, name, email, role: 'admin' },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal melakukan registrasi.', error: error.message });
  }
});

app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat profil.', error: error.message });
  }
});

app.put('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const password = req.body.password ? String(req.body.password) : '';

    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama wajib diisi.' });
    }

    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ success: false, message: 'Password baru minimal 6 karakter.' });
      }
      const hashed = await bcrypt.hash(password, 10);
      await pool.query('UPDATE users SET name = ?, password = ? WHERE id = ?', [name, hashed, req.user.id]);
    } else {
      await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    }

    res.json({ success: true, message: 'Profil berhasil diperbarui.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui profil.', error: error.message });
  }
});

// ==========================================
// SETTINGS ROUTES
// ==========================================
app.get('/api/settings', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM settings ORDER BY id ASC LIMIT 1');
    if (rows.length === 0) {
      return res.json({
        success: true,
        data: {
          site_name: 'Konveksi Almuslimah',
          tagline: 'Tampil Rapi, Kompak, dan Penuh Semangat Bersama Konveksi Almuslimah!',
          whatsapp: '083129083854',
          email: 'admin@konveksialmuslimah.com',
          address: 'Kebon Timuk, Jalan Pancordao - Kembang Kerang 2, Desa Aik Darek, Kec. Batukliang, Lombok Tengah, NTB',
          operational_hours: 'Pagi: 08.00 - 12.30 | Istirahat: 12.30 - 13.30 | Siang/Sore: 13.30 - 17.00',
          about_text: 'Konveksi dalam Kebaikan, Bersama Menjahit Masa Depan.',
        },
      });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat pengaturan.', error: error.message });
  }
});

app.put('/api/settings', authenticateToken, async (req, res) => {
  try {
    const site_name = sanitizeText(req.body.site_name) || 'Konveksi Almuslimah';
    const tagline = sanitizeText(req.body.tagline);
    const whatsapp = sanitizeText(req.body.whatsapp);
    const email = sanitizeText(req.body.email);
    const address = sanitizeText(req.body.address);
    const operational_hours = sanitizeText(req.body.operational_hours);
    const about_text = sanitizeText(req.body.about_text);

    if (!whatsapp || !address) {
      return res.status(400).json({ success: false, message: 'Nomor WhatsApp dan alamat wajib diisi.' });
    }

    const [existing] = await pool.query('SELECT id FROM settings LIMIT 1');
    if (existing.length === 0) {
      await pool.query(
        'INSERT INTO settings (site_name, tagline, whatsapp, email, address, operational_hours, about_text) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [site_name, tagline, whatsapp, email, address, operational_hours, about_text]
      );
    } else {
      await pool.query(
        'UPDATE settings SET site_name = ?, tagline = ?, whatsapp = ?, email = ?, address = ?, operational_hours = ?, about_text = ? WHERE id = ?',
        [site_name, tagline, whatsapp, email, address, operational_hours, about_text, existing[0].id]
      );
    }

    const [updated] = await pool.query('SELECT * FROM settings LIMIT 1');
    res.json({ success: true, message: 'Pengaturan konveksi berhasil disimpan.', data: updated[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menyimpan pengaturan.', error: error.message });
  }
});

// ==========================================
// BANNERS ROUTES
// ==========================================
app.get('/api/banners', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeText(req.query.search);
    const isActive = req.query.is_active;
    const allowedSort = ['id', 'title', 'sort_order', 'created_at'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'sort_order';
    const sortOrder = req.query.sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(title LIKE ? OR subtitle LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (isActive !== undefined && isActive !== '') {
      conditions.push('is_active = ?');
      params.push(Number(isActive) ? 1 : 0);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM banners ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM banners ${whereClause} ORDER BY ${sortBy} ${sortOrder}, id DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json(buildPaginationResponse(rows, page, limit, total));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat banner.', error: error.message });
  }
});

app.post('/api/banners', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const title = sanitizeText(req.body.title);
    const subtitle = sanitizeText(req.body.subtitle);
    const cta_text = sanitizeText(req.body.cta_text) || 'Pesan Sekarang';
    const cta_link = sanitizeText(req.body.cta_link);
    const is_active = req.body.is_active === '0' || req.body.is_active === false ? 0 : 1;
    const sort_order = parseInt(req.body.sort_order, 10) || 0;

    if (!title || !req.file) {
      if (req.file) removeUploadedFile(req.file.filename);
      return res.status(400).json({ success: false, message: 'Judul dan gambar banner wajib diisi.' });
    }

    const imagePath = `/uploads/${req.file.filename}`;
    const [result] = await pool.query(
      'INSERT INTO banners (title, subtitle, image, cta_text, cta_link, is_active, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [title, subtitle, imagePath, cta_text, cta_link, is_active, sort_order]
    );

    const [created] = await pool.query('SELECT * FROM banners WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Banner berhasil ditambahkan.', data: created[0] });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file.filename);
    res.status(500).json({ success: false, message: 'Gagal menambahkan banner.', error: error.message });
  }
});

app.put('/api/banners/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [existing] = await pool.query('SELECT * FROM banners WHERE id = ?', [id]);
    if (existing.length === 0) {
      if (req.file) removeUploadedFile(req.file.filename);
      return res.status(404).json({ success: false, message: 'Banner tidak ditemukan.' });
    }

    const current = existing[0];
    const title = sanitizeText(req.body.title) || current.title;
    const subtitle = req.body.subtitle !== undefined ? sanitizeText(req.body.subtitle) : current.subtitle;
    const cta_text = req.body.cta_text !== undefined ? sanitizeText(req.body.cta_text) : current.cta_text;
    const cta_link = req.body.cta_link !== undefined ? sanitizeText(req.body.cta_link) : current.cta_link;
    const is_active = req.body.is_active !== undefined
      ? (req.body.is_active === '0' || req.body.is_active === false || req.body.is_active === 0 ? 0 : 1)
      : current.is_active;
    const sort_order = req.body.sort_order !== undefined ? (parseInt(req.body.sort_order, 10) || 0) : current.sort_order;

    let imagePath = current.image;
    if (req.file) {
      removeUploadedFile(current.image);
      imagePath = `/uploads/${req.file.filename}`;
    }

    await pool.query(
      'UPDATE banners SET title = ?, subtitle = ?, image = ?, cta_text = ?, cta_link = ?, is_active = ?, sort_order = ? WHERE id = ?',
      [title, subtitle, imagePath, cta_text, cta_link, is_active, sort_order, id]
    );

    const [updated] = await pool.query('SELECT * FROM banners WHERE id = ?', [id]);
    res.json({ success: true, message: 'Banner berhasil diperbarui.', data: updated[0] });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file.filename);
    res.status(500).json({ success: false, message: 'Gagal memperbarui banner.', error: error.message });
  }
});

app.delete('/api/banners/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [existing] = await pool.query('SELECT * FROM banners WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Banner tidak ditemukan.' });
    }
    removeUploadedFile(existing[0].image);
    await pool.query('DELETE FROM banners WHERE id = ?', [id]);
    res.json({ success: true, message: 'Banner berhasil dihapus.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menghapus banner.', error: error.message });
  }
});

// ==========================================
// MATERIALS ROUTES
// ==========================================
app.get('/api/materials', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeText(req.query.search);
    const forCatalog = req.query.for_catalog;
    const forOrder = req.query.for_order;
    const allowedSort = ['id', 'name', 'created_at'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'name';
    const sortOrder = req.query.sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const conditions = [];
    const params = [];
    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (forCatalog !== undefined && forCatalog !== '') {
      conditions.push('for_catalog = ?');
      params.push(Number(forCatalog) ? 1 : 0);
    }
    if (forOrder !== undefined && forOrder !== '') {
      conditions.push('for_order = ?');
      params.push(Number(forOrder) ? 1 : 0);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM materials ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM materials ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json(buildPaginationResponse(rows, page, limit, total));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat data bahan.', error: error.message });
  }
});

app.post('/api/materials', authenticateToken, async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const description = sanitizeText(req.body.description);
    const for_catalog = req.body.for_catalog === 0 || req.body.for_catalog === '0' || req.body.for_catalog === false ? 0 : 1;
    const for_order = req.body.for_order === 0 || req.body.for_order === '0' || req.body.for_order === false ? 0 : 1;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama bahan wajib diisi.' });
    }
    const [result] = await pool.query(
      'INSERT INTO materials (name, description, for_catalog, for_order) VALUES (?, ?, ?, ?)',
      [name, description, for_catalog, for_order]
    );
    const [created] = await pool.query('SELECT * FROM materials WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Jenis bahan berhasil ditambahkan.', data: created[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan bahan.', error: error.message });
  }
});

app.put('/api/materials/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const name = sanitizeText(req.body.name);
    const description = sanitizeText(req.body.description);
    const for_catalog = req.body.for_catalog === 0 || req.body.for_catalog === '0' || req.body.for_catalog === false ? 0 : 1;
    const for_order = req.body.for_order === 0 || req.body.for_order === '0' || req.body.for_order === false ? 0 : 1;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama bahan wajib diisi.' });
    }
    await pool.query(
      'UPDATE materials SET name = ?, description = ?, for_catalog = ?, for_order = ? WHERE id = ?',
      [name, description, for_catalog, for_order, id]
    );
    const [updated] = await pool.query('SELECT * FROM materials WHERE id = ?', [id]);
    res.json({ success: true, message: 'Jenis bahan berhasil diperbarui.', data: updated[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui bahan.', error: error.message });
  }
});

app.delete('/api/materials/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.query('DELETE FROM materials WHERE id = ?', [id]);
    res.json({ success: true, message: 'Jenis bahan berhasil dihapus.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menghapus bahan.', error: error.message });
  }
});

// ==========================================
// UNIFORM TYPES ROUTES (Jenis Seragam)
// ==========================================
app.get('/api/uniform-types', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeText(req.query.search);
    const allowedSort = ['id', 'name', 'created_at'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'name';
    const sortOrder = req.query.sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const conditions = [];
    const params = [];
    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM uniform_types ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM uniform_types ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json(buildPaginationResponse(rows, page, limit, total));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat data jenis seragam.', error: error.message });
  }
});

app.post('/api/uniform-types', authenticateToken, async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const description = sanitizeText(req.body.description);
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama jenis seragam wajib diisi.' });
    }
    const [result] = await pool.query('INSERT INTO uniform_types (name, description) VALUES (?, ?)', [name, description]);
    const [created] = await pool.query('SELECT * FROM uniform_types WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Jenis seragam berhasil ditambahkan.', data: created[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan jenis seragam.', error: error.message });
  }
});

app.put('/api/uniform-types/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const name = sanitizeText(req.body.name);
    const description = sanitizeText(req.body.description);
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama jenis seragam wajib diisi.' });
    }
    await pool.query('UPDATE uniform_types SET name = ?, description = ? WHERE id = ?', [name, description, id]);
    const [updated] = await pool.query('SELECT * FROM uniform_types WHERE id = ?', [id]);
    res.json({ success: true, message: 'Jenis seragam berhasil diperbarui.', data: updated[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui jenis seragam.', error: error.message });
  }
});

app.delete('/api/uniform-types/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.query('DELETE FROM uniform_types WHERE id = ?', [id]);
    res.json({ success: true, message: 'Jenis seragam berhasil dihapus.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menghapus jenis seragam.', error: error.message });
  }
});

// ==========================================
// PRODUCT CATEGORIES ROUTES (Kategori Produk)
// ==========================================
app.get('/api/product-categories', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeText(req.query.search);
    const allowedSort = ['id', 'name', 'created_at'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'name';
    const sortOrder = req.query.sortOrder === 'DESC' ? 'DESC' : 'ASC';

    const conditions = [];
    const params = [];
    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM product_categories ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM product_categories ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json(buildPaginationResponse(rows, page, limit, total));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat kategori produk.', error: error.message });
  }
});

app.post('/api/product-categories', authenticateToken, async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const description = sanitizeText(req.body.description);
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi.' });
    }
    const [result] = await pool.query('INSERT INTO product_categories (name, description) VALUES (?, ?)', [name, description]);
    const [created] = await pool.query('SELECT * FROM product_categories WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Kategori produk berhasil ditambahkan.', data: created[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menambahkan kategori produk.', error: error.message });
  }
});

app.put('/api/product-categories/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const name = sanitizeText(req.body.name);
    const description = sanitizeText(req.body.description);
    if (!name) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi.' });
    }
    await pool.query('UPDATE product_categories SET name = ?, description = ? WHERE id = ?', [name, description, id]);
    const [updated] = await pool.query('SELECT * FROM product_categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Kategori produk berhasil diperbarui.', data: updated[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memperbarui kategori produk.', error: error.message });
  }
});

app.delete('/api/product-categories/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await pool.query('DELETE FROM product_categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Kategori produk berhasil dihapus.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menghapus kategori produk.', error: error.message });
  }
});

// ==========================================
// PRODUCTS ROUTES
// ==========================================
app.get('/api/products', async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeText(req.query.search);
    const category = sanitizeText(req.query.category);
    const isActive = req.query.is_active;
    const allowedSort = ['id', 'name', 'price', 'category', 'created_at'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'created_at';
    const sortOrder = req.query.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(name LIKE ? OR material LIKE ? OR category LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (isActive !== undefined && isActive !== '') {
      conditions.push('is_active = ?');
      params.push(Number(isActive) ? 1 : 0);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM products ${whereClause}`, params);
    const [rows] = await pool.query(
      `SELECT * FROM products ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    res.json(buildPaginationResponse(rows, page, limit, total));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat produk.', error: error.message });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat detail produk.', error: error.message });
  }
});

app.post('/api/products', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const name = sanitizeText(req.body.name);
    const category = sanitizeText(req.body.category) || 'Seragam Sekolah';
    const material = sanitizeText(req.body.material);
    const description = req.body.description || '';
    const price = parseFloat(req.body.price) || 0;
    const show_price = req.body.show_price === '0' || req.body.show_price === 'false' || req.body.show_price === false ? 0 : 1;
    const is_active = req.body.is_active === '0' || req.body.is_active === 'false' || req.body.is_active === false ? 0 : 1;

    if (!name) {
      if (req.file) removeUploadedFile(req.file.filename);
      return res.status(400).json({ success: false, message: 'Nama produk / bahan wajib diisi.' });
    }

    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
    const [result] = await pool.query(
      'INSERT INTO products (name, category, material, description, price, show_price, image, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [name, category, material, description, price, show_price, imagePath, is_active]
    );

    const [created] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan.', data: created[0] });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file.filename);
    res.status(500).json({ success: false, message: 'Gagal menambahkan produk.', error: error.message });
  }
});

app.put('/api/products/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [existing] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existing.length === 0) {
      if (req.file) removeUploadedFile(req.file.filename);
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }

    const current = existing[0];
    const name = sanitizeText(req.body.name) || current.name;
    const category = req.body.category !== undefined ? sanitizeText(req.body.category) : current.category;
    const material = req.body.material !== undefined ? sanitizeText(req.body.material) : current.material;
    const description = req.body.description !== undefined ? req.body.description : current.description;
    const price = req.body.price !== undefined ? (parseFloat(req.body.price) || 0) : current.price;
    const show_price = req.body.show_price !== undefined
      ? (req.body.show_price === '0' || req.body.show_price === 'false' || req.body.show_price === false || req.body.show_price === 0 ? 0 : 1)
      : current.show_price;
    const is_active = req.body.is_active !== undefined
      ? (req.body.is_active === '0' || req.body.is_active === 'false' || req.body.is_active === false || req.body.is_active === 0 ? 0 : 1)
      : current.is_active;

    let imagePath = current.image;
    if (req.file) {
      removeUploadedFile(current.image);
      imagePath = `/uploads/${req.file.filename}`;
    }

    await pool.query(
      'UPDATE products SET name = ?, category = ?, material = ?, description = ?, price = ?, show_price = ?, image = ?, is_active = ? WHERE id = ?',
      [name, category, material, description, price, show_price, imagePath, is_active, id]
    );

    const [updated] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json({ success: true, message: 'Produk berhasil diperbarui.', data: updated[0] });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file.filename);
    res.status(500).json({ success: false, message: 'Gagal memperbarui produk.', error: error.message });
  }
});

app.delete('/api/products/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [existing] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Produk tidak ditemukan.' });
    }
    removeUploadedFile(existing[0].image);
    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    res.json({ success: true, message: 'Produk berhasil dihapus.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menghapus produk.', error: error.message });
  }
});

// ==========================================
// ORDERS ROUTES (Pelanggan Tetap & Admin)
// ==========================================
const generateOrderCode = () => {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `ORD-${ym}-${rand}`;
};

app.get('/api/orders/summary', authenticateToken, async (req, res) => {
  try {
    const startDate = sanitizeText(req.query.startDate);
    const endDate = sanitizeText(req.query.endDate);
    const status = sanitizeText(req.query.status);

    const conditions = [];
    const params = [];

    if (startDate) {
      conditions.push('order_date >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('order_date <= ?');
      params.push(endDate);
    }
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [[stats]] = await pool.query(
      `SELECT
        COUNT(*) AS totalOrders,
        COALESCE(SUM(quantity), 0) AS totalQuantity,
        COALESCE(SUM(total_price), 0) AS totalRevenue,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pendingOrders,
        SUM(CASE WHEN status = 'production' THEN 1 ELSE 0 END) AS productionOrders,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedOrders
      FROM orders ${whereClause}`,
      params
    );

    const [[{ totalProducts }]] = await pool.query('SELECT COUNT(*) AS totalProducts FROM products');
    const [[{ totalBanners }]] = await pool.query('SELECT COUNT(*) AS totalBanners FROM banners WHERE is_active = 1');

    res.json({
      success: true,
      data: {
        ...stats,
        totalProducts,
        totalBanners,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat ringkasan pesanan.', error: error.message });
  }
});

// Helper: Parse & normalize order items (multiple seragam + multiple bahan per order)
const parseMaterialsList = (val) => {
  if (Array.isArray(val)) return val.map((v) => sanitizeText(String(v))).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((v) => sanitizeText(String(v))).filter(Boolean);
      } catch (_) {
        // fallback below
      }
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

const normalizeOrderItems = (rawItems, fallback = {}) => {
  let parsed = rawItems;
  if (typeof rawItems === 'string' && rawItems.trim()) {
    try {
      parsed = JSON.parse(rawItems);
    } catch (_) {
      parsed = null;
    }
  }

  if (Array.isArray(parsed) && parsed.length > 0) {
    return parsed
      .map((item) => {
        const uniform_type = sanitizeText(item.uniform_type) || 'Seragam';
        const materials = parseMaterialsList(item.materials);
        const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
        const unit_price =
          item.unit_price !== undefined && item.unit_price !== '' && item.unit_price !== null
            ? parseFloat(item.unit_price)
            : null;
        const subtotal =
          item.subtotal !== undefined && item.subtotal !== '' && item.subtotal !== null
            ? parseFloat(item.subtotal)
            : unit_price !== null
            ? unit_price * quantity
            : null;
        return { uniform_type, materials, quantity, unit_price, subtotal };
      })
      .filter((item) => item.materials.length > 0);
  }

  const fbMaterials = parseMaterialsList(fallback.material_type);
  if (fbMaterials.length > 0) {
    const qty = Math.max(1, parseInt(fallback.quantity, 10) || 1);
    const up =
      fallback.unit_price !== undefined && fallback.unit_price !== '' && fallback.unit_price !== null
        ? parseFloat(fallback.unit_price)
        : null;
    return [
      {
        uniform_type: sanitizeText(fallback.uniform_type) || 'Seragam',
        materials: fbMaterials,
        quantity: qty,
        unit_price: up,
        subtotal: up !== null ? up * qty : null,
      },
    ];
  }

  return [];
};

const summarizeOrderItems = (items) => {
  const totalQuantity = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
  const pricedItems = items.filter((it) => it.subtotal !== null && !Number.isNaN(Number(it.subtotal)));
  const totalPrice = pricedItems.length > 0 ? pricedItems.reduce((sum, it) => sum + Number(it.subtotal), 0) : null;
  const firstUnitPrice = items.length === 1 && items[0].unit_price !== null ? items[0].unit_price : null;
  const summaryMaterial = items
    .map((it) => `${it.uniform_type} (${it.materials.join(', ')})`)
    .join('; ')
    .slice(0, 150);

  return { totalQuantity, totalPrice, firstUnitPrice, summaryMaterial };
};

const formatOrderItemRow = (row) => ({
  ...row,
  materials: parseMaterialsList(row.materials),
});

app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const search = sanitizeText(req.query.search);
    const status = sanitizeText(req.query.status);
    const material_type = sanitizeText(req.query.material_type);
    const startDate = sanitizeText(req.query.startDate);
    const endDate = sanitizeText(req.query.endDate);

    const allowedSort = ['id', 'order_code', 'school_name', 'customer_name', 'quantity', 'total_price', 'status', 'order_date', 'created_at'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'created_at';
    const sortOrder = req.query.sortOrder === 'ASC' ? 'ASC' : 'DESC';

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push(
        '(order_code LIKE ? OR school_name LIKE ? OR customer_name LIKE ? OR material_type LIKE ? OR phone LIKE ? OR EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = orders.id AND (oi.uniform_type LIKE ? OR oi.materials LIKE ?)))'
      );
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }
    if (material_type) {
      conditions.push('material_type = ?');
      params.push(material_type);
    }
    if (startDate) {
      conditions.push('order_date >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('order_date <= ?');
      params.push(endDate);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM orders ${whereClause}`, params);
    const [orders] = await pool.query(
      `SELECT * FROM orders ${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    if (orders.length > 0) {
      const orderIds = orders.map((o) => o.id);
      const [images] = await pool.query('SELECT * FROM order_images WHERE order_id IN (?) ORDER BY id ASC', [orderIds]);
      const [items] = await pool.query('SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id ASC', [orderIds]);

      const imageMap = {};
      for (const img of images) {
        if (!imageMap[img.order_id]) imageMap[img.order_id] = [];
        imageMap[img.order_id].push(img);
      }

      const itemMap = {};
      for (const it of items) {
        if (!itemMap[it.order_id]) itemMap[it.order_id] = [];
        itemMap[it.order_id].push(formatOrderItemRow(it));
      }

      for (const order of orders) {
        order.images = imageMap[order.id] || [];
        order.items = itemMap[order.id] || [];
      }
    }

    res.json(buildPaginationResponse(orders, page, limit, total));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat daftar pesanan.', error: error.message });
  }
});

app.get('/api/orders/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }
    const [images] = await pool.query('SELECT * FROM order_images WHERE order_id = ? ORDER BY id ASC', [id]);
    const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [id]);
    res.json({ success: true, data: { ...rows[0], images, items: items.map(formatOrderItemRow) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal memuat detail pesanan.', error: error.message });
  }
});

// Public endpoint for Pelanggan Tetap & Admin manual order creation
app.post('/api/orders', upload.array('images', 10), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const school_name = sanitizeText(req.body.school_name);
    const customer_name = sanitizeText(req.body.customer_name);
    const phone = sanitizeText(req.body.phone);
    const address = sanitizeText(req.body.address);
    const notes = sanitizeText(req.body.notes);
    const order_date = sanitizeText(req.body.order_date) || new Date().toISOString().slice(0, 10);

    const items = normalizeOrderItems(req.body.items, {
      material_type: req.body.material_type,
      quantity: req.body.quantity,
      unit_price: req.body.unit_price,
    });

    if (!school_name || !customer_name || items.length === 0 || !phone || !address) {
      if (req.files) req.files.forEach((f) => removeUploadedFile(f.filename));
      return res.status(400).json({
        success: false,
        message: 'Nama sekolah, nama pemesan, minimal 1 item seragam beserta bahannya, nomor HP, dan alamat wajib diisi.',
      });
    }

    const { totalQuantity, totalPrice, firstUnitPrice, summaryMaterial } = summarizeOrderItems(items);
    const finalTotalPrice =
      req.body.total_price !== undefined && req.body.total_price !== '' ? parseFloat(req.body.total_price) : totalPrice;
    const allowedStatuses = ['pending', 'confirmed', 'production', 'completed', 'cancelled'];
    const status = allowedStatuses.includes(req.body.status) ? req.body.status : 'pending';

    await conn.beginTransaction();
    const order_code = generateOrderCode();
    const [result] = await conn.query(
      `INSERT INTO orders (order_code, school_name, customer_name, material_type, quantity, unit_price, total_price, phone, address, notes, status, order_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order_code,
        school_name,
        customer_name,
        summaryMaterial,
        totalQuantity,
        firstUnitPrice,
        finalTotalPrice,
        phone,
        address,
        notes,
        status,
        order_date,
      ]
    );

    const orderId = result.insertId;
    const itemValues = items.map((it) => [
      orderId,
      it.uniform_type,
      JSON.stringify(it.materials),
      it.quantity,
      it.unit_price,
      it.subtotal,
    ]);
    await conn.query(
      'INSERT INTO order_items (order_id, uniform_type, materials, quantity, unit_price, subtotal) VALUES ?',
      [itemValues]
    );

    if (req.files && req.files.length > 0) {
      const imageValues = req.files.map((file) => [orderId, `/uploads/${file.filename}`, file.originalname]);
      await conn.query('INSERT INTO order_images (order_id, image_path, caption) VALUES ?', [imageValues]);
    }

    await conn.commit();

    const [created] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [images] = await pool.query('SELECT * FROM order_images WHERE order_id = ?', [orderId]);
    const [createdItems] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);

    res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dikirim! Kode pesanan Anda: ' + order_code,
      data: { ...created[0], images, items: createdItems.map(formatOrderItemRow) },
    });
  } catch (error) {
    await conn.rollback();
    if (req.files) req.files.forEach((f) => removeUploadedFile(f.filename));
    res.status(500).json({ success: false, message: 'Gagal menyimpan pesanan.', error: error.message });
  } finally {
    conn.release();
  }
});

app.put('/api/orders/:id', authenticateToken, upload.array('images', 10), async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const id = parseInt(req.params.id, 10);
    const [existing] = await conn.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (existing.length === 0) {
      if (req.files) req.files.forEach((f) => removeUploadedFile(f.filename));
      return res.status(404).json({ success: false, message: 'Pesanan tidak ditemukan.' });
    }

    const current = existing[0];
    const school_name = req.body.school_name !== undefined ? sanitizeText(req.body.school_name) : current.school_name;
    const customer_name = req.body.customer_name !== undefined ? sanitizeText(req.body.customer_name) : current.customer_name;
    const phone = req.body.phone !== undefined ? sanitizeText(req.body.phone) : current.phone;
    const address = req.body.address !== undefined ? sanitizeText(req.body.address) : current.address;
    const notes = req.body.notes !== undefined ? sanitizeText(req.body.notes) : current.notes;
    const order_date = req.body.order_date !== undefined ? sanitizeText(req.body.order_date) : current.order_date;

    const items = req.body.items !== undefined ? normalizeOrderItems(req.body.items) : null;

    let material_type = req.body.material_type !== undefined ? sanitizeText(req.body.material_type) : current.material_type;
    let quantity = req.body.quantity !== undefined ? (parseInt(req.body.quantity, 10) || current.quantity) : current.quantity;
    let unit_price =
      req.body.unit_price !== undefined
        ? req.body.unit_price === '' || req.body.unit_price === null
          ? null
          : parseFloat(req.body.unit_price)
        : current.unit_price;
    let total_price =
      req.body.total_price !== undefined
        ? req.body.total_price === '' || req.body.total_price === null
          ? null
          : parseFloat(req.body.total_price)
        : unit_price !== null
        ? unit_price * quantity
        : current.total_price;

    if (items && items.length > 0) {
      const summary = summarizeOrderItems(items);
      material_type = summary.summaryMaterial;
      quantity = summary.totalQuantity;
      unit_price = summary.firstUnitPrice;
      if (req.body.total_price === undefined || req.body.total_price === '') {
        total_price = summary.totalPrice;
      }
    }

    const allowedStatuses = ['pending', 'confirmed', 'production', 'completed', 'cancelled'];
    const status = allowedStatuses.includes(req.body.status) ? req.body.status : current.status;

    await conn.beginTransaction();

    await conn.query(
      `UPDATE orders SET school_name = ?, customer_name = ?, material_type = ?, quantity = ?,
       unit_price = ?, total_price = ?, phone = ?, address = ?, notes = ?, status = ?, order_date = ?
       WHERE id = ?`,
      [school_name, customer_name, material_type, quantity, unit_price, total_price, phone, address, notes, status, order_date, id]
    );

    if (items && items.length > 0) {
      await conn.query('DELETE FROM order_items WHERE order_id = ?', [id]);
      const itemValues = items.map((it) => [
        id,
        it.uniform_type,
        JSON.stringify(it.materials),
        it.quantity,
        it.unit_price,
        it.subtotal,
      ]);
      await conn.query(
        'INSERT INTO order_items (order_id, uniform_type, materials, quantity, unit_price, subtotal) VALUES ?',
        [itemValues]
      );
    }

    // Optional deletion of existing images
    if (req.body.deletedImageIds) {
      let deletedIds = [];
      try {
        deletedIds = typeof req.body.deletedImageIds === 'string'
          ? JSON.parse(req.body.deletedImageIds)
          : req.body.deletedImageIds;
      } catch (_) {
        deletedIds = [];
      }
      if (Array.isArray(deletedIds) && deletedIds.length > 0) {
        const [imgsToDelete] = await conn.query(
          'SELECT * FROM order_images WHERE order_id = ? AND id IN (?)',
          [id, deletedIds]
        );
        imgsToDelete.forEach((img) => removeUploadedFile(img.image_path));
        await conn.query('DELETE FROM order_images WHERE order_id = ? AND id IN (?)', [id, deletedIds]);
      }
    }

    if (req.files && req.files.length > 0) {
      const imageValues = req.files.map((file) => [id, `/uploads/${file.filename}`, file.originalname]);
      await conn.query('INSERT INTO order_images (order_id, image_path, caption) VALUES ?', [imageValues]);
    }

    await conn.commit();

    const [updated] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    const [images] = await pool.query('SELECT * FROM order_images WHERE order_id = ? ORDER BY id ASC', [id]);
    const [updatedItems] = await pool.query('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [id]);
    res.json({
      success: true,
      message: 'Pesanan berhasil diperbarui.',
      data: { ...updated[0], images, items: updatedItems.map(formatOrderItemRow) },
    });
  } catch (error) {
    await conn.rollback();
    if (req.files) req.files.forEach((f) => removeUploadedFile(f.filename));
    res.status(500).json({ success: false, message: 'Gagal memperbarui pesanan.', error: error.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/orders/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [images] = await pool.query('SELECT * FROM order_images WHERE order_id = ?', [id]);
    images.forEach((img) => removeUploadedFile(img.image_path));
    await pool.query('DELETE FROM orders WHERE id = ?', [id]);
    res.json({ success: true, message: 'Pesanan berhasil dihapus.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Gagal menghapus pesanan.', error: error.message });
  }
});

// Global Error Handler (including Multer errors)
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: `Upload gagal: ${err.message}` });
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message || 'Terjadi kesalahan server.' });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`Konveksi Almuslimah API berjalan di http://localhost:${PORT}`);
});

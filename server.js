const express  = require('express');
const Database = require('better-sqlite3');
const bcrypt   = require('bcryptjs');
const path     = require('path');

const app = express();
const db  = new Database(path.join(__dirname, 'database.db'));

// ── Schema ────────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS customer (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    nama     TEXT NOT NULL,
    email    TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    hp       TEXT
  );

  CREATE TABLE IF NOT EXISTS umkm (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    nama      TEXT NOT NULL,
    email     TEXT UNIQUE NOT NULL,
    password  TEXT NOT NULL,
    deskripsi TEXT,
    alamat    TEXT,
    jam_buka  TEXT,
    jam_tutup TEXT,
    hp        TEXT,
    min_order INTEGER,
    kategori  TEXT
  );

  CREATE TABLE IF NOT EXISTS driver (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    nama      TEXT NOT NULL,
    email     TEXT UNIQUE NOT NULL,
    password  TEXT NOT NULL,
    hp        TEXT,
    kendaraan TEXT,
    plat      TEXT
  );

  CREATE TABLE IF NOT EXISTS menu (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nama       TEXT    NOT NULL,
    harga      INTEGER NOT NULL,
    deskripsi  TEXT,
    gambar     TEXT,
    kategori   TEXT,
    tags       TEXT,
    emoji      TEXT,
    rating     REAL    DEFAULT 0,
    is_populer INTEGER DEFAULT 0,
    is_aktif   INTEGER DEFAULT 1,
    umkm_id    INTEGER REFERENCES umkm(id)
  );

  CREATE TABLE IF NOT EXISTS produk (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nama       TEXT    NOT NULL,
    harga      INTEGER NOT NULL,
    satuan     TEXT,
    deskripsi  TEXT,
    kategori   TEXT,
    tags       TEXT,
    emoji      TEXT,
    badge      TEXT,
    stok       INTEGER DEFAULT 1,
    is_populer INTEGER DEFAULT 0,
    umkm_id    INTEGER REFERENCES umkm(id)
  );

  CREATE TABLE IF NOT EXISTS ulasan (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id   INTEGER NOT NULL,
    customer_nama TEXT    NOT NULL,
    target_nama   TEXT    NOT NULL,
    target_tipe   TEXT    NOT NULL,
    rating        INTEGER NOT NULL,
    komentar      TEXT,
    tanggal       TEXT    NOT NULL
  );
`);

// ── Seed UMKM kuliner ─────────────────────────────────────────────────────────
const insUmkm   = db.prepare('INSERT OR IGNORE INTO umkm (nama, email, password) VALUES (?, ?, ?)');
const insDriver = db.prepare('INSERT OR IGNORE INTO driver (nama, email, password, hp, kendaraan, plat) VALUES (?, ?, ?, ?, ?, ?)');
const insMenu   = db.prepare(
  'INSERT INTO menu (nama, harga, deskripsi, gambar, kategori, tags, emoji, rating, is_populer, umkm_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);
const insProduk = db.prepare(
  'INSERT INTO produk (nama, harga, satuan, deskripsi, kategori, tags, emoji, badge, stok, is_populer, umkm_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);

const UMKM_SEED = [
  {
    nama: 'Warung Rawon Bu Dar', email: 'budar@luwiko.id', pass: 'warungbudar123',
    menu: [
      { nama: 'Rawon Suroboyo',      harga: 42000, deskripsi: 'Rawon asli dengan daging empuk, tauge, dan sambal petis khas Surabaya.',              kategori: 'rawon',        tags: 'rawon daging sapi kuah hitam petis',                    emoji: '\u{1F372}', rating: 4.9, populer: 1 },
      { nama: 'Rawon Iga Spesial',   harga: 52000, deskripsi: 'Rawon dengan iga sapi empuk dan kuah hitam pekat, cocok untuk pencinta daging.',       kategori: 'rawon',        tags: 'rawon iga sapi petis empuk kuah hitam',                 emoji: '\u{1F356}', rating: 4.9, populer: 1 },
      { nama: 'Rujak Cingur Bu Dar', harga: 38000, deskripsi: 'Rujak cingur segar dengan irisan buah, sayur, dan cingur berbalut saus petis.',        kategori: 'rujak cingur', tags: 'rujak cingur buah sayuran cingur petis',               emoji: '\u{1F957}', rating: 4.7, populer: 0 },
      { nama: 'Es Dawet Bu Dar',     harga: 18000, deskripsi: 'Dawet hijau dengan santan segar dan gula merah cair khas Jawa.',                       kategori: 'es dawet',     tags: 'es dawet minuman tradisional santan kelapa gula merah', emoji: '\u{1F367}', rating: 4.8, populer: 0 },
    ],
  },
  {
    nama: 'Lontong Balap Pak Gendut', email: 'pakgendut@luwiko.id', pass: 'pakgendut123',
    menu: [
      { nama: 'Lontong Balap Legendaris', harga: 35000, deskripsi: 'Lontong dengan tahu, lentho, tauge, dan kuah petis sejuk tradisional.',             kategori: 'lontong balap', tags: 'lontong lontong balap tahu lentho tauge petis',       emoji: '\u{1F35B}', rating: 4.8, populer: 1 },
      { nama: 'Lontong Balap Spesial',    harga: 39000, deskripsi: 'Tambahan ayam suwir dan sambal ekstra untuk sensasi lontong balap yang kental.',    kategori: 'lontong balap', tags: 'lontong balap pedas petis sambal tahu ayam suwir',  emoji: '\u{1F35C}', rating: 4.7, populer: 1 },
      { nama: 'Soto Ayam Pak Gendut',     harga: 32000, deskripsi: 'Soto ayam segar dengan kuah rempah, suwiran ayam kampung, dan taburan koya harum.', kategori: 'soto ayam',    tags: 'soto ayam kuah bening rempah ayam kampung nasi koya', emoji: '\u{1F958}', rating: 4.6, populer: 0 },
    ],
  },
  {
    nama: 'Depot Sate & Soto Pak Bejo', email: 'pakbejo@luwiko.id', pass: 'pakbejo123',
    menu: [
      { nama: 'Sate Klopo Bakar',   harga: 44000, deskripsi: 'Sate daging sapi dengan parutan kelapa manis gurih dan aroma panggang yang menggoda.',    kategori: 'sate klopo', tags: 'sate klopo daging sapi kelapa bakar gurih',             emoji: '\u{1F362}', rating: 4.8, populer: 1 },
      { nama: 'Soto Ayam Lamongan', harga: 30000, deskripsi: 'Soto khas Lamongan dengan kuah bening, tauge, dan telur rebus — ringan namun kaya rasa.', kategori: 'soto ayam',  tags: 'soto ayam lamongan kuah bening tauge telur rempah',    emoji: '\u{1F35C}', rating: 4.7, populer: 1 },
      { nama: 'Es Dawet Kampung',   harga: 15000, deskripsi: 'Dawet tradisional dengan cendol pandan, santan kelapa, dan gula aren asli.',              kategori: 'es dawet',   tags: 'es dawet cendol pandan santan kelapa gula aren',       emoji: '\u{1F367}', rating: 4.6, populer: 0 },
    ],
  },
];

db.transaction(() => {
  for (const u of UMKM_SEED) {
    insUmkm.run(u.nama, u.email, bcrypt.hashSync(u.pass, 10));
    const { id } = db.prepare('SELECT id FROM umkm WHERE email = ?').get(u.email);
    if (db.prepare('SELECT COUNT(*) as c FROM menu WHERE umkm_id = ?').get(id).c === 0) {
      for (const m of u.menu) {
        insMenu.run(m.nama, m.harga, m.deskripsi, null, m.kategori, m.tags, m.emoji, m.rating, m.populer, id);
      }
    }
  }
})();

// ── Seed UMKM buah tangan ─────────────────────────────────────────────────────
const UMKM_BUAHTANGAN_SEED = [
  {
    nama: 'Toko Oleh-Oleh Bu Siti', email: 'busiti@luwiko.id', pass: 'busiti123',
    produk: [
      { nama: 'Kerupuk Udang Sidoarjo',    harga: 28000, satuan: '250g',      deskripsi: 'Kerupuk udang asli Sidoarjo, renyah dan gurih. Cocok untuk buah tangan keluarga.',             kategori: 'snack',   tags: 'kerupuk udang rambak gurih sidoarjo',         emoji: '\u{1F990}', badge: 'Terlaris', stok: 1, populer: 1 },
      { nama: 'Leker Crispy Original',     harga: 25000, satuan: '10 pcs',    deskripsi: 'Crepes tipis renyah khas Surabaya dalam kemasan snack, tersedia rasa original dan coklat.',    kategori: 'snack',   tags: 'leker crepes tipis manis gurih surabaya',     emoji: '\u{1F95E}', badge: null,       stok: 1, populer: 0 },
      { nama: 'Sambal Petis Khas Surabaya', harga: 35000, satuan: '200ml',    deskripsi: 'Sambal petis autentik dengan aroma udang yang khas, cocok untuk pendamping berbagai hidangan.', kategori: 'sambal',  tags: 'sambal petis udang pedas bumbu surabaya',     emoji: '\u{1F336}', badge: null,       stok: 1, populer: 1 },
    ],
  },
  {
    nama: 'Dapur Tradisional Mbak Rina', email: 'mbakrina@luwiko.id', pass: 'mbakrina123',
    produk: [
      { nama: 'Onde-Onde Wijen Surabaya', harga: 22000, satuan: '10 pcs',    deskripsi: 'Onde-onde isi kacang hijau dengan kulit wijen renyah, dibuat segar setiap hari.',              kategori: 'kue',     tags: 'onde onde wijen sesame kacang hijau manis',   emoji: '\u{1F7E4}', badge: 'Favorit', stok: 1, populer: 1 },
      { nama: 'Kue Lumpur Kentang',       harga: 18000, satuan: '6 pcs',     deskripsi: 'Kue lumpur lembut berbahan kentang asli, harum pandan dengan topping kismis.',                  kategori: 'kue',     tags: 'kue lumpur kentang tradisional manis lembut', emoji: '\u{1F9C1}', badge: null,      stok: 0, populer: 0 },
      { nama: 'Wedang Jahe Rempah',       harga: 45000, satuan: '20 sachet', deskripsi: 'Minuman jahe rempah tradisional dalam kemasan praktis, kaya manfaat untuk kesehatan.',          kategori: 'minuman', tags: 'wedang jahe rempah hangat tradisional sachet', emoji: '☕',    badge: null,      stok: 1, populer: 1 },
    ],
  },
  {
    nama: 'Luwiko Gift Box', email: 'giftbox@luwiko.id', pass: 'giftbox123',
    produk: [
      { nama: 'Hampers Kuliner Surabaya',  harga: 185000, satuan: 'paket', deskripsi: 'Paket hampers berisi aneka buah tangan pilihan: kerupuk, kue, sambal petis, dan minuman tradisional.', kategori: 'hampers', tags: 'hampers lebaran natal parcel hadiah kuliner',  emoji: '\u{1F381}', badge: 'Pre-Order', stok: 1, populer: 1 },
      { nama: 'Snack Box Surabaya Premium', harga: 120000, satuan: 'box',  deskripsi: 'Kotak snack berisi 8 jenis camilan khas Surabaya, dikemas eksklusif untuk hadiah.',               kategori: 'hampers', tags: 'hampers snack box paket ulang tahun premium',  emoji: '\u{1F4E6}', badge: null,        stok: 1, populer: 0 },
    ],
  },
];

db.transaction(() => {
  for (const u of UMKM_BUAHTANGAN_SEED) {
    insUmkm.run(u.nama, u.email, bcrypt.hashSync(u.pass, 10));
    const { id } = db.prepare('SELECT id FROM umkm WHERE email = ?').get(u.email);
    if (db.prepare('SELECT COUNT(*) as c FROM produk WHERE umkm_id = ?').get(id).c === 0) {
      for (const p of u.produk) {
        insProduk.run(p.nama, p.harga, p.satuan, p.deskripsi, p.kategori, p.tags, p.emoji, p.badge, p.stok, p.populer, id);
      }
    }
  }
})();

// ── Seed driver ───────────────────────────────────────────────────────────────
const DRIVER_SEED = [
  { nama: 'Ahmad Fauzi',   email: 'ahmad@luwiko.id',  pass: 'ahmad123',  hp: '081234567890', kendaraan: 'Honda Beat',  plat: 'L 1234 AB' },
  { nama: 'Budi Santoso',  email: 'budi@luwiko.id',   pass: 'budi123',   hp: '085678901234', kendaraan: 'Yamaha NMAX', plat: 'L 5678 CD' },
  { nama: 'Candra Wijaya', email: 'candra@luwiko.id', pass: 'candra123', hp: '089012345678', kendaraan: 'Honda Vario', plat: 'L 9012 EF' },
];

db.transaction(() => {
  for (const d of DRIVER_SEED) {
    insDriver.run(d.nama, d.email, bcrypt.hashSync(d.pass, 10), d.hp, d.kendaraan, d.plat);
  }
})();

// ── Seed akun admin ───────────────────────────────────────────────────────────
const ADMIN_PASS = bcrypt.hashSync('LuwikoAdmin2026', 10);
db.transaction(() => {
  db.prepare('INSERT OR IGNORE INTO customer (nama, email, password) VALUES (?, ?, ?)')
    .run('Admin Customer', 'admin.customer@luwiko.id', ADMIN_PASS);
  db.prepare('INSERT OR IGNORE INTO umkm (nama, email, password) VALUES (?, ?, ?)')
    .run('Admin UMKM', 'admin.umkm@luwiko.id', ADMIN_PASS);
  db.prepare('INSERT OR IGNORE INTO driver (nama, email, password, hp, kendaraan, plat) VALUES (?, ?, ?, ?, ?, ?)')
    .run('Admin Driver', 'admin.driver@luwiko.id', ADMIN_PASS, '-', '-', '-');
})();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── Helper: cari user di semua tabel ─────────────────────────────────────────
function findUserByEmail(email) {
  return (
    db.prepare("SELECT *, 'customer' AS role FROM customer WHERE email = ?").get(email) ||
    db.prepare("SELECT *, 'umkm'     AS role FROM umkm     WHERE email = ?").get(email) ||
    db.prepare("SELECT *, 'driver'   AS role FROM driver   WHERE email = ?").get(email)
  );
}

// ── Register ──────────────────────────────────────────────────────────────────
app.post('/api/register', (req, res) => {
  const { nama, email, password, role } = req.body;
  if (!nama || !email || !password || !role) {
    return res.status(400).json({ sukses: false, pesan: 'Semua kolom wajib diisi.' });
  }
  if (!['customer', 'umkm', 'driver'].includes(role)) {
    return res.status(400).json({ sukses: false, pesan: 'Role tidak valid.' });
  }
  if (findUserByEmail(email)) {
    return res.status(409).json({ sukses: false, pesan: 'Email sudah terdaftar.' });
  }

  const hash = bcrypt.hashSync(password, 10);
  if (role === 'customer') {
    db.prepare('INSERT INTO customer (nama, email, password) VALUES (?, ?, ?)').run(nama, email, hash);
  } else if (role === 'umkm') {
    db.prepare('INSERT INTO umkm (nama, email, password) VALUES (?, ?, ?)').run(nama, email, hash);
  } else {
    db.prepare('INSERT INTO driver (nama, email, password) VALUES (?, ?, ?)').run(nama, email, hash);
  }

  res.json({ sukses: true, pesan: 'Akun berhasil dibuat.' });
});

// ── Login ─────────────────────────────────────────────────────────────────────
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ sukses: false, pesan: 'Email dan kata sandi wajib diisi.' });
  }
  const user = findUserByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ sukses: false, pesan: 'Email atau kata sandi salah.' });
  }
  res.json({ sukses: true, id: user.id, role: user.role, nama: user.nama, email: user.email });
});

// ── Toko UMKM: GET ────────────────────────────────────────────────────────────
app.get('/api/toko/:id', (req, res) => {
  const row = db.prepare(
    'SELECT id, nama, email, deskripsi, alamat, jam_buka, jam_tutup, hp, min_order, kategori FROM umkm WHERE id = ?'
  ).get(Number(req.params.id));
  if (!row) return res.status(404).json({ sukses: false });
  res.json({ sukses: true, toko: row });
});

// ── Toko UMKM: PATCH ──────────────────────────────────────────────────────────
app.patch('/api/toko/:id', (req, res) => {
  const allowed = ['nama', 'deskripsi', 'alamat', 'jam_buka', 'jam_tutup', 'hp', 'min_order', 'kategori'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  if (!Object.keys(updates).length) return res.status(400).json({ sukses: false, pesan: 'Tidak ada field valid.' });
  const sets = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE umkm SET ${sets} WHERE id = ?`).run(...Object.values(updates), Number(req.params.id));
  res.json({ sukses: true });
});

// ── Daftar semua UMKM (customer-facing) ──────────────────────────────────────
app.get('/api/umkm', (req, res) => {
  const rows = db.prepare(
    'SELECT id, nama, kategori, deskripsi, alamat, jam_buka, jam_tutup, hp, min_order FROM umkm ORDER BY nama'
  ).all();
  res.json(rows);
});

// ── Lookup id dari email (fallback sesi) — role: umkm | customer | driver ─────
app.get('/api/sesi', (req, res) => {
  const { email, role } = req.query;
  if (!email) return res.status(400).json({ sukses: false });
  const tabel = role === 'customer' ? 'customer' : role === 'driver' ? 'driver' : 'umkm';
  const row = db.prepare(`SELECT id FROM ${tabel} WHERE email = ?`).get(email);
  if (!row) return res.status(404).json({ sukses: false });
  res.json({ sukses: true, id: row.id });
});

// ── Driver: GET semua ─────────────────────────────────────────────────────────
app.get('/api/driver', (req, res) => {
  res.json(db.prepare('SELECT id, nama, hp, kendaraan, plat FROM driver ORDER BY nama').all());
});

// ── Driver: GET by id ─────────────────────────────────────────────────────────
app.get('/api/driver/:id', (req, res) => {
  const row = db.prepare('SELECT id, nama, email, hp, kendaraan, plat FROM driver WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ sukses: false });
  res.json({ sukses: true, driver: row });
});

// ── Driver: GET pesanan milik driver ─────────────────────────────────────────
app.get('/api/driver/:id/pesanan', (req, res) => {
  const { status } = req.query;
  let sql = `
    SELECT p.*, c.nama AS customer_nama, u.nama AS umkm_nama
    FROM pesanan p
    LEFT JOIN customer c ON p.customer_id = c.id
    LEFT JOIN umkm u     ON p.umkm_id = u.id
    WHERE p.driver_id = ?
  `;
  const params = [Number(req.params.id)];
  if (status) { sql += ' AND p.status = ?'; params.push(status); }
  sql += ' ORDER BY p.id DESC';
  const list = db.prepare(sql).all(...params);
  res.json(list.map(p => ({
    ...p,
    items: db.prepare('SELECT * FROM pesanan_item WHERE pesanan_id = ?').all(p.id)
  })));
});

// ── Pesanan: PATCH status (driver update) ─────────────────────────────────────
app.patch('/api/pesanan/:id/status', (req, res) => {
  const { status } = req.body;
  const allowed = ['menunggu', 'diproses', 'dikirim', 'selesai', 'dibatalkan'];
  if (!allowed.includes(status)) return res.status(400).json({ sukses: false, pesan: 'Status tidak valid.' });
  db.prepare('UPDATE pesanan SET status = ? WHERE id = ?').run(status, Number(req.params.id));
  res.json({ sukses: true });
});

// ── Driver: PATCH ─────────────────────────────────────────────────────────────
app.patch('/api/driver/:id', (req, res) => {
  const allowed = ['nama', 'hp', 'kendaraan', 'plat'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  if (!Object.keys(updates).length) return res.status(400).json({ sukses: false, pesan: 'Tidak ada field valid.' });
  const sets = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE driver SET ${sets} WHERE id = ?`).run(...Object.values(updates), Number(req.params.id));
  res.json({ sukses: true });
});

// ── Menu: GET all / by UMKM ───────────────────────────────────────────────────
const SQL_MENU_BASE = `
  SELECT m.*, u.nama AS umkm_nama
  FROM menu m
  LEFT JOIN umkm u ON m.umkm_id = u.id
`;

app.get('/api/menu', (req, res) => {
  const { umkm_id } = req.query;
  const sql = umkm_id ? SQL_MENU_BASE + ' WHERE m.umkm_id = ? ORDER BY m.id' : SQL_MENU_BASE + ' ORDER BY m.id';
  res.json(umkm_id ? db.prepare(sql).all(Number(umkm_id)) : db.prepare(sql).all());
});

// ── Menu: GET populer ─────────────────────────────────────────────────────────
app.get('/api/menu/populer', (req, res) => {
  res.json(db.prepare(SQL_MENU_BASE + ' WHERE m.is_populer = 1 ORDER BY m.id').all());
});

// ── Menu: POST ────────────────────────────────────────────────────────────────
app.post('/api/menu', (req, res) => {
  const { nama, harga, deskripsi, gambar, kategori, tags, emoji, rating, umkm_id } = req.body;
  if (!nama || !harga) return res.status(400).json({ sukses: false, pesan: 'nama dan harga wajib diisi.' });
  const result = db.prepare(
    'INSERT INTO menu (nama, harga, deskripsi, gambar, kategori, tags, emoji, rating, umkm_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(nama, Number(harga), deskripsi||null, gambar||null, kategori||null, tags||null, emoji||null, rating||0, umkm_id||null);
  res.json({ sukses: true, id: result.lastInsertRowid });
});

// ── Menu: PATCH ───────────────────────────────────────────────────────────────
app.patch('/api/menu/:id', (req, res) => {
  const allowed = ['nama','harga','deskripsi','kategori','tags','emoji','rating','is_populer','is_aktif'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  if (!Object.keys(updates).length) return res.status(400).json({ sukses: false, pesan: 'Tidak ada field valid.' });
  const sets = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE menu SET ${sets} WHERE id = ?`).run(...Object.values(updates), Number(req.params.id));
  res.json({ sukses: true });
});

// ── Menu: DELETE ──────────────────────────────────────────────────────────────
app.delete('/api/menu/:id', (req, res) => {
  db.prepare('DELETE FROM menu WHERE id = ?').run(Number(req.params.id));
  res.json({ sukses: true });
});

// ── Produk: GET all / by UMKM ─────────────────────────────────────────────────
const SQL_PRODUK_BASE = `
  SELECT p.*, u.nama AS umkm_nama
  FROM produk p
  LEFT JOIN umkm u ON p.umkm_id = u.id
`;

app.get('/api/produk', (req, res) => {
  const { umkm_id } = req.query;
  const sql = umkm_id ? SQL_PRODUK_BASE + ' WHERE p.umkm_id = ? ORDER BY p.id' : SQL_PRODUK_BASE + ' ORDER BY p.id';
  res.json(umkm_id ? db.prepare(sql).all(Number(umkm_id)) : db.prepare(sql).all());
});

// ── Produk: GET populer ───────────────────────────────────────────────────────
app.get('/api/produk/populer', (req, res) => {
  res.json(db.prepare(SQL_PRODUK_BASE + ' WHERE p.is_populer = 1 ORDER BY p.id').all());
});

// ── Produk: POST ──────────────────────────────────────────────────────────────
app.post('/api/produk', (req, res) => {
  const { nama, harga, satuan, deskripsi, kategori, tags, emoji, badge, stok, is_populer, umkm_id } = req.body;
  if (!nama || !harga) return res.status(400).json({ sukses: false, pesan: 'nama dan harga wajib diisi.' });
  const result = db.prepare(
    'INSERT INTO produk (nama, harga, satuan, deskripsi, kategori, tags, emoji, badge, stok, is_populer, umkm_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(nama, Number(harga), satuan||null, deskripsi||null, kategori||null, tags||null, emoji||null, badge||null, stok??1, is_populer||0, umkm_id||null);
  res.json({ sukses: true, id: result.lastInsertRowid });
});

// ── Produk: PATCH ─────────────────────────────────────────────────────────────
app.patch('/api/produk/:id', (req, res) => {
  const allowed = ['nama','harga','satuan','deskripsi','kategori','tags','emoji','badge','stok','is_populer'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  if (!Object.keys(updates).length) return res.status(400).json({ sukses: false, pesan: 'Tidak ada field valid.' });
  const sets = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE produk SET ${sets} WHERE id = ?`).run(...Object.values(updates), Number(req.params.id));
  res.json({ sukses: true });
});

// ── Produk: DELETE ────────────────────────────────────────────────────────────
app.delete('/api/produk/:id', (req, res) => {
  db.prepare('DELETE FROM produk WHERE id = ?').run(Number(req.params.id));
  res.json({ sukses: true });
});

// ── Kolom tambahan customer (idempotent) ──────────────────────────────────────
const custCols = db.prepare('PRAGMA table_info(customer)').all().map(c => c.name);
if (!custCols.includes('hp'))     db.exec('ALTER TABLE customer ADD COLUMN hp     TEXT');
if (!custCols.includes('alamat')) db.exec('ALTER TABLE customer ADD COLUMN alamat TEXT');

// ── Customer: GET ─────────────────────────────────────────────────────────────
app.get('/api/customer/:id', (req, res) => {
  const row = db.prepare('SELECT id, nama, email, hp, alamat FROM customer WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ sukses: false });
  res.json({ sukses: true, customer: row });
});

// ── Customer: PATCH ───────────────────────────────────────────────────────────
app.patch('/api/customer/:id', (req, res) => {
  const allowed = ['nama', 'hp', 'alamat'];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  if (!Object.keys(updates).length) return res.status(400).json({ sukses: false, pesan: 'Tidak ada field valid.' });
  const sets = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE customer SET ${sets} WHERE id = ?`).run(...Object.values(updates), Number(req.params.id));
  res.json({ sukses: true });
});

// ── Tabel pesanan ─────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS pesanan (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id       INTEGER,
    umkm_id           INTEGER,
    total             INTEGER NOT NULL,
    metode_bayar      TEXT    NOT NULL,
    alamat_pengiriman TEXT,
    status            TEXT    NOT NULL DEFAULT 'menunggu',
    waktu             TEXT    NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pesanan_item (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    pesanan_id   INTEGER NOT NULL REFERENCES pesanan(id),
    menu_id      INTEGER,
    produk_id    INTEGER,
    nama_item    TEXT,
    jumlah       INTEGER NOT NULL,
    harga_satuan INTEGER NOT NULL
  );
`);

// idempotent: tambah kolom jika DB lama belum punya
const pesananCols = db.prepare('PRAGMA table_info(pesanan)').all().map(c => c.name);
if (!pesananCols.includes('alamat_pengiriman')) db.exec('ALTER TABLE pesanan ADD COLUMN alamat_pengiriman TEXT');
if (!pesananCols.includes('driver_id'))         db.exec('ALTER TABLE pesanan ADD COLUMN driver_id INTEGER');

// ── Pesanan: POST (checkout) ──────────────────────────────────────────────────
app.post('/api/pesanan', (req, res) => {
  const { customer_id, metode_bayar, items, alamat_pengiriman } = req.body;
  if (!metode_bayar || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ sukses: false, pesan: 'Data tidak lengkap.' });
  }

  let total = 0;
  const resolved = [];

  for (const item of items) {
    if (item.tipe === 'ranking') {
      if (!item.nama || !item.harga) {
        return res.status(400).json({ sukses: false, pesan: 'Data ranking item tidak lengkap.' });
      }
      total += item.harga * item.jumlah;
      resolved.push({ id: null, nama: item.nama, harga: item.harga, umkm_id: null, tipe: 'ranking', jumlah: item.jumlah });
      continue;
    }
    let row;
    if (item.tipe === 'menu') {
      row = db.prepare('SELECT id, nama, harga, umkm_id FROM menu WHERE id = ?').get(item.id);
    } else {
      row = db.prepare('SELECT id, nama, harga, umkm_id FROM produk WHERE id = ?').get(item.id);
    }
    if (!row) return res.status(400).json({ sukses: false, pesan: `Item id ${item.id} tidak ditemukan.` });
    total += row.harga * item.jumlah;
    resolved.push({ ...row, tipe: item.tipe, jumlah: item.jumlah });
  }

  const umkm_id = resolved[0]?.umkm_id || null;
  const waktu   = new Date().toISOString();

  // Auto-assign driver secara acak
  const semuaDriver = db.prepare('SELECT id FROM driver').all();
  const driverId    = semuaDriver.length
    ? semuaDriver[Math.floor(Math.random() * semuaDriver.length)].id
    : null;

  const pesananResult = db.prepare(
    'INSERT INTO pesanan (customer_id, umkm_id, total, metode_bayar, alamat_pengiriman, driver_id, status, waktu) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(customer_id || null, umkm_id, total, metode_bayar, alamat_pengiriman || null, driverId, 'menunggu', waktu);

  const pesananId = pesananResult.lastInsertRowid;

  const insItem = db.prepare(
    'INSERT INTO pesanan_item (pesanan_id, menu_id, produk_id, nama_item, jumlah, harga_satuan) VALUES (?, ?, ?, ?, ?, ?)'
  );
  db.transaction(() => {
    for (const item of resolved) {
      insItem.run(
        pesananId,
        item.tipe === 'menu'   ? item.id : null,
        item.tipe === 'produk' ? item.id : null,
        item.nama, item.jumlah, item.harga
      );
    }
  })();

  res.json({ sukses: true, id: pesananId, total });
});

// ── Pesanan: GET satu (detail + items) ───────────────────────────────────────
app.get('/api/pesanan/:id', (req, res) => {
  const pesanan = db.prepare(`
    SELECT p.*, c.nama AS customer_nama, u.nama AS umkm_nama,
           d.nama AS driver_nama, d.hp AS driver_hp,
           d.kendaraan AS driver_kendaraan, d.plat AS driver_plat
    FROM pesanan p
    LEFT JOIN customer c ON p.customer_id = c.id
    LEFT JOIN umkm u     ON p.umkm_id = u.id
    LEFT JOIN driver d   ON p.driver_id = d.id
    WHERE p.id = ?
  `).get(Number(req.params.id));
  if (!pesanan) return res.status(404).json({ sukses: false });
  const items = db.prepare('SELECT * FROM pesanan_item WHERE pesanan_id = ?').all(pesanan.id);
  res.json({ sukses: true, pesanan: { ...pesanan, items } });
});

// ── Pesanan: GET daftar by customer ──────────────────────────────────────────
app.get('/api/pesanan', (req, res) => {
  const { customer_id } = req.query;
  if (!customer_id) return res.status(400).json({ sukses: false, pesan: 'customer_id wajib.' });
  const list = db.prepare(`
    SELECT p.*, u.nama AS umkm_nama,
           d.nama AS driver_nama, d.hp AS driver_hp,
           d.kendaraan AS driver_kendaraan, d.plat AS driver_plat
    FROM pesanan p
    LEFT JOIN umkm u   ON p.umkm_id = u.id
    LEFT JOIN driver d ON p.driver_id = d.id
    WHERE p.customer_id = ?
    ORDER BY p.id DESC
  `).all(Number(customer_id));
  const result = list.map(p => ({
    ...p,
    items: db.prepare('SELECT * FROM pesanan_item WHERE pesanan_id = ?').all(p.id)
  }));
  res.json(result);
});

// ── Ulasan ────────────────────────────────────────────────────────────────────
app.get('/api/ulasan', (req, res) => {
  const { target_nama } = req.query;
  if (target_nama) {
    return res.json(db.prepare('SELECT * FROM ulasan WHERE target_nama = ? ORDER BY id DESC').all(target_nama));
  }
  res.json(db.prepare('SELECT * FROM ulasan ORDER BY id DESC').all());
});

app.post('/api/ulasan', (req, res) => {
  const { customer_id, customer_nama, target_nama, target_tipe, rating, komentar } = req.body;
  if (!customer_id || !target_nama || !target_tipe || !rating) {
    return res.status(400).json({ sukses: false, pesan: 'Data tidak lengkap.' });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ sukses: false, pesan: 'Rating harus 1–5.' });
  }
  const existing = db.prepare('SELECT id FROM ulasan WHERE customer_id = ? AND target_nama = ?').get(Number(customer_id), target_nama);
  if (existing) {
    return res.status(409).json({ sukses: false, pesan: 'Kamu sudah mengulas tempat ini.' });
  }
  const tanggal = new Date().toISOString().slice(0, 10);
  const result  = db.prepare(
    'INSERT INTO ulasan (customer_id, customer_nama, target_nama, target_tipe, rating, komentar, tanggal) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(Number(customer_id), customer_nama || 'Anonim', target_nama, target_tipe, Number(rating), komentar || '', tanggal);
  res.json({ sukses: true, id: result.lastInsertRowid });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Luwiko server berjalan di http://localhost:${PORT}`));

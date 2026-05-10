const express = require('express');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const multer = require('multer');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data', 'perfumes.json');
const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');

// Ensure directories exist
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(path.dirname(DATA_FILE))) fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, uuidv4() + ext);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Data helpers
function readData() {
  if (!fs.existsSync(DATA_FILE)) return { perfumes: [] };
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); }
  catch { return { perfumes: [] }; }
}
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── PUBLIC ROUTES ───────────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ─── API ROUTES ──────────────────────────────────────────────────
// GET all perfumes
app.get('/api/perfumes', (req, res) => {
  const { search, sort } = req.query;
  let { perfumes } = readData();
  if (search) {
    const q = search.toLowerCase();
    perfumes = perfumes.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (p.notes && p.notes.toLowerCase().includes(q))
    );
  }
  if (sort === 'price_asc') perfumes.sort((a, b) => a.price - b.price);
  if (sort === 'price_desc') perfumes.sort((a, b) => b.price - a.price);
  if (sort === 'name') perfumes.sort((a, b) => a.name.localeCompare(b.name));
  res.json(perfumes);
});

// GET single perfume
app.get('/api/perfumes/:id', (req, res) => {
  const { perfumes } = readData();
  const perfume = perfumes.find(p => p.id === req.params.id);
  if (!perfume) return res.status(404).json({ error: 'No encontrado' });
  res.json(perfume);
});

// POST create perfume
app.post('/api/perfumes', upload.single('image'), (req, res) => {
  const { name, price, stock, description, notes } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Nombre y precio son requeridos' });

  const data = readData();
  const newPerfume = {
    id: uuidv4(),
    name: name.trim(),
    price: parseFloat(price),
    stock: parseInt(stock) || 0,
    description: description?.trim() || '',
    notes: notes?.trim() || '',
    image: req.file ? `/uploads/${req.file.filename}` : '/images/default-perfume.jpg',
    createdAt: new Date().toISOString()
  };

  data.perfumes.unshift(newPerfume);
  writeData(data);
  res.status(201).json(newPerfume);
});

// PUT update perfume
app.put('/api/perfumes/:id', upload.single('image'), (req, res) => {
  const data = readData();
  const idx = data.perfumes.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'No encontrado' });

  const { name, price, stock, description, notes } = req.body;
  const old = data.perfumes[idx];

  // Delete old image if replaced
  if (req.file && old.image && old.image.startsWith('/uploads/')) {
    const oldPath = path.join(__dirname, 'public', old.image);
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
  }

  data.perfumes[idx] = {
    ...old,
    name: name?.trim() || old.name,
    price: price ? parseFloat(price) : old.price,
    stock: stock !== undefined ? parseInt(stock) : old.stock,
    description: description?.trim() ?? old.description,
    notes: notes?.trim() ?? old.notes,
    image: req.file ? `/uploads/${req.file.filename}` : old.image,
    updatedAt: new Date().toISOString()
  };

  writeData(data);
  res.json(data.perfumes[idx]);
});

// DELETE perfume
app.delete('/api/perfumes/:id', (req, res) => {
  const data = readData();
  const idx = data.perfumes.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'No encontrado' });

  const [removed] = data.perfumes.splice(idx, 1);
  if (removed.image && removed.image.startsWith('/uploads/')) {
    const imgPath = path.join(__dirname, 'public', removed.image);
    if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
  }

  writeData(data);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`\n✨ Perfume Catalog running at http://localhost:${PORT}`);
  console.log(`🔐 Admin panel at http://localhost:${PORT}/admin\n`);
});

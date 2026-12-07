const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const XLSX = require('xlsx');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Directories
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');
const ACTIVATION_TYPES_FILE = path.join(DATA_DIR, 'activation-types.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const CLIENT_DIST = path.resolve(__dirname, 'client', 'dist');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Static serving
app.use('/uploads', express.static(UPLOADS_DIR, { dotfiles: 'allow' }));
app.get('/sw.js', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  const distSw = path.join(CLIENT_DIST, 'sw.js');
  if (fs.existsSync(distSw)) {
    return res.sendFile('sw.js', { root: CLIENT_DIST, dotfiles: 'allow' });
  }
  return res.sendFile('sw.js', { root: path.resolve(__dirname, 'client', 'public'), dotfiles: 'allow' });
});
app.get('/', (req, res) => {
  const indexHtml = fs.readFileSync(path.join(CLIENT_DIST, 'index.html'), 'utf8');
  res.setHeader('Content-Type', 'text/html');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(indexHtml);
});
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { dotfiles: 'allow' }));
}
app.get('/mockup.html', (req, res) => {
  res.sendFile('mockup.html', { root: __dirname, dotfiles: 'allow' });
});

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const safeName = file.fieldname + '-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + ext;
    cb(null, safeName);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB
});

// Helpers
function getUsers() {
  try {
    if (!fs.existsSync(USERS_FILE)) return [];
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8') || '[]');
  } catch (err) {
    console.error('Error reading users:', err);
    return [];
  }
}

function getEvents() {
  try {
    if (!fs.existsSync(EVENTS_FILE)) return [];
    return JSON.parse(fs.readFileSync(EVENTS_FILE, 'utf8') || '[]');
  } catch (err) {
    console.error('Error reading events:', err);
    return [];
  }
}

function saveEvents(events) {
  try {
    fs.writeFileSync(EVENTS_FILE, JSON.stringify(events, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error saving events:', err);
    return false;
  }
}

function saveUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error saving users:', err);
    return false;
  }
}

function getActivationTypes() {
  try {
    if (!fs.existsSync(ACTIVATION_TYPES_FILE)) return [];
    return JSON.parse(fs.readFileSync(ACTIVATION_TYPES_FILE, 'utf8') || '[]');
  } catch (err) {
    console.error('Error reading activation types:', err);
    return [];
  }
}

function saveActivationTypes(types) {
  try {
    fs.writeFileSync(ACTIVATION_TYPES_FILE, JSON.stringify(types, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error saving activation types:', err);
    return false;
  }
}

// Authentication & Isolation Middleware
function authenticate(req, res, next) {
  const users = getUsers();
  const rawUser = req.headers['x-user'] || req.headers['authorization'] || req.query.auth || req.query.user || req.query.username;
  let user = null;

  if (rawUser) {
    const cleanUsername = rawUser.replace('Bearer ', '').trim().toLowerCase();
    user = users.find(u => u.username.toLowerCase() === cleanUsername);
  }

  // Default fallback to 'balikpapan' if unspecified for easy testing
  if (!user) {
    user = users.find(u => u.username === 'balikpapan') || users[0];
  }

  req.user = user;
  next();
}

app.use(authenticate);

// ======================== API ROUTES ========================

// 1. Auth routes
app.get('/api/auth/me', (req, res) => {
  const { password, ...safeUser } = req.user;
  res.json({ success: true, user: safeUser });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username dan password wajib diisi' });
  }

  const users = getUsers();
  const found = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());

  if (!found || found.password !== password) {
    return res.status(401).json({ success: false, message: 'Username atau password salah' });
  }

  const { password: _, ...safeUser } = found;
  res.json({ success: true, user: safeUser });
});

app.get('/api/users', (req, res) => {
  const users = getUsers().map(({ password, ...u }) => u);
  res.json({ success: true, users });
});

// Admin: Create new user / outlet
app.post('/api/users', (req, res) => {
  const currentUser = req.user;
  if (currentUser.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Hanya Admin Area yang dapat menambah user' });
  }

  const { username, password, name, role, outletId, outletName, targetMonthlyBox, targetMonthlyRevenue, sdmList, yearlyTargets } = req.body;
  if (!username || !name) {
    return res.status(400).json({ success: false, message: 'Username dan Nama wajib diisi' });
  }

  const cleanUsername = username.trim().toLowerCase().replace(/\s+/g, '');
  const users = getUsers();
  const exists = users.find(u => u.username.toLowerCase() === cleanUsername);
  if (exists) {
    return res.status(400).json({ success: false, message: `Username '${cleanUsername}' sudah digunakan` });
  }

  const newUser = {
    username: cleanUsername,
    password: password || '123456',
    name: name.trim(),
    role: role || 'pic',
    outletId: (role === 'admin' || role === 'viewer') ? null : (outletId || 'OUT').toUpperCase().trim(),
    outletName: role === 'admin' ? 'Kantor Area / Marketing' : role === 'viewer' ? 'Kantor Area / View Only' : (outletName || `Amanda Brownies ${name}`).trim(),
    avatar: name.trim().charAt(0).toUpperCase() || 'O',
    targetMonthlyBox: Number(targetMonthlyBox) || 200,
    targetMonthlyRevenue: Number(targetMonthlyRevenue) || ((Number(targetMonthlyBox) || 200) * 54000),
    yearlyTargets: yearlyTargets || undefined,
    sdmList: Array.isArray(sdmList) ? sdmList : (typeof sdmList === 'string' ? sdmList.split(',').map(s => s.trim()).filter(Boolean) : [name])
  };

  users.push(newUser);
  saveUsers(users);

  const { password: _, ...safeUser } = newUser;
  res.json({ success: true, message: 'User berhasil ditambahkan', user: safeUser });
});

// Admin: Update user / outlet
app.put('/api/users/:username', (req, res) => {
  const currentUser = req.user;
  if (currentUser.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Hanya Admin Area yang dapat mengedit user' });
  }

  const targetUsername = req.params.username.toLowerCase();
  const users = getUsers();
  const userIdx = users.findIndex(u => u.username.toLowerCase() === targetUsername);
  if (userIdx === -1) {
    return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
  }

  const body = req.body;
  const user = users[userIdx];

  if (body.name) user.name = body.name.trim();
  if (body.password) user.password = body.password.trim();
  if (body.outletId !== undefined) user.outletId = body.outletId ? body.outletId.toUpperCase().trim() : null;
  if (body.outletName) user.outletName = body.outletName.trim();
  if (body.targetMonthlyBox !== undefined) user.targetMonthlyBox = Number(body.targetMonthlyBox);
  if (body.targetMonthlyRevenue !== undefined) user.targetMonthlyRevenue = Number(body.targetMonthlyRevenue);
  if (body.sdmList !== undefined) {
    user.sdmList = Array.isArray(body.sdmList) ? body.sdmList : (typeof body.sdmList === 'string' ? body.sdmList.split(',').map(s => s.trim()).filter(Boolean) : [user.name]);
  }
  if (body.avatar) user.avatar = body.avatar.toUpperCase();
  if (body.yearlyTargets !== undefined) user.yearlyTargets = body.yearlyTargets;

  users[userIdx] = user;
  saveUsers(users);

  const { password: _, ...safeUser } = user;
  res.json({ success: true, message: 'User berhasil diperbarui', user: safeUser });
});

// Admin: Delete user / outlet
app.delete('/api/users/:username', (req, res) => {
  const currentUser = req.user;
  if (currentUser.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Hanya Admin Area yang dapat menghapus user' });
  }

  const targetUsername = req.params.username.toLowerCase();
  if (targetUsername === 'admin') {
    return res.status(400).json({ success: false, message: 'User Admin Area tidak dapat dihapus' });
  }

  let users = getUsers();
  const beforeLen = users.length;
  users = users.filter(u => u.username.toLowerCase() !== targetUsername);

  if (users.length === beforeLen) {
    return res.status(404).json({ success: false, message: 'User tidak ditemukan' });
  }

  saveUsers(users);
  res.json({ success: true, message: `User '${targetUsername}' berhasil dihapus` });
});

// ==========================================
// CRUD JENIS AKTIVASI (ACTIVATION TYPES)
// ==========================================

// Get all activation types with usage count
app.get('/api/activation-types', (req, res) => {
  const types = getActivationTypes();
  const events = getEvents();

  const enriched = types.map(t => {
    const count = events.filter(e => (e.type || '').toLowerCase().trim() === (t.name || '').toLowerCase().trim()).length;
    return {
      ...t,
      eventCount: count
    };
  });

  res.json({ success: true, types: enriched });
});

// Admin: Create new activation type
app.post('/api/activation-types', (req, res) => {
  const currentUser = req.user;
  if (currentUser.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Hanya Admin Area yang dapat menambah jenis aktivasi' });
  }

  const { name, description, icon, color, targetBoxRecommendation, targetRevenueRecommendation, isActive } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Nama Jenis Aktivasi wajib diisi' });
  }

  const cleanName = name.trim();
  const types = getActivationTypes();
  const exists = types.find(t => t.name.toLowerCase().trim() === cleanName.toLowerCase());
  if (exists) {
    return res.status(400).json({ success: false, message: `Jenis Aktivasi '${cleanName}' sudah terdaftar` });
  }

  const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `type-${Date.now()}`;
  const targetBox = Number(targetBoxRecommendation) || 30;
  const targetRev = Number(targetRevenueRecommendation) || (targetBox * 54000);

  const newType = {
    id: slug,
    name: cleanName,
    description: (description || '').trim(),
    icon: icon || 'Store',
    color: color || '#0066CC',
    targetBoxRecommendation: targetBox,
    targetRevenueRecommendation: targetRev,
    isActive: isActive !== undefined ? !!isActive : true,
    createdAt: new Date().toISOString()
  };

  types.push(newType);
  saveActivationTypes(types);

  res.json({ success: true, message: 'Jenis Aktivasi berhasil ditambahkan', item: { ...newType, eventCount: 0 } });
});

// Admin: Update activation type
app.put('/api/activation-types/:id', (req, res) => {
  const currentUser = req.user;
  if (currentUser.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Hanya Admin Area yang dapat mengedit jenis aktivasi' });
  }

  const targetId = req.params.id;
  const types = getActivationTypes();
  const idx = types.findIndex(t => t.id === targetId);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Jenis Aktivasi tidak ditemukan' });
  }

  const body = req.body;
  const currentItem = types[idx];
  const oldName = currentItem.name;

  if (body.name && body.name.trim()) {
    const cleanName = body.name.trim();
    const duplicate = types.find(t => t.id !== targetId && t.name.toLowerCase().trim() === cleanName.toLowerCase());
    if (duplicate) {
      return res.status(400).json({ success: false, message: `Jenis Aktivasi '${cleanName}' sudah digunakan oleh tipe lain` });
    }
    currentItem.name = cleanName;

    // Update existing events if name changed to keep data synchronized
    if (oldName !== cleanName) {
      const events = getEvents();
      let eventUpdated = false;
      events.forEach(e => {
        if ((e.type || '').toLowerCase().trim() === oldName.toLowerCase().trim()) {
          e.type = cleanName;
          eventUpdated = true;
        }
      });
      if (eventUpdated) saveEvents(events);
    }
  }

  if (body.description !== undefined) currentItem.description = (body.description || '').trim();
  if (body.icon) currentItem.icon = body.icon;
  if (body.color) currentItem.color = body.color;
  if (body.targetBoxRecommendation !== undefined) {
    currentItem.targetBoxRecommendation = Number(body.targetBoxRecommendation) || 30;
  }
  if (body.targetRevenueRecommendation !== undefined) {
    currentItem.targetRevenueRecommendation = Number(body.targetRevenueRecommendation) || (currentItem.targetBoxRecommendation * 54000);
  }
  if (body.isActive !== undefined) currentItem.isActive = !!body.isActive;
  currentItem.updatedAt = new Date().toISOString();

  types[idx] = currentItem;
  saveActivationTypes(types);

  const events = getEvents();
  const eventCount = events.filter(e => (e.type || '').toLowerCase().trim() === currentItem.name.toLowerCase().trim()).length;

  res.json({ success: true, message: 'Jenis Aktivasi berhasil diperbarui', item: { ...currentItem, eventCount } });
});

// Admin: Delete activation type
app.delete('/api/activation-types/:id', (req, res) => {
  const currentUser = req.user;
  if (currentUser.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Hanya Admin Area yang dapat menghapus jenis aktivasi' });
  }

  const targetId = req.params.id;
  let types = getActivationTypes();
  const target = types.find(t => t.id === targetId);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Jenis Aktivasi tidak ditemukan' });
  }

  // Safety check: is it used by existing events?
  const events = getEvents();
  const usedCount = events.filter(e => (e.type || '').toLowerCase().trim() === target.name.toLowerCase().trim()).length;
  if (usedCount > 0) {
    return res.status(400).json({
      success: false,
      message: `Jenis Aktivasi '${target.name}' tidak dapat dihapus karena sedang digunakan oleh ${usedCount} event. Anda dapat menonaktifkan statusnya agar tidak muncul di form baru.`
    });
  }

  types = types.filter(t => t.id !== targetId);
  saveActivationTypes(types);

  res.json({ success: true, message: `Jenis Aktivasi '${target.name}' berhasil dihapus` });
});

// 2. Events routes with strict multi-tenant isolation
app.get('/api/events', (req, res) => {
  const events = getEvents();
  const user = req.user;
  const { status, outletId, search, month } = req.query;

  let filtered = [...events];

  // Isolation check: PIC Outlet can NEVER see another outlet's events
  // AND for PIC Outlet, only display events in the current active month to save screen space (unless scope=all for semester chart / ID lookup)
  if (user.role === 'pic') {
    filtered = filtered.filter(e => e.outletId === user.outletId);

    if (req.query.scope !== 'all') {
      const now = new Date();
      const curYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      filtered = filtered.filter(e => {
        if (!e.date) return false;
        return e.date.startsWith(curYearMonth);
      });
    }
  } else if (user.role === 'admin' || user.role === 'viewer') {
    if (outletId && outletId !== 'all') {
      filtered = filtered.filter(e => e.outletId === outletId);
    }
  }

  // Admin / Viewer filter by month if explicitly provided
  if ((user.role === 'admin' || user.role === 'viewer') && month && month !== 'all') {
    filtered = filtered.filter(e => (e.date || '').startsWith(month));
  }

  if (status && status !== 'all') {
    filtered = filtered.filter(e => e.status === status);
  }

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(e =>
      e.title.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      (e.location && e.location.toLowerCase().includes(q))
    );
  }

  // Sort by date descending
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  res.json({
    success: true,
    total: filtered.length,
    events: filtered,
    userRole: user.role,
    outletId: user.outletId
  });
});

app.get('/api/events/:id', (req, res) => {
  const events = getEvents();
  const user = req.user;
  const event = events.find(e => e.id.toUpperCase() === req.params.id.toUpperCase());

  if (!event) {
    return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan' });
  }

  // Strict isolation check
  if (user.role === 'pic' && event.outletId !== user.outletId) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak: Anda tidak memiliki izin untuk melihat kegiatan outlet lain'
    });
  }

  res.json({ success: true, event });
});

// Create Rencana Aktivasi (Hanya untuk PIC Outlet)
app.post('/api/events', (req, res) => {
  const user = req.user;
  if (user.role === 'admin' || user.role === 'viewer') {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak: Akun Admin/Viewer hanya bertugas untuk pengawasan. Penambahan rencana kegiatan hanya dapat dilakukan oleh akun outlet cabang.'
    });
  }

  const events = getEvents();
  const body = req.body;

  // Determine outlet
  let outletId = user.outletId;
  let outletName = user.outletName;

  if (user.role === 'admin' && body.outletId) {
    const users = getUsers();
    const targetUser = users.find(u => u.outletId === body.outletId);
    if (targetUser) {
      outletId = targetUser.outletId;
      outletName = targetUser.outletName;
    }
  }

  if (!outletId) {
    outletId = 'BPP';
    outletName = 'Amanda Brownies Balikpapan';
  }

  // Generate ID automatically with format [KODE][YY][MM]-[00X] (e.g. BPP2611-002)
  const code = (outletId || 'BPP').toUpperCase().trim();
  const eventDate = body.date || new Date().toISOString().split('T')[0];
  let year2 = '26';
  let month2 = '11';

  if (eventDate) {
    const parts = eventDate.split('T')[0].split('-');
    if (parts.length === 3) {
      year2 = parts[0].slice(-2);
      month2 = String(parseInt(parts[1], 10)).padStart(2, '0');
    }
  }

  const prefix = `${code}${year2}${month2}-`;
  const matchingEvents = events.filter(e => {
    if ((e.outletId || '').toUpperCase() !== code) return false;
    if (e.id && e.id.toUpperCase().startsWith(prefix)) return true;
    if (e.date) {
      const eParts = e.date.split('T')[0].split('-');
      if (eParts.length === 3) {
        const eYear2 = eParts[0].slice(-2);
        const eMonth2 = String(parseInt(eParts[1], 10)).padStart(2, '0');
        if (eYear2 === year2 && eMonth2 === month2) return true;
      }
    }
    return false;
  });

  let maxSeq = 0;
  matchingEvents.forEach(e => {
    if (e.id && e.id.toUpperCase().startsWith(prefix)) {
      const num = parseInt(e.id.slice(prefix.length), 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  });

  let nextSeq = Math.max(maxSeq, matchingEvents.length) + 1;
  let generatedId = `${prefix}${String(nextSeq).padStart(3, '0')}`;
  while (events.some(e => e.id.toUpperCase() === generatedId.toUpperCase())) {
    nextSeq++;
    generatedId = `${prefix}${String(nextSeq).padStart(3, '0')}`;
  }

  // Parse SDM
  let sdmArr = [];
  if (Array.isArray(body.sdm)) {
    sdmArr = body.sdm;
  } else if (typeof body.sdm === 'string') {
    sdmArr = body.sdm.split(',').map(s => s.trim()).filter(Boolean);
  }
  if (sdmArr.length === 0) sdmArr = [user.name || 'PIC Outlet'];

  const hasDuplicateId = body.id && events.some(e => e.id.toUpperCase() === body.id.toUpperCase());
  const finalEventId = (body.id && !hasDuplicateId) ? body.id : generatedId;

  const newEvent = {
    id: finalEventId,
    outletId: outletId,
    outletName: outletName,
    createdBy: user.username,
    type: body.type || 'Pop Up Store',
    title: body.title || 'Aktivasi Penjualan Outlet',
    location: body.location || outletName,
    date: body.date || new Date().toISOString().split('T')[0],
    time: body.time || '10.00 – Selesai',
    sdm: sdmArr,
    targetQty: parseInt(body.targetQty, 10) || 30,
    targetRevenue: parseInt(body.targetRevenue, 10) || 1620000,
    notes: body.notes || '—',
    status: 'planned',
    realization: null,
    createdAt: new Date().toISOString()
  };

  events.unshift(newEvent);
  saveEvents(events);

  res.status(201).json({
    success: true,
    message: 'Rencana aktivasi berhasil dibuat',
    event: newEvent
  });
});

// Update Rencana Aktivasi (PIC hanya boleh edit jika belum diverifikasi; Admin boleh edit kapan saja)
app.put('/api/events/:id', (req, res) => {
  const user = req.user;
  const events = getEvents();
  const index = events.findIndex(e => e.id.toUpperCase() === req.params.id.toUpperCase());

  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan' });
  }

  const event = events[index];

  if (user.role === 'viewer') {
    return res.status(403).json({
      success: false,
      message: 'Akun View Only tidak memiliki izin untuk mengubah data.'
    });
  }

  if (user.role === 'pic') {
    if (event.outletId !== user.outletId) {
      return res.status(403).json({
        success: false,
        message: 'Akses ditolak: Anda tidak memiliki izin untuk mengubah kegiatan outlet lain'
      });
    }
    if (event.status !== 'planned') {
      return res.status(403).json({
        success: false,
        message: 'Aktivasi yang sudah diverifikasi tidak dapat diedit oleh outlet. Hubungi Admin Area untuk perubahan.'
      });
    }
  }

  const body = req.body;
  let sdmArr = event.sdm;
  if (Array.isArray(body.sdm)) {
    sdmArr = body.sdm.filter(Boolean);
  } else if (typeof body.sdm === 'string' && body.sdm.trim()) {
    sdmArr = body.sdm.split(',').map(s => s.trim()).filter(Boolean);
  }

  if (body.type) event.type = body.type;
  if (body.title) event.title = body.title;
  if (body.location) event.location = body.location;
  if (body.date) event.date = body.date;
  if (body.time) event.time = body.time;
  event.sdm = sdmArr;
  if (body.targetQty !== undefined) {
    const parsedQty = parseInt(body.targetQty, 10);
    if (!isNaN(parsedQty)) event.targetQty = Math.max(0, parsedQty);
  }
  if (body.targetRevenue !== undefined) {
    const parsedRev = parseInt(body.targetRevenue, 10);
    if (!isNaN(parsedRev)) event.targetRevenue = Math.max(0, parsedRev);
  }
  if (body.notes !== undefined) event.notes = body.notes;

  // Admin can also edit realization (actualQty, actualRevenue, etc.)
  if (user.role === 'admin' && body.realization && typeof body.realization === 'object') {
    const r = body.realization;
    const prev = event.realization || {
      completedAt: new Date().toISOString(),
      actualQty: 0,
      actualRevenue: 0,
      sdm: event.sdm || [],
      evaluasi: '',
      hasConstraint: false,
      isVerified: true,
      photos: []
    };
    const nextQty = r.actualQty !== undefined ? parseInt(r.actualQty, 10) : prev.actualQty;
    const nextRev = r.actualRevenue !== undefined ? parseInt(r.actualRevenue, 10) : prev.actualRevenue;
    event.realization = {
      ...prev,
      actualQty: !isNaN(nextQty) ? Math.max(0, nextQty) : prev.actualQty,
      actualRevenue: !isNaN(nextRev) ? Math.max(0, nextRev) : prev.actualRevenue,
      evaluasi: r.evaluasi !== undefined ? r.evaluasi : prev.evaluasi,
      hasConstraint: r.hasConstraint !== undefined ? !!r.hasConstraint : prev.hasConstraint,
      isVerified: true
    };
    event.status = 'completed';
  }

  event.updatedAt = new Date().toISOString();

  events[index] = event;
  saveEvents(events);

  res.json({
    success: true,
    message: 'Rencana aktivasi berhasil diperbarui',
    event
  });
});

// Hapus Event Aktivasi (Khusus Admin Area)
app.delete('/api/events/:id', (req, res) => {
  const user = req.user;
  if (user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Hanya Admin Area yang dapat menghapus kegiatan aktivasi'
    });
  }

  const events = getEvents();
  const index = events.findIndex(e => e.id.toUpperCase() === req.params.id.toUpperCase());
  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Kegiatan aktivasi tidak ditemukan' });
  }

  const [removed] = events.splice(index, 1);
  saveEvents(events);

  res.json({
    success: true,
    message: `Kegiatan aktivasi ${removed.id} berhasil dihapus`
  });
});

// Submit Report Realisasi Kegiatan + Dokumentasi
app.post('/api/events/:id/realization', (req, res) => {
  const user = req.user;
  if (user.role === 'viewer') {
    return res.status(403).json({
      success: false,
      message: 'Akun View Only tidak memiliki izin untuk mengisi realisasi.'
    });
  }
  const events = getEvents();
  const index = events.findIndex(e => e.id.toUpperCase() === req.params.id.toUpperCase());

  if (index === -1) {
    return res.status(404).json({ success: false, message: 'Kegiatan tidak ditemukan' });
  }

  const event = events[index];

  // Isolation check
  if (user.role === 'pic' && event.outletId !== user.outletId) {
    return res.status(403).json({
      success: false,
      message: 'Akses ditolak: Anda tidak memiliki wewenang untuk mengisi realisasi outlet lain'
    });
  }

  const { actualQty, actualRevenue, sdm, evaluasi, photos, hasConstraint } = req.body;

  let sdmArr = event.sdm;
  if (Array.isArray(sdm)) {
    sdmArr = sdm;
  } else if (typeof sdm === 'string' && sdm.trim()) {
    sdmArr = sdm.split(',').map(s => s.trim()).filter(Boolean);
  }

  // Alur Baru: Realisasi langsung selesai, tidak perlu verifikasi lagi
  event.status = 'completed';
  event.realization = {
    completedAt: new Date().toISOString(),
    actualQty: parseInt(actualQty, 10) || event.targetQty,
    actualRevenue: parseInt(actualRevenue, 10) || event.targetRevenue,
    sdm: sdmArr,
    evaluasi: evaluasi || 'Kegiatan berjalan lancar sesuai target.',
    hasConstraint: !!hasConstraint,
    photos: Array.isArray(photos) ? photos : [],
    isVerified: true
  };

  events[index] = event;
  saveEvents(events);

  res.json({
    success: true,
    message: 'Report realisasi & dokumentasi berhasil disimpan',
    event
  });
});

// Admin verify activation (rencana aktivasi diverifikasi sebelum realisasi)
app.post('/api/events/:id/verify', (req, res) => {
  const user = req.user;
  if (user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Hanya Admin yang dapat memverifikasi aktivasi' });
  }

  const events = getEvents();
  const event = events.find(e => e.id.toUpperCase() === req.params.id.toUpperCase());

  if (!event) {
    return res.status(404).json({ success: false, message: 'Kegiatan aktivasi tidak ditemukan' });
  }

  event.status = 'verified';
  event.verifiedAt = new Date().toISOString();
  event.verifiedBy = user.name || user.username || 'Admin Area';
  saveEvents(events);

  res.json({ success: true, message: 'Aktivasi berhasil diverifikasi dan diteruskan ke outlet', event });
});

// Upload endpoint
app.post('/api/upload', upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah' });
  }

  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({
    success: true,
    url: fileUrl,
    filename: req.file.filename,
    caption: req.body.caption || 'Foto Dokumentasi Kegiatan'
  });
});

// Multi-upload endpoint
app.post('/api/uploads', upload.array('photos', 8), (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah' });
  }

  const results = req.files.map(file => ({
    url: `/uploads/${file.filename}`,
    filename: file.filename,
    caption: 'Foto Dokumentasi'
  }));

  res.json({ success: true, files: results });
});

// Stats endpoint
app.get('/api/stats', (req, res) => {
  const events = getEvents();
  const user = req.user;
  const users = getUsers();

  if (user.role === 'viewer') {
    return res.status(403).json({
      success: false,
      message: 'Akun View Only tidak memiliki izin untuk mengubah data.'
    });
  }

  if (user.role === 'pic') {
    // Stats specifically for this outlet in the current active month
    const now = new Date();
    const curYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const myEvents = events.filter(e => e.outletId === user.outletId && (e.date || '').startsWith(curYearMonth));
    const targetRevenue = user.targetMonthlyRevenue ?? 0;
    const targetBox = user.targetMonthlyBox ?? 0;

    let actualRevenue = 0;
    let actualBox = 0;
    let completedCount = 0;
    let plannedCount = 0;

    myEvents.forEach(e => {
      if (e.realization) {
        actualRevenue += e.realization.actualRevenue || 0;
        actualBox += e.realization.actualQty || 0;
        completedCount++;
      } else {
        plannedCount++;
      }
    });

    const percent = targetRevenue > 0 ? Math.round((actualRevenue / targetRevenue) * 100) : 0;

    return res.json({
      success: true,
      role: 'pic',
      outletName: user.outletName,
      totalEvents: myEvents.length,
      completedEvents: completedCount,
      plannedEvents: plannedCount,
      targetRevenue,
      actualRevenue,
      targetBox,
      actualBox,
      percentage: percent
    });
  }

  // Admin stats: Cross-outlet summary & rankings
  let totalRevenue = 0;
  let totalTarget = 0;
  let completedCount = 0;
  let plannedCount = 0;

  const outletMap = {};

  // Initialize all known outlets
  users.filter(u => u.role === 'pic').forEach(u => {
    outletMap[u.outletId] = {
      outletId: u.outletId,
      name: u.outletName.replace('Amanda Brownies ', ''),
      fullName: u.outletName,
      totalEvents: 0,
      completedEvents: 0,
      plannedEvents: 0,
      targetRevenue: u.targetMonthlyRevenue || 10000000,
      actualRevenue: 0,
      targetBox: u.targetMonthlyBox || 200,
      actualBox: 0
    };
    totalTarget += (u.targetMonthlyRevenue || 10000000);
  });

  events.forEach(e => {
    if (!outletMap[e.outletId]) {
      outletMap[e.outletId] = {
        outletId: e.outletId,
        name: e.outletName,
        fullName: e.outletName,
        totalEvents: 0,
        completedEvents: 0,
        plannedEvents: 0,
        targetRevenue: 0,
        actualRevenue: 0,
        targetBox: 0,
        actualBox: 0
      };
    }

    const ot = outletMap[e.outletId];
    ot.totalEvents++;

    if (e.realization) {
      completedCount++;
      ot.completedEvents++;
      ot.actualRevenue += (e.realization.actualRevenue || 0);
      ot.actualBox += (e.realization.actualQty || 0);
      totalRevenue += (e.realization.actualRevenue || 0);
    } else {
      plannedCount++;
      ot.plannedEvents++;
    }
  });

  const rankings = Object.values(outletMap)
    .map(ot => ({
      ...ot,
      percentage: ot.targetRevenue > 0 ? Math.round((ot.actualRevenue / ot.targetRevenue) * 100) : 0
    }))
    .sort((a, b) => b.actualRevenue - a.actualRevenue);

  res.json({
    success: true,
    role: 'admin',
    totalOutlets: Object.keys(outletMap).length,
    totalEvents: events.length,
    completedEvents: completedCount,
    plannedEvents: plannedCount,
    pendingReports: plannedCount,
    totalRevenue,
    totalTarget,
    percentage: totalTarget > 0 ? Math.round((totalRevenue / totalTarget) * 100) : 0,
    rankings
  });
});

// Excel Export endpoint with dynamic filtering
app.get('/api/export/excel', (req, res) => {
  const events = getEvents();
  const user = req.user;
  const users = getUsers();
  const { outletId, status, type, month, search, includeSummary } = req.query;

  let targetEvents = [...events];

  // Isolation check: PIC can only export their own outlet
  if (user.role === 'viewer') {
    return res.status(403).json({
      success: false,
      message: 'Akun View Only tidak memiliki izin untuk mengubah data.'
    });
  }

  if (user.role === 'pic') {
    targetEvents = targetEvents.filter(e => (e.outletId || '').toUpperCase() === (user.outletId || '').toUpperCase());
  } else if (outletId && outletId !== 'all') {
    targetEvents = targetEvents.filter(e => (e.outletId || '').toUpperCase() === outletId.toUpperCase());
  }

  // Filter by status
  if (status && status !== 'all') {
    if (status === 'completed') {
      targetEvents = targetEvents.filter(e => e.status === 'completed' || e.status === 'verified' || !!e.realization);
    } else if (status === 'verified') {
      targetEvents = targetEvents.filter(e => e.status === 'verified');
    } else if (status === 'planned') {
      targetEvents = targetEvents.filter(e => e.status === 'planned' && !e.realization);
    } else if (status === 'constraint') {
      targetEvents = targetEvents.filter(e => e.realization && e.realization.hasConstraint);
    }
  }

  // Filter by activation type
  if (type && type !== 'all') {
    const t = type.toLowerCase().trim();
    targetEvents = targetEvents.filter(e => (e.type || '').toLowerCase().trim() === t);
  }

  // Filter by month (YYYY-MM or string)
  if (month && month !== 'all') {
    targetEvents = targetEvents.filter(e => {
      if (!e.date) return false;
      if (e.date.startsWith(month)) return true;
      const parts = e.date.split('-');
      if (parts.length >= 2 && parts[1] === month.padStart(2, '0')) return true;
      return false;
    });
  }

  // Filter by search query
  if (search && search.trim()) {
    const q = search.toLowerCase().trim();
    targetEvents = targetEvents.filter(e =>
      (e.id && e.id.toLowerCase().includes(q)) ||
      (e.title && e.title.toLowerCase().includes(q)) ||
      (e.location && e.location.toLowerCase().includes(q)) ||
      (e.outletName && e.outletName.toLowerCase().includes(q)) ||
      (e.sdm && e.sdm.some(s => s.toLowerCase().includes(q)))
    );
  }

  // Sort by date descending
  targetEvents.sort((a, b) => new Date(b.date) - new Date(a.date));

  // 1. Data Sheet
  const rows = targetEvents.map(e => ({
    'ID Aktivasi': e.id,
    'Kode Outlet': e.outletId,
    'Nama Outlet': e.outletName,
    'Jenis Aktivasi': e.type,
    'Nama Kegiatan': e.title,
    'Lokasi Venue': e.location,
    'Tanggal Pelaksanaan': e.date,
    'Jam Kegiatan': e.time,
    'SDM Bertugas': (e.realization ? e.realization.sdm : e.sdm || []).join(', '),
    'Target Qty (Box)': e.targetQty,
    'Target Revenue (Rp)': e.targetRevenue,
    'Realisasi Qty (Box)': e.realization ? e.realization.actualQty : '-',
    'Realisasi Revenue (Rp)': e.realization ? e.realization.actualRevenue : '-',
    'Pencapaian (%)': e.realization && e.targetRevenue > 0 ? Math.round((e.realization.actualRevenue / e.targetRevenue) * 100) + '%' : '-',
    'Status Kegiatan': e.status === 'verified' ? 'Terverifikasi Area' : (e.status === 'completed' ? 'Sudah Realisasi' : 'Menunggu Pelaksanaan'),
    'Ada Kendala Cuaca/Lapangan': e.realization && e.realization.hasConstraint ? 'Ya, Ada Kendala' : 'Tidak',
    'Catatan Evaluasi / Kendala': e.realization ? e.realization.evaluasi : (e.notes || 'Belum dilaksanakan'),
    'Bukti 4 Foto Terlampir': e.realization ? 'Lengkap (4 Foto)' : 'Belum Ada'
  }));

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ 'Keterangan': 'Tidak ada data kegiatan yang cocok dengan kriteria filter' }]);
  XLSX.utils.book_append_sheet(wb, ws1, 'Laporan Aktivasi');

  // 2. Summary Sheet (for Admin if requested)
  if (user.role === 'admin' && includeSummary !== 'false') {
    let summaryUsers = users.filter(u => u.role === 'pic');
    if (outletId && outletId !== 'all') {
      summaryUsers = summaryUsers.filter(u => (u.outletId || '').toUpperCase() === outletId.toUpperCase());
    }
    const summaryRows = summaryUsers.map(u => {
      const oEvents = targetEvents.filter(e => (e.outletId || '').toUpperCase() === (u.outletId || '').toUpperCase());
      const done = oEvents.filter(e => e.realization || e.status === 'completed' || e.status === 'verified');
      const totalRev = done.reduce((sum, e) => sum + (e.realization ? (e.realization.actualRevenue || 0) : 0), 0);
      const totalBox = done.reduce((sum, e) => sum + (e.realization ? (e.realization.actualQty || 0) : 0), 0);
      const targetRev = u.targetMonthlyRevenue || 0;
      return {
        'Kode Cabang': u.outletId,
        'Nama Outlet': u.outletName,
        'Total Event Sesuai Filter': oEvents.length,
        'Event Selesai': done.length,
        'Event Rencana': oEvents.length - done.length,
        'Target Omset Bulanan (Rp)': targetRev,
        'Realisasi Omset Terfilter (Rp)': totalRev,
        'Realisasi Box Terfilter': totalBox,
        'Ketercapaian Omset (%)': targetRev > 0 ? Math.round((totalRev / targetRev) * 100) + '%' : '0%'
      };
    });
    const ws2 = XLSX.utils.json_to_sheet(summaryRows.length > 0 ? summaryRows : [{ 'Keterangan': 'Tidak ada ringkasan' }]);
    XLSX.utils.book_append_sheet(wb, ws2, 'Ringkasan Outlet');
  }

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  const outletLabel = outletId && outletId !== 'all' ? outletId : (user.outletId || 'SemuaCabang');
  const statusLabel = status && status !== 'all' ? `_${status}` : '';
  const filename = `Laporan_Aktivasi_Sales_${outletLabel}${statusLabel}_${Date.now()}.xlsx`;

  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buffer);
});

// Fallback to React app index.html for SPA routing
app.use((req, res) => {
  const indexPath = path.join(CLIENT_DIST, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.setHeader('Content-Type', 'text/html');
    return res.send(fs.readFileSync(indexPath, 'utf8'));
  }
  res.status(404).send('Not Found');
});

const os = require('os');

function getNetworkIps() {
  const interfaces = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push({ name, address: net.address });
      }
    }
  }
  return ips;
}

app.listen(PORT, '0.0.0.0', () => {
  const ips = getNetworkIps();
  console.log(`=======================================================`);
  console.log(`SISTEM AKTIVASI SALES OUTLET AMANDA BROWNIES (V.2)`);
  console.log(`> Local:   http://localhost:${PORT}`);
  ips.forEach(ip => {
    console.log(`> Network (${ip.name}): http://${ip.address}:${PORT}`);
  });
  console.log(`=======================================================`);
});

// Keep process active and log any unexpected terminations
setInterval(() => { }, 1000 * 60 * 60);
process.on('uncaughtException', (err) => console.error('Uncaught exception:', err));
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));
// Global State
let currentUser = {
  username: 'balikpapan',
  name: 'Nabila',
  role: 'pic',
  outletId: 'BPP',
  outletName: 'Amanda Brownies Balikpapan',
  avatar: 'N',
  targetMonthlyRevenue: 12960000,
  targetMonthlyBox: 240,
  sdmList: ['Nabila', 'Fikri', 'Ayu', 'Rudi']
};

let allUsers = [];
let allEvents = [];
let currentStats = null;
let currentDetailEvent = null;
let newRealisasiPhotos = [];
let toastTimeout;

// Formatters
function formatRupiah(num) {
  if (num === undefined || num === null || isNaN(num)) return 'Rp 0';
  return 'Rp ' + Number(num).toLocaleString('id-ID');
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function getDateBoxInfo(dateStr) {
  if (!dateStr) return { day: '01', month: 'NOV' };
  const d = new Date(dateStr);
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: months[d.getMonth()] || 'NOV'
  };
}

// API Fetch Helper
async function apiCall(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-user': currentUser.username,
    ...(options.headers || {})
  };
  try {
    const res = await fetch(endpoint, { ...options, headers });
    return await res.json();
  } catch (err) {
    console.error('API Error:', err);
    return { success: false, message: 'Gagal terhubung ke server backend' };
  }
}

// Toast
function toast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    t.classList.remove('show');
  }, 2300);
}

// Navigation
function go(screenId, eventId = null) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add('active');
    const vp = document.getElementById('viewport');
    if (vp) vp.scrollTop = 0;
  }

  // Update bottom nav highlights
  document.querySelectorAll('.bnav button[data-nav]').forEach(btn => {
    const navScreen = btn.getAttribute('data-nav');
    const isActive = navScreen === screenId ||
      (navScreen === 's-rencana' && screenId === 's-detail-rencana') ||
      (navScreen === 's-realisasi' && (screenId === 's-detail-realisasi' || screenId === 's-buat-realisasi')) ||
      (navScreen === 's-home' && screenId === 's-admin');
    btn.classList.toggle('on', isActive);
  });

  // Handle screen specific initialization
  if (screenId === 's-home') {
    renderHome();
  } else if (screenId === 's-rencana') {
    renderRencanaList();
  } else if (screenId === 's-detail-rencana' && eventId) {
    renderDetailRencana(eventId);
  } else if (screenId === 's-buat') {
    initFormBuatRencana();
  } else if (screenId === 's-realisasi') {
    renderRealisasiList();
  } else if (screenId === 's-detail-realisasi' && eventId) {
    renderDetailRealisasi(eventId);
  } else if (screenId === 's-buat-realisasi') {
    initFormBuatRealisasi(eventId);
  } else if (screenId === 's-admin') {
    renderAdminDashboard();
  } else if (screenId === 's-profil') {
    renderProfil();
  }
}

// Role and User Switcher
async function setRole(role) {
  if (role === 'admin') {
    const adminUser = allUsers.find(u => u.role === 'admin') || {
      username: 'admin',
      role: 'admin',
      name: 'Tim Marketing Pusat',
      avatar: 'M',
      outletName: 'Kantor Pusat / Marketing'
    };
    await switchUser(adminUser.username);
    go('s-admin');
  } else {
    // Pick the current PIC or default to balikpapan
    const picUser = allUsers.find(u => u.role === 'pic' && u.username === currentUser.username) ||
                    allUsers.find(u => u.username === 'balikpapan') ||
                    allUsers[0];
    await switchUser(picUser.username);
    go('s-home');
  }
}

async function switchUser(username) {
  const found = allUsers.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (found) {
    currentUser = found;
  } else {
    currentUser.username = username;
  }

  // Update role buttons
  const isPic = currentUser.role === 'pic';
  const rolePicBtn = document.getElementById('rolePic');
  const roleAdminBtn = document.getElementById('roleAdmin');
  if (rolePicBtn) rolePicBtn.classList.toggle('on', isPic);
  if (roleAdminBtn) roleAdminBtn.classList.toggle('on', !isPic);

  // Update role note
  const roleNote = document.getElementById('roleNote');
  if (roleNote) {
    roleNote.innerHTML = isPic
      ? `<b>Mode PIC Outlet — ${currentUser.outletName.replace('Amanda Brownies ', '')}.</b> Hanya kegiatan outlet sendiri yang tampil. Kegiatan outlet lain terisolasi.`
      : `<b>Mode Admin / Marketing — Pusat.</b> Bisa melihat record kegiatan <b>semua outlet</b>: Balikpapan, Tanjung, Samarinda, dan lainnya.`;
  }

  // Sync outlet dropdown if present
  const outletSelect = document.getElementById('outletSelect');
  if (outletSelect) {
    outletSelect.value = currentUser.username;
  }

  // Reload data
  await loadData();
  toast(`Masuk sebagai: ${currentUser.name} (${currentUser.role === 'admin' ? 'Admin Pusat' : currentUser.outletId})`);
}

// Data Loading
async function loadData() {
  try {
    // 1. Fetch Users
    const usersRes = await apiCall('/api/users');
    if (usersRes.success) {
      allUsers = usersRes.users;
      populateOutletDropdown();
    }

    // 2. Fetch Events for current user
    const eventsRes = await apiCall('/api/events');
    if (eventsRes.success) {
      allEvents = eventsRes.events;
    }

    // 3. Fetch Stats
    const statsRes = await apiCall('/api/stats');
    if (statsRes.success) {
      currentStats = statsRes;
    }

    // Render active screen
    const activeScreen = document.querySelector('.screen.active');
    if (activeScreen) {
      go(activeScreen.id);
    } else {
      go(currentUser.role === 'admin' ? 's-admin' : 's-home');
    }
  } catch (err) {
    console.error('Error in loadData:', err);
  }
}

function populateOutletDropdown() {
  const select = document.getElementById('outletSelect');
  if (!select) return;
  select.innerHTML = '';

  allUsers.forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.username;
    opt.textContent = u.role === 'admin' 
      ? `🛡️ ${u.name} (Semua Outlet)`
      : `📍 ${u.outletName.replace('Amanda Brownies ', '')} (${u.name})`;
    if (u.username === currentUser.username) opt.selected = true;
    select.appendChild(opt);
  });
}

// ======================== RENDER FUNCTIONS ========================

// 1. HOME SCREEN (PIC)
function renderHome() {
  const isPic = currentUser.role === 'pic';
  if (!isPic) {
    go('s-admin');
    return;
  }

  // Header user info
  const userRow = document.querySelector('#s-home .userrow');
  if (userRow) {
    userRow.innerHTML = `
      <div class="avatar">${currentUser.avatar || currentUser.name.charAt(0)}</div>
      <div>
        <small>Selamat datang,</small>
        <b>${currentUser.name} — PIC Outlet</b>
        <small>📍 ${currentUser.outletName}</small>
      </div>
      <button class="iconbtn" onclick="toast('Semua sistem tersinkronisasi')" aria-label="Notifikasi">🔔<em></em></button>
    `;
  }

  // Summary Card
  const targetRev = currentStats ? currentStats.targetRevenue : 12960000;
  const actualRev = currentStats ? currentStats.actualRevenue : 0;
  const percent = currentStats ? currentStats.percentage : 0;
  const totalBox = currentStats ? currentStats.actualBox : 0;
  const targetBox = currentStats ? currentStats.targetBox : 240;
  const totalEvents = currentStats ? currentStats.totalEvents : 0;
  const doneEvents = currentStats ? currentStats.completedEvents : 0;
  const planEvents = currentStats ? currentStats.plannedEvents : 0;

  const summary = document.querySelector('#s-home .summary');
  if (summary) {
    summary.innerHTML = `
      <div class="lbl"><span>Ringkasan Aktivasi • Nov 2026</span><span onclick="go('s-rencana')" style="cursor:pointer">Lihat ›</span></div>
      <div class="big">${formatRupiah(actualRev)} <small>/ target ${formatRupiah(targetRev)}</small></div>
      <div class="bar"><i style="width:${Math.min(percent, 100)}%"></i></div>
      <div style="font-size:12px;color:#5B7186;font-weight:600">Tercapai ${percent}% • ${totalBox} dari ${targetBox} box terjual dari aktivasi</div>
      <div class="minirow">
        <div><b>${totalEvents}</b><span>Aktivasi bulan ini</span></div>
        <div><b>${doneEvents}</b><span>Sudah realisasi</span></div>
        <div><b>${planEvents}</b><span>Menunggu jadwal</span></div>
      </div>
    `;
  }

  // Aktivasi Terdekat (planned events)
  const container = document.getElementById('homeNearestEvent');
  const plannedEvents = allEvents.filter(e => e.status === 'planned');
  if (container) {
    if (plannedEvents.length === 0) {
      container.innerHTML = `
        <div style="padding:14px;background:#fff;border-radius:14px;border:1px solid #EDF2F7;font-size:12.5px;color:#5B7186;text-align:center">
          Belum ada jadwal terdekat. Ketuk <b>＋ Buat Rencana</b> untuk merencanakan aktivasi baru.
        </div>
      `;
    } else {
      const e = plannedEvents[0];
      const db = getDateBoxInfo(e.date);
      container.innerHTML = `
        <button class="card" onclick="go('s-detail-rencana', '${e.id}')">
          <div class="act-top">
            <div class="datebox"><b>${db.day}</b><span>${db.month}</span></div>
            <div>
              <h5>${e.id} — ${e.title}</h5>
              <p>${e.type} • ${e.location}<br>${e.date} • ${e.time}</p>
            </div>
          </div>
          <div class="meta">
            <span>🎯 Target ${e.targetQty} Box</span>
            <span>💰 ${formatRupiah(e.targetRevenue)}</span>
            <span class="badge b-wait">Menunggu Pelaksanaan</span>
          </div>
        </button>
      `;
    }
  }

  // Perlu Dibuat Realisasi Banner/Shortcut
  const needReportContainer = document.getElementById('homeNeedRealization');
  if (needReportContainer) {
    if (plannedEvents.length > 0) {
      const e = plannedEvents[0];
      needReportContainer.innerHTML = `
        <button class="card" onclick="go('s-buat-realisasi', '${e.id}')" style="border:1.5px dashed #FDB022;background:#FFFBEB">
          <div class="act-top">
            <div class="datebox" style="background:#FEF3E2;color:#B54708"><b>!</b><span>SEGERA</span></div>
            <div>
              <h5>Lengkapi Realisasi: ${e.id}</h5>
              <p>${e.title} selesai? Masukkan hasil penjualan, kendala &amp; foto dokumentasi.</p>
            </div>
          </div>
        </button>
      `;
    } else {
      needReportContainer.innerHTML = `
        <div style="font-size:12px;color:#5B7186;padding:4px 6px">Semua kegiatan yang terlaksana telah dilaporkan.</div>
      `;
    }
  }
}

// 2. RENCANA LIST
function renderRencanaList(filter = 'all') {
  const container = document.getElementById('rencanaListContainer');
  if (!container) return;

  let filtered = [...allEvents];
  if (filter === 'upcoming') {
    filtered = filtered.filter(e => e.status === 'planned');
  } else if (filter === 'completed') {
    filtered = filtered.filter(e => e.status === 'completed' || e.status === 'verified');
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:36px 16px;color:#5B7186;font-size:13px">
        Tidak ada rencana aktivasi dengan filter ini.<br>
        <button class="cta outline" style="margin-top:12px" onclick="go('s-buat')">＋ Buat Rencana Baru</button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(e => {
    const db = getDateBoxInfo(e.date);
    const isDone = e.status === 'completed' || e.status === 'verified';
    const badgeHtml = isDone
      ? `<span class="badge b-done">Selesai ✓</span>`
      : `<span class="badge b-wait">Menunggu Pelaksanaan</span>`;
    const targetInfo = isDone && e.realization
      ? `Terjual ${e.realization.actualQty} Box • ${formatRupiah(e.realization.actualRevenue)}`
      : `Target ${e.targetQty} Box • ${formatRupiah(e.targetRevenue)}`;

    const dateBoxStyle = isDone ? `style="background:#E6F8EF;color:#027A48"` : '';

    return `
      <button class="card" onclick="go('${isDone ? 's-detail-realisasi' : 's-detail-rencana'}', '${e.id}')">
        <div class="act-top">
          <div class="datebox" ${dateBoxStyle}><b>${db.day}</b><span>${db.month}</span></div>
          <div>
            <h5>${e.id} — ${e.title}</h5>
            <p>${e.type} • ${e.location} • ${e.time}</p>
          </div>
        </div>
        <div class="meta">
          <span>${targetInfo}</span>
          ${badgeHtml}
        </div>
      </button>
    `;
  }).join('');
}

// 3. DETAIL RENCANA
function renderDetailRencana(id) {
  const event = allEvents.find(e => e.id.toUpperCase() === id.toUpperCase());
  if (!event) {
    toast('Rencana kegiatan tidak ditemukan');
    go('s-rencana');
    return;
  }
  currentDetailEvent = event;

  const container = document.getElementById('detailRencanaContainer');
  if (!container) return;

  const sdmString = (event.sdm || []).join(', ') || 'PIC Outlet';

  container.innerHTML = `
    <div class="hero">
      <span class="badge" style="background:rgba(255,255,255,.22);color:#fff">ID AKTIVASI • ${event.id}</span>
      <h4>${event.title}</h4>
      <p>${event.type} • ${event.outletName}</p>
    </div>

    <div class="kv">
      <h5>Detail Aktivasi</h5>
      <div class="row"><span>Jenis</span><b>${event.type}</b></div>
      <div class="row"><span>Nama Kegiatan</span><b>${event.title}</b></div>
      <div class="row"><span>Lokasi</span><b>${event.location}</b></div>
    </div>

    <div class="kv">
      <h5>Waktu Pelaksanaan</h5>
      <div class="row"><span>Hari / Tanggal</span><b>${formatDate(event.date)}</b></div>
      <div class="row"><span>Jam</span><b>${event.time}</b></div>
    </div>

    <div class="kv">
      <h5>SDM Bertugas &amp; Target</h5>
      <div class="row"><span>SDM Bertugas</span><b>${sdmString}</b></div>
      <div class="row"><span>Target Qty</span><b>${event.targetQty} Box</b></div>
      <div class="row"><span>Target Revenue</span><b style="color:#027A48">${formatRupiah(event.targetRevenue)}</b></div>
      <div class="row"><span>Keterangan</span><b>${event.notes || '—'}</b></div>
    </div>

    <div class="timeline">
      <h5 style="margin:0 0 8px;font-size:11.5px;letter-spacing:.06em;color:#7A90A6">STATUS KEGIATAN</h5>
      <div class="tl"><i>✓</i><div><b>Rencana dibuat PIC Outlet</b><small>Format baku sesuai format chat aktivasi</small></div></div>
      <div class="tl"><i>✓</i><div><b>Terkirim ke Admin / Marketing</b><small>Tercatat di sistem pusat, outlet lain tidak melihat</small></div></div>
      <div class="tl ${event.status === 'completed' ? '' : 'off'}">
        <i>${event.status === 'completed' ? '✓' : '3'}</i>
        <div><b>Pelaksanaan di Lokasi</b><small>${event.location} • ${event.date}</small></div>
      </div>
      <div class="tl ${event.status === 'completed' ? '' : 'off'}">
        <i>${event.status === 'completed' ? '✓' : '4'}</i>
        <div><b>Buat report realisasi + dokumentasi</b><small>Isi omset aktual, nota kasir &amp; foto booth</small></div>
      </div>
    </div>

    ${event.status === 'planned' 
      ? `<button class="cta" onclick="go('s-buat-realisasi', '${event.id}')">✓ Buat Realisasi dari Rencana Ini</button>`
      : `<button class="cta green" onclick="go('s-detail-realisasi', '${event.id}')">Lihat Report Realisasi Selesai ›</button>`
    }
  `;
}

// 4. FORM BUAT RENCANA
function initFormBuatRencana() {
  const outletId = currentUser.outletId || 'BPP';
  const prefix = outletId;
  const countSame = allEvents.filter(e => e.outletId === outletId).length;
  const autoId = `${prefix}${String(countSame + 1).padStart(2, '0')}`;

  const idInput = document.getElementById('buatId');
  const outletInput = document.getElementById('buatOutlet');
  const sdmInput = document.getElementById('buatSdm');
  const dateInput = document.getElementById('buatTanggal');

  if (idInput) idInput.value = autoId;
  if (outletInput) outletInput.value = currentUser.outletName;
  if (sdmInput) sdmInput.value = currentUser.name;
  if (dateInput && !dateInput.value) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
  }
}

async function handleBuatRencanaSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  const payload = {
    id: document.getElementById('buatId').value,
    outletId: currentUser.outletId,
    type: document.getElementById('buatJenis').value,
    title: document.getElementById('buatNama').value,
    location: document.getElementById('buatLokasi').value,
    date: document.getElementById('buatTanggal').value,
    time: document.getElementById('buatJam').value,
    sdm: document.getElementById('buatSdm').value,
    targetQty: parseInt(document.getElementById('buatTargetQty').value, 10) || 30,
    targetRevenue: parseInt(document.getElementById('buatTargetRevenue').value.replace(/[^0-9]/g, ''), 10) || 1620000,
    notes: document.getElementById('buatCatatan').value || '—'
  };

  const res = await apiCall('/api/events', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (submitBtn) submitBtn.disabled = false;

  if (res.success) {
    toast(`✓ Rencana ${res.event.id} berhasil disimpan!`);
    await loadData();
    go('s-rencana');
  } else {
    toast(res.message || 'Gagal menyimpan rencana');
  }
}

// 5. REALISASI LIST
function renderRealisasiList(filter = 'all') {
  const container = document.getElementById('realisasiListContainer');
  if (!container) return;

  let list = allEvents.filter(e => e.status === 'completed' || e.status === 'verified');
  if (filter === 'pending') {
    list = allEvents.filter(e => e.status === 'planned');
  }

  if (list.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:36px 16px;color:#5B7186;font-size:13px">
        Belum ada laporan realisasi dengan filter ini.
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(e => {
    const db = getDateBoxInfo(e.date);
    const hasReport = e.realization != null;
    const isDone = e.status === 'completed' || e.status === 'verified';

    if (hasReport) {
      const real = e.realization;
      const targetPercent = e.targetRevenue > 0 ? Math.round((real.actualRevenue / e.targetRevenue) * 100) : 100;
      return `
        <button class="card" onclick="go('s-detail-realisasi', '${e.id}')">
          <div class="act-top">
            <div class="datebox" style="background:#E6F8EF;color:#027A48"><b>${db.day}</b><span>${db.month}</span></div>
            <div>
              <h5>${e.id} — ${e.title}</h5>
              <p>${e.type} • ${e.location}</p>
            </div>
          </div>
          <div class="meta">
            <span>Terjual ${real.actualQty} Box</span>
            <span style="color:#027A48">${formatRupiah(real.actualRevenue)}</span>
            <span class="badge b-done">Target ${targetPercent}% ✓</span>
            ${real.hasConstraint ? '<span class="badge b-late">Ada Kendala</span>' : ''}
          </div>
        </button>
      `;
    } else {
      return `
        <button class="card" onclick="go('s-buat-realisasi', '${e.id}')" style="border:1.5px dashed #FDB022;background:#FFFBEB">
          <div class="act-top">
            <div class="datebox" style="background:#FEF3E2;color:#B54708"><b>!</b><span>SEGERA</span></div>
            <div>
              <h5>${e.id} — ${e.title}</h5>
              <p>Kegiatan belum dibuatkan laporan realisasi</p>
            </div>
          </div>
          <div class="meta">
            <span class="badge b-wait">Menunggu Pelaporan Realisasi</span>
          </div>
        </button>
      `;
    }
  }).join('');
}

// 6. DETAIL REALISASI
function renderDetailRealisasi(id) {
  const event = allEvents.find(e => e.id.toUpperCase() === id.toUpperCase());
  if (!event) {
    toast('Data realisasi tidak ditemukan');
    go('s-realisasi');
    return;
  }
  currentDetailEvent = event;
  const real = event.realization || {
    actualQty: event.targetQty,
    actualRevenue: event.targetRevenue,
    sdm: event.sdm,
    evaluasi: 'Belum diisi',
    photos: []
  };

  const container = document.getElementById('detailRealisasiContainer');
  if (!container) return;

  const photos = real.photos && real.photos.length > 0 ? real.photos : [
    { caption: 'Foto Booth & Display', url: '/uploads/sample-booth.svg' },
    { caption: 'Foto Kegiatan / Lomba', url: '/uploads/sample-event.svg' },
    { caption: 'Foto Pengunjung', url: '/uploads/sample-crowd.svg' },
    { caption: 'Foto Nota Penjualan Kasir', url: '/uploads/sample-receipt.svg' }
  ];

  const photosHtml = photos.map((p, idx) => `
    <div class="photo-card" onclick="openLightbox('${p.url}', '${p.caption}')">
      <img src="${p.url}" alt="${p.caption}" onerror="this.src='/uploads/sample-booth.svg'">
      <div class="photo-lbl">${p.caption || 'Foto Dokumentasi'}</div>
    </div>
  `).join('');

  const sdmString = (real.sdm || event.sdm || []).join(', ');
  const targetPercent = event.targetRevenue > 0 ? Math.round((real.actualRevenue / event.targetRevenue) * 100) : 100;

  container.innerHTML = `
    <div class="hero" style="background:linear-gradient(125deg,#027A48,#12B76A)">
      <span class="badge" style="background:rgba(255,255,255,.22);color:#fff">ID AKTIVASI • ${event.id} • ${event.outletName}</span>
      <h4>${event.title}</h4>
      <p>${event.type} • ${event.location} • ${formatDate(event.date)}</p>
    </div>

    <div class="kv">
      <h5>Hasil Penjualan &amp; Rekonsiliasi</h5>
      <div class="row"><span>Target Awal</span><b>${event.targetQty} Box (${formatRupiah(event.targetRevenue)})</b></div>
      <div class="row"><span>Qty Terjual</span><b>${real.actualQty} Box</b></div>
      <div class="row"><span>Revenue Aktual</span><b style="color:#027A48">${formatRupiah(real.actualRevenue)}</b></div>
      <div class="row"><span>Ketercapaian Target</span><b style="color:#027A48">${targetPercent}% (Sesuai Target)</b></div>
      <div class="row"><span>SDM Bertugas</span><b>${sdmString}</b></div>
    </div>

    <div class="kv">
      <h5>Evaluasi / Kendala di Lapangan</h5>
      <div style="padding:10px 14px 14px;font-size:13px;line-height:1.5;color:var(--ink)">
        ${real.hasConstraint ? '<span class="badge b-late" style="margin-bottom:6px">Ada Kendala</span><br>' : ''}
        ${real.evaluasi || 'Kegiatan berjalan lancar tanpa kendala berarti.'}
      </div>
    </div>

    <div class="sec" style="padding-top:10px">
      <div class="sec-head">
        <h4>📸 Dokumentasi &amp; Bukti Nota (${photos.length} Foto)</h4>
      </div>
    </div>

    <div class="photos" style="margin-top:0">
      ${photosHtml}
    </div>

    <p style="font-size:11px;color:#5B7186;padding:10px 18px 0;text-align:center">
      Ketuk salah satu foto untuk memperbesar pratinjau bukti dokumentasi &amp; struk kasir.
    </p>

    ${currentUser.role === 'admin'
      ? `<button class="cta green" onclick="handleVerifyEvent('${event.id}')">✓ ${real.isVerified ? 'Laporan Terverifikasi Pusat' : 'Verifikasi & Sahkan Laporan Ini'}</button>`
      : `<button class="cta green" onclick="toast('Laporan sudah tersimpan di sistem pusat')">✓ Realisasi Tersimpan di Pusat</button>`
    }
  `;
}

async function handleVerifyEvent(eventId) {
  const res = await apiCall(`/api/events/${eventId}/verify`, { method: 'POST' });
  if (res.success) {
    toast('✓ Laporan berhasil diverifikasi oleh Admin!');
    await loadData();
    renderDetailRealisasi(eventId);
  } else {
    toast(res.message || 'Gagal memverifikasi');
  }
}

// 7. FORM BUAT REALISASI
function initFormBuatRealisasi(preselectedEventId = null) {
  newRealisasiPhotos = [];
  renderNewPhotosThumbnails();

  const eventSelect = document.getElementById('realisasiEventSelect');
  if (!eventSelect) return;

  eventSelect.innerHTML = '';
  const plannedEvents = allEvents.filter(e => e.status === 'planned');

  if (plannedEvents.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Tidak ada rencana pending --';
    eventSelect.appendChild(opt);
  } else {
    plannedEvents.forEach(e => {
      const opt = document.createElement('option');
      opt.value = e.id;
      opt.textContent = `${e.id} — ${e.title} (${e.date})`;
      if (preselectedEventId && e.id.toUpperCase() === preselectedEventId.toUpperCase()) {
        opt.selected = true;
      }
      eventSelect.appendChild(opt);
    });
  }

  // Pre-fill fields based on selected
  handleRealisasiEventChange();
}

function handleRealisasiEventChange() {
  const eventSelect = document.getElementById('realisasiEventSelect');
  if (!eventSelect || !eventSelect.value) return;

  const event = allEvents.find(e => e.id === eventSelect.value);
  if (event) {
    const qtyInput = document.getElementById('realisasiQty');
    const revInput = document.getElementById('realisasiRevenue');
    const sdmInput = document.getElementById('realisasiSdm');

    if (qtyInput) qtyInput.value = event.targetQty;
    if (revInput) revInput.value = Number(event.targetRevenue).toLocaleString('id-ID');
    if (sdmInput) sdmInput.value = (event.sdm || []).join(', ');
  }
}

function handlePhotoUpload(input) {
  if (!input.files || input.files.length === 0) return;

  Array.from(input.files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      newRealisasiPhotos.push({
        url: e.target.result,
        caption: file.name.includes('nota') || file.name.includes('struk') ? 'Foto Nota Penjualan' : 'Foto Dokumentasi Kegiatan'
      });
      renderNewPhotosThumbnails();
    };
    reader.readAsDataURL(file);
  });
}

function addSamplePhoto(type) {
  const samples = {
    booth: { url: '/uploads/sample-booth.svg', caption: 'Foto Booth Pop Up Store' },
    event: { url: '/uploads/sample-event.svg', caption: 'Foto Pelaksanaan Acara' },
    crowd: { url: '/uploads/sample-crowd.svg', caption: 'Foto Pengunjung & Pelanggan' },
    receipt: { url: '/uploads/sample-receipt.svg', caption: 'Foto Nota Penjualan Kasir' }
  };
  if (samples[type]) {
    newRealisasiPhotos.push(samples[type]);
    renderNewPhotosThumbnails();
    toast(`Ditambahkan: ${samples[type].caption}`);
  }
}

function renderNewPhotosThumbnails() {
  const container = document.getElementById('realisasiPhotoThumbs');
  if (!container) return;

  if (newRealisasiPhotos.length === 0) {
    container.innerHTML = `<div style="grid-column: span 3; font-size:11.5px; color:#5B7186; text-align:center; padding: 6px;">Belum ada foto dokumentasi. Unggah foto atau gunakan contoh di bawah.</div>`;
    return;
  }

  container.innerHTML = newRealisasiPhotos.map((p, idx) => `
    <div class="upload-thumb">
      <img src="${p.url}" alt="${p.caption}">
      <button type="button" class="remove-btn" onclick="removePhoto(${idx})">×</button>
    </div>
  `).join('');
}

function removePhoto(idx) {
  newRealisasiPhotos.splice(idx, 1);
  renderNewPhotosThumbnails();
}

async function handleBuatRealisasiSubmit(e) {
  e.preventDefault();
  const eventId = document.getElementById('realisasiEventSelect').value;
  if (!eventId) {
    toast('Pilih rencana kegiatan yang direalisasikan!');
    return;
  }

  const submitBtn = e.target.querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.disabled = true;

  const payload = {
    actualQty: parseInt(document.getElementById('realisasiQty').value, 10) || 30,
    actualRevenue: parseInt(document.getElementById('realisasiRevenue').value.replace(/[^0-9]/g, ''), 10) || 1620000,
    sdm: document.getElementById('realisasiSdm').value,
    evaluasi: document.getElementById('realisasiEvaluasi').value,
    hasConstraint: document.getElementById('realisasiKendalaCheck').checked,
    photos: newRealisasiPhotos.length > 0 ? newRealisasiPhotos : [
      { caption: 'Foto Booth Pop Up Store', url: '/uploads/sample-booth.svg' },
      { caption: 'Foto Nota Penjualan Kasir', url: '/uploads/sample-receipt.svg' }
    ]
  };

  const res = await apiCall(`/api/events/${eventId}/realization`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (submitBtn) submitBtn.disabled = false;

  if (res.success) {
    toast(`✓ Realisasi ${eventId} berhasil disimpan!`);
    await loadData();
    go('s-detail-realisasi', eventId);
  } else {
    toast(res.message || 'Gagal menyimpan realisasi');
  }
}

// 8. ADMIN DASHBOARD
function renderAdminDashboard(selectedOutlet = 'all') {
  if (!currentStats || currentStats.role !== 'admin') {
    // If PIC, fetch admin stats if allowed or show notification
  }

  const container = document.getElementById('adminDashboardContainer');
  if (!container) return;

  const stats = currentStats || {
    totalRevenue: 68400000,
    totalEvents: 42,
    completedEvents: 31,
    plannedEvents: 7,
    rankings: []
  };

  // Filter events
  let feedEvents = [...allEvents];
  if (selectedOutlet !== 'all') {
    feedEvents = feedEvents.filter(e => e.outletId === selectedOutlet);
  }

  const feedHtml = feedEvents.slice(0, 10).map(e => {
    const db = getDateBoxInfo(e.date);
    const isDone = e.status === 'completed' || e.status === 'verified';
    const dateBoxStyle = isDone ? `style="background:#E6F8EF;color:#027A48"` : '';
    const badge = isDone 
      ? `<span class="badge b-done">Selesai ✓</span>`
      : `<span class="badge b-wait">Menunggu Pelaksanaan</span>`;
    const targetInfo = isDone && e.realization
      ? `Realisasi: ${e.realization.actualQty} Box • ${formatRupiah(e.realization.actualRevenue)}`
      : `Target: ${e.targetQty} Box • ${formatRupiah(e.targetRevenue)}`;

    const constraintBadge = e.realization && e.realization.hasConstraint
      ? `<span class="badge b-late">Ada Kendala</span>`
      : '';

    return `
      <button class="card" onclick="go('${isDone ? 's-detail-realisasi' : 's-detail-rencana'}', '${e.id}')">
        <div class="act-top">
          <div class="datebox" ${dateBoxStyle}><b>${db.day}</b><span>${db.month}</span></div>
          <div>
            <h5>${e.id} • ${e.outletId} — ${e.title}</h5>
            <p>${e.type} • ${e.location} • ${e.date}</p>
          </div>
        </div>
        <div class="meta">
          <span>${targetInfo}</span>
          ${badge}
          ${constraintBadge}
        </div>
      </button>
    `;
  }).join('');

  // Rankings HTML
  const maxRev = stats.rankings && stats.rankings.length > 0 ? stats.rankings[0].actualRevenue || 1 : 1;
  const rankingsHtml = (stats.rankings || []).map(r => {
    const barWidth = Math.max(Math.round((r.actualRevenue / maxRev) * 100), 5);
    return `
      <div class="rank">
        <b>${r.name}</b>
        <div class="bar"><i style="width:${barWidth}%"></i></div>
        <span>${formatRupiah(r.actualRevenue)}</span>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="p-head" style="background:linear-gradient(180deg,#084E96,#0B63B8)">
      <div class="userrow">
        <div class="avatar" style="color:#084E96">M</div>
        <div>
          <small>Panel Admin / Marketing Pusat</small>
          <b>Tim Marketing Pusat</b>
          <small>🌐 Monitoring seluruh outlet di Indonesia</small>
        </div>
        <a class="iconbtn" href="/api/export/excel" target="_blank" download aria-label="Export Excel" title="Download Excel" style="display:grid;place-items:center">⬇️</a>
      </div>
    </div>

    <div class="summary">
      <div class="lbl"><span>Semua Outlet • Nov 2026</span><span>${stats.totalOutlets || 7} Outlet Terdaftar</span></div>
      <div class="big">${formatRupiah(stats.totalRevenue)} <small>• Total Omset Aktivasi</small></div>
      <div class="minrow minirow">
        <div><b>${stats.completedEvents || 0}</b><span>Sudah realisasi</span></div>
        <div><b>${stats.plannedEvents || 0}</b><span>Akan datang</span></div>
        <div><b>${stats.totalEvents || 0}</b><span>Total aktivasi</span></div>
      </div>
    </div>

    <div class="filterrow" id="adminFilterRow">
      <button class="${selectedOutlet === 'all' ? 'on' : ''}" onclick="filterAdminOutlet('all')">Semua Outlet</button>
      <button class="${selectedOutlet === 'BPP' ? 'on' : ''}" onclick="filterAdminOutlet('BPP')">Balikpapan</button>
      <button class="${selectedOutlet === 'TJG' ? 'on' : ''}" onclick="filterAdminOutlet('TJG')">Tanjung</button>
      <button class="${selectedOutlet === 'SMR' ? 'on' : ''}" onclick="filterAdminOutlet('SMR')">Samarinda</button>
      <button class="${selectedOutlet === 'BJB' ? 'on' : ''}" onclick="filterAdminOutlet('BJB')">Banjarbaru</button>
    </div>

    <div class="sec">
      <div class="sec-head">
        <h4>Performa Sales Aktivasi per Cabang</h4>
      </div>
      <div class="card">
        ${rankingsHtml || '<div style="font-size:12px;color:#5B7186">Belum ada data ranking</div>'}
      </div>
    </div>

    <div class="sec">
      <div class="sec-head">
        <h4>Record Kegiatan Terbaru</h4>
        <a href="/api/export/excel" target="_blank" style="font-size:12px;font-weight:800;color:var(--blue)">📥 Unduh Excel</a>
      </div>
      ${feedHtml || '<div style="font-size:12px;color:#5B7186">Tidak ada kegiatan di cabang ini.</div>'}
    </div>
  `;
}

function filterAdminOutlet(outletId) {
  renderAdminDashboard(outletId);
}

// 9. PROFIL & ISOLASI DATA
function renderProfil() {
  const container = document.getElementById('profilContainer');
  if (!container) return;

  const isPic = currentUser.role === 'pic';

  container.innerHTML = `
    <div class="p-head">
      <div class="userrow">
        <div class="avatar">${currentUser.avatar || 'U'}</div>
        <div>
          <b style="font-size:16px">${currentUser.name}</b>
          <small style="display:block">${isPic ? 'PIC Outlet • ' + currentUser.outletId : 'Admin / Marketing Pusat'}</small>
        </div>
      </div>
    </div>

    <div class="summary" style="text-align:center">
      <div class="big" style="font-size:16px;margin:0">${currentUser.outletName}</div>
      <p style="font-size:12.5px;color:#5B7186;margin:6px 0 0;line-height:1.4">
        ${isPic 
          ? `Akun ini memiliki hak akses <b>terisolasi</b> khusus <b>${currentUser.outletName}</b>. Kegiatan outlet lain tidak dapat dilihat demi menjaga privasi dan fokus operasional masing-masing cabang.`
          : `Akun ini adalah <b>Admin Marketing Pusat</b> dengan akses pengawasan ke seluruh cabang Amanda Brownies di Indonesia.`
        }
      </p>
    </div>

    <div style="height:14px"></div>

    <button class="listitem" onclick="toast('Target bulanan: ${currentUser.targetMonthlyBox || 240} Box / ${formatRupiah(currentUser.targetMonthlyRevenue || 12960000)}')">
      <span class="gic">🎯</span>
      <span>
        <b>Target Aktivasi Outlet</b>
        <span>${currentUser.targetMonthlyBox || 240} Box • ${formatRupiah(currentUser.targetMonthlyRevenue || 12960000)}</span>
      </span>
      <i>›</i>
    </button>

    <button class="listitem" onclick="toast('Tim bertugas: ${(currentUser.sdmList || []).join(', ')}')">
      <span class="gic">👥</span>
      <span>
        <b>Tim &amp; SDM Terdaftar</b>
        <span>${(currentUser.sdmList || []).join(', ')}</span>
      </span>
      <i>›</i>
    </button>

    <button class="listitem" onclick="setRole(currentUser.role === 'pic' ? 'admin' : 'pic')">
      <span class="gic">🛡️</span>
      <span>
        <b>Ganti Mode (${currentUser.role === 'pic' ? 'Masuk ke Admin' : 'Masuk ke PIC Outlet'})</b>
        <span>Beralih tampilan antara PIC Outlet dan Admin Pusat</span>
      </span>
      <i>›</i>
    </button>

    <a class="listitem" href="/api/export/excel" target="_blank">
      <span class="gic">📊</span>
      <span>
        <b>Ekspor Data Excel (.xlsx)</b>
        <span>Unduh seluruh rekap aktivasi dan realisasi</span>
      </span>
      <i>›</i>
    </a>

    <button class="listitem" onclick="toast('Sistem Aktivasi Sales Marketing V.2 — Amanda Brownies Group')">
      <span class="gic">ℹ️</span>
      <span>
        <b>Versi Aplikasi</b>
        <span>Marketing Aktivasi V.2.0 • Build Nov 2026</span>
      </span>
      <i>›</i>
    </button>
  `;
}

// Lightbox
function openLightbox(url, caption) {
  const overlay = document.getElementById('lightboxModal');
  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCaption');
  if (overlay && img) {
    img.src = url;
    if (cap) cap.textContent = caption || 'Foto Dokumentasi';
    overlay.classList.add('active');
  }
}

function closeLightbox() {
  const overlay = document.getElementById('lightboxModal');
  if (overlay) overlay.classList.remove('active');
}

// Layout Mode Toggle (Mobile Frame vs Wide Screen)
function toggleViewMode(mode) {
  const layout = document.getElementById('mainLayout');
  const btnPhone = document.getElementById('btnViewPhone');
  const btnWide = document.getElementById('btnViewWide');

  if (mode === 'wide') {
    layout.classList.add('wide-mode');
    btnWide.classList.add('active');
    btnPhone.classList.remove('active');
  } else {
    layout.classList.remove('wide-mode');
    btnPhone.classList.add('active');
    btnWide.classList.remove('active');
  }
}

// Initialize on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  loadData();
});

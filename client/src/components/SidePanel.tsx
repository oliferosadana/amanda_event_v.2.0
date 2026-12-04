import React from 'react';
import { ScreenType, UserRole } from '../types';

interface SidePanelProps {
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onSetRole: (role: UserRole) => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({ onNavigate, onSetRole }) => {
  return (
    <div>
      {/* PANEL 1: WORKFLOW */}
      <div className="panel">
        <h2>Alur kerja sistemnya</h2>
        <p>Menggantikan kirim rencana &amp; report lewat chat grup — semua tercatat per outlet, per ID Aktivasi, dan bisa dilacak statusnya.</p>
        <ol className="flow">
          <li>
            <span className="num">1</span>
            <div>
              <b>PIC Outlet buat Rencana Aktivasi</b>
              <span>Contoh BPP11: Pop Up Store YOSDA CUP Day-2 di Plaza Balikpapan, Minggu 15 Nov 2026 jam 14.00, SDM Nabila, target 30 box / Rp 1.620.000.</span>
            </div>
          </li>
          <li>
            <span className="num">2</span>
            <div>
              <b>Admin / Marketing menerima &amp; memantau rencana</b>
              <span>Semua rencana lintas outlet masuk ke satu dashboard pusat.</span>
            </div>
          </li>
          <li>
            <span className="num">3</span>
            <div>
              <b>Kegiatan dilaksanakan di lokasi</b>
              <span>Status berubah jadi “Menunggu Pelaksanaan” sampai hari-H selesai.</span>
            </div>
          </li>
          <li>
            <span className="num">4</span>
            <div>
              <b>PIC buat Report Realisasi</b>
              <span>Contoh TJG01: terjual 30 box / Rp 1.703.000, evaluasi hujan di lokasi, plus foto dokumentasi &amp; nota penjualan.</span>
            </div>
          </li>
          <li>
            <span className="num">5</span>
            <div>
              <b>Admin mengevaluasi hasil per outlet</b>
              <span>Bandingkan target vs realisasi, lihat kendala, dan nilai performa tiap outlet.</span>
            </div>
          </li>
        </ol>
      </div>

      {/* PANEL 2: SCREEN BUTTONS */}
      <div className="panel">
        <h2>Jelajahi layar mockup</h2>
        <p>Semua tombol di bawah menggerakkan HP di samping — sama seperti mengetuk langsung di dalam HP.</p>
        <div className="screen-btns">
          <button onClick={() => { onSetRole('pic'); onNavigate('s-home'); }}>
            🏠 Beranda PIC Outlet<small>Ringkasan target, revenue &amp; aktivasi terdekat</small>
          </button>
          <button onClick={() => { onSetRole('pic'); onNavigate('s-rencana'); }}>
            📋 Daftar Rencana Aktivasi<small>Semua rencana milik outlet sendiri</small>
          </button>
          <button onClick={() => { onSetRole('pic'); onNavigate('s-detail-rencana', 'BPP11'); }}>
            📌 Detail Rencana — BPP11<small>Isi persis format rencana aktivasi dari chat</small>
          </button>
          <button onClick={() => { onSetRole('pic'); onNavigate('s-buat'); }}>
            ＋ Form Buat Rencana<small>ID otomatis, jenis, lokasi, SDM, target</small>
          </button>
          <button onClick={() => { onSetRole('pic'); onNavigate('s-realisasi'); }}>
            ✅ Daftar Realisasi<small>Report yang sudah &amp; belum dibuat</small>
          </button>
          <button onClick={() => { onSetRole('pic'); onNavigate('s-detail-realisasi', 'TJG01'); }}>
            📸 Detail Realisasi — TJG01<small>Hasil penjualan, evaluasi, dokumentasi</small>
          </button>
          <button onClick={() => { onSetRole('admin'); onNavigate('s-admin'); }}>
            🛡️ Dashboard Admin / Marketing<small>Semua outlet, ranking &amp; record terbaru</small>
          </button>
          <button onClick={() => { onSetRole('pic'); onNavigate('s-profil'); }}>
            👤 Profil &amp; Hak Akses<small>Penjelasan batas akses per outlet</small>
          </button>
        </div>
      </div>

      {/* PANEL 3: ACCESS RULES */}
      <div className="panel">
        <h2>Aturan akses — siapa bisa melihat apa</h2>
        <p>Ini inti sistemnya: data antar-outlet terpisah, pusat melihat semuanya.</p>
        <table>
          <thead>
            <tr>
              <th>Kemampuan</th>
              <th>PIC Outlet</th>
              <th>Admin / Marketing</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Buat rencana aktivasi outlet sendiri</td>
              <td className="yes">✓ Bisa</td>
              <td className="yes">✓ Bisa lihat</td>
            </tr>
            <tr>
              <td>Buat report realisasi + dokumentasi</td>
              <td className="yes">✓ Bisa</td>
              <td className="yes">✓ Bisa lihat</td>
            </tr>
            <tr>
              <td>Lihat kegiatan outlet sendiri</td>
              <td className="yes">✓ Bisa</td>
              <td className="yes">✓ Bisa</td>
            </tr>
            <tr>
              <td>Lihat kegiatan outlet lain</td>
              <td className="no">✕ Tidak bisa</td>
              <td className="yes">✓ Bisa — semua outlet</td>
            </tr>
            <tr>
              <td>Bandingkan performa antar-outlet</td>
              <td className="no">✕ Tidak bisa</td>
              <td className="yes">✓ Bisa</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* PANEL 4: DESIGN SPECS */}
      <div className="panel">
        <h2>Gaya desain — ciri khas ala DANA, identitas sendiri</h2>
        <p>Struktur dan rasa tampilannya mengikuti pola yang kamu minta, tapi nama, merek, dan detailnya milik sistem ini sendiri — bukan DANA.</p>
        <div className="spec">
          <div>
            <div className="swatch"></div>
            <b>Biru Utama #0E7FE8</b>
            <span>Header, tombol utama &amp; navigasi aktif. Digeser sedikit dari biru DANA.</span>
          </div>
          <div>
            <div className="swatch swatch2"></div>
            <b>Hijau Realisasi #12B76A</b>
            <span>Status selesai, target tercapai &amp; revenue realisasi.</span>
          </div>
          <div>
            <div className="swatch swatch3"></div>
            <b>Struktur Layar</b>
            <span>Kartu ringkasan melayang di atas header, 4 aksi cepat, tombol ＋ di tengah navigasi bawah.</span>
          </div>
        </div>

        <h3>Contoh report naratif yang ikut dicatat</h3>
        <p>
          <b>Gowes Ceria Amanda Brownies — Samarinda:</b> Minggu, 15 November 2026, gowes dimulai dari Taman Samarendah, mengelilingi Kota Samarinda, dan berakhir di Amanda Brownies Jl. Jend. Ahmad Yani bersama Gowes Sehat Community. Di sistem ini, cerita seperti itu jadi isi report resmi — lengkap dengan foto-fotonya, bukan hanya pesan yang tenggelam di chat.
        </p>

        <p className="foot">
          Sistem React ini terhubung penuh ke API Express backend — rencana tersimpan ke database &amp; file spreadsheet dapat diunduh.
        </p>
      </div>

      {/* PANEL 5: EXCEL EXPORT */}
      <div className="panel">
        <h2>Ekspor Laporan Spreadsheet</h2>
        <p>Unduh rekapitulasi data rencana dan realisasi dalam file Microsoft Excel (.xlsx) resmi:</p>
        <a 
          className="cta green" 
          href="/api/export/excel" 
          target="_blank" 
          download 
          style={{ margin: '10px 0', width: '100%', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
        >
          📊 Unduh Rekap Excel (.xlsx)
        </a>
      </div>
    </div>
  );
};

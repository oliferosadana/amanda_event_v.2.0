import React, { useState } from 'react';
import { ScreenType, User, EventItem } from '../types';
import { ExportFilterModal } from './ExportFilterModal';
import { RefreshCw, Download, Globe, CheckCircle2, Clock, AlertTriangle, ChevronRight, FileSpreadsheet, Monitor } from 'lucide-react';

interface AdminDashboardProps {
  currentUser?: User;
  events?: EventItem[];
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onToast: (msg: string) => void;
  onSwitchToDesktop?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  currentUser,
  events = [],
  onNavigate, 
  onToast,
  onSwitchToDesktop 
}) => {
  const [filter, setFilter] = useState<'all' | 'Balikpapan' | 'Tanjung' | 'Samarinda'>('all');
  const [exportOpen, setExportOpen] = useState<boolean>(false);

  const records = events.map(e => {
    const isCompleted = e.status === 'completed' || e.status === 'verified';
    const parts = (e.date || '').split('T')[0].split('-');
    const day = parts.length === 3 ? parts[2] : '01';
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
    const month = parts.length === 3 ? (months[parseInt(parts[1], 10) - 1] || 'AKT') : 'AKT';

    return {
      id: e.id,
      outlet: e.outletName.replace('Amanda Brownies ', ''),
      title: `${e.id} • ${e.outletName.replace('Amanda Brownies ', '').toUpperCase()} — ${e.title}`,
      desc: isCompleted
        ? `Realisasi • Terjual ${e.realization?.actualQty ?? e.targetQty} Box • Rp ${Number(e.realization?.actualRevenue ?? e.targetRevenue).toLocaleString('id-ID')}`
        : `Rencana • Target Rp ${Number(e.targetRevenue).toLocaleString('id-ID')} • ${e.targetQty} Box`,
      date: day,
      month: month,
      status: isCompleted ? 'done' : 'wait',
      statusText: isCompleted ? 'Selesai ✓' : 'Menunggu Pelaksanaan',
      constraint: e.realization?.hasConstraint ? 'Ada Kendala Lapangan' : undefined,
      screen: (isCompleted ? 's-detail-realisasi' : 's-detail-rencana') as ScreenType
    };
  });

  const filteredRecords = records.filter(r => filter === 'all' || r.outlet === filter);

  return (
    <section className="screen active" id="s-admin">
      {/* ADMIN HEADER */}
      <div className="p-head">
        <div className="userrow">
          <div onClick={() => onNavigate('s-login')} style={{ cursor: 'pointer', flex: 1 }}>
            <small>Panel Admin Marketing</small>
            <b>Tim Marketing Area</b>
            <small>
              <Globe size={11} strokeWidth={2.5} />
              Pengawasan Semua Cabang Outlet
            </small>
          </div>
          <button 
            className="iconbtn" 
            onClick={() => onNavigate('s-login')} 
            aria-label="Ganti Akun"
            title="Ganti Akun Cepat"
            style={{ marginRight: '6px' }}
          >
            <RefreshCw size={15} strokeWidth={2} />
          </button>
          <button 
            className="iconbtn" 
            onClick={() => setExportOpen(true)}
            aria-label="Download Excel"
            title="Ekspor Rekap Excel"
          >
            <Download size={15} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* DESKTOP PORTAL PROMOTION BANNER */}
      {onSwitchToDesktop && (
        <div style={{ padding: '12px 16px 0' }}>
          <button 
            onClick={onSwitchToDesktop}
            className="cta"
            style={{ 
              margin: 0, 
              width: '100%', 
              background: '#0A2540',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              fontSize: '12.5px'
            }}
          >
            <Monitor size={15} />
            <span>Buka Portal Versi Desktop (Seluruh Outlet)</span>
          </button>
        </div>
      )}

      {/* SUMMARY */}
      <div className="summary" style={{ marginTop: onSwitchToDesktop ? '12px' : '-36px' }}>
        <div className="lbl">
          <span>Semua Outlet • {new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}</span>
          <span style={{ color: '#059669', fontWeight: 600 }}>12 Outlet Aktif</span>
        </div>
        <div className="big">42 Aktivasi <small>• Rp 68,4 jt revenue</small></div>
        <div className="minirow">
          <div><b>31</b><span>Sudah realisasi</span></div>
          <div><b>7</b><span>Akan datang</span></div>
          <div><b>4</b><span>Belum lapor</span></div>
        </div>
      </div>

      {/* FILTER CHIPS */}
      <div className="filterrow">
        <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>Semua Outlet</button>
        <button className={filter === 'Balikpapan' ? 'on' : ''} onClick={() => setFilter('Balikpapan')}>Balikpapan</button>
        <button className={filter === 'Tanjung' ? 'on' : ''} onClick={() => setFilter('Tanjung')}>Tanjung</button>
        <button className={filter === 'Samarinda' ? 'on' : ''} onClick={() => setFilter('Samarinda')}>Samarinda</button>
      </div>

      {/* RECORD TERBARU LINTAS OUTLET */}
      <div className="sec">
        <div className="sec-head"><h4>Record Aktivasi Terkini</h4></div>
        {filteredRecords.map(r => (
          <button 
            key={r.id} 
            className="card" 
            onClick={() => {
              if (r.screen) onNavigate(r.screen, r.id);
              else onToast('Record Gowes Ceria Samarinda (omset Rp 2.808.000)');
            }}
          >
            <div className="act-top">
              <div className="datebox" style={r.status === 'done' ? { background: '#ECFDF5', color: '#047857', borderColor: '#A7F3D0' } : undefined}>
                <b>{r.date}</b>
                <span>{r.month}</span>
              </div>
              <div style={{ flex: 1 }}>
                <h5>{r.title}</h5>
                <p>{r.desc}</p>
              </div>
            </div>
            <div className="meta">
              <span className={`badge ${r.status === 'done' ? 'b-done' : 'b-wait'}`}>
                {r.status === 'done' ? <CheckCircle2 size={11} strokeWidth={2.2} /> : <Clock size={11} strokeWidth={2.2} />}
                {r.statusText}
              </span>
              {r.constraint && (
                <span className="badge b-late">
                  <AlertTriangle size={11} strokeWidth={2.2} />
                  {r.constraint}
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* RANKING OUTLET */}
      <div className="sec">
        <div className="sec-head"><h4>Performa Outlet (Revenue Aktivasi)</h4></div>
        <div className="card">
          <div className="rank"><b>Balikpapan</b><div className="bar"><i style={{ width: '82%' }}></i></div><span>Rp 9,41 jt</span></div>
          <div className="rank"><b>Samarinda</b><div className="bar"><i style={{ width: '68%' }}></i></div><span>Rp 7,80 jt</span></div>
          <div className="rank"><b>Tanjung</b><div className="bar"><i style={{ width: '54%' }}></i></div><span>Rp 6,15 jt</span></div>
        </div>
      </div>

      {currentUser && (
        <ExportFilterModal
          isOpen={exportOpen}
          onClose={() => setExportOpen(false)}
          events={events}
          currentUser={currentUser}
          onToast={onToast}
          defaultOutletId={filter === 'all' ? 'all' : filter}
        />
      )}
    </section>
  );
};

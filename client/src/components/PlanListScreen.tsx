import React, { useState } from 'react';
import { User, EventItem, ScreenType } from '../types';
import { formatRupiah, getDateBox } from '../api';
import { ChevronLeft, Plus, CheckCircle2, Clock, Target, Banknote, ShieldCheck } from 'lucide-react';

interface PlanListScreenProps {
  currentUser: User;
  events: EventItem[];
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onToast: (msg: string) => void;
}

export const PlanListScreen: React.FC<PlanListScreenProps> = ({
  currentUser,
  events,
  onNavigate,
  onToast
}) => {
  const [filter, setFilter] = useState<'all' | 'unverified' | 'verified'>('all');
  const currentMonthName = new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

  // Yang sudah selesai hanya tampil di halaman History
  const filteredEvents = events.filter(e => {
    if (e.status === 'completed' || !!e.realization) return false;
    if (filter === 'unverified') return e.status === 'planned';
    if (filter === 'verified') return e.status === 'verified';
    return true;
  });

  return (
    <section className="screen active" id="s-rencana">
      <div className="p-head-plain">
        <button className="back" onClick={() => onNavigate('s-home')} title="Kembali ke Beranda">
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <h3>Rencana Aktivasi</h3>
        <span className="badge b-plan">{currentMonthName} • {currentUser.outletName.replace('Amanda Brownies ', 'Outlet ')}</span>
      </div>

      <div className="filterrow">
        <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>Semua</button>
        <button className={filter === 'unverified' ? 'on' : ''} onClick={() => setFilter('unverified')}>Belum Verifikasi</button>
        <button className={filter === 'verified' ? 'on' : ''} onClick={() => setFilter('verified')}>Terverifikasi</button>
      </div>

      <div className="sec">
        {filteredEvents.length === 0 ? (
          <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748B', fontSize: '13px' }}>
            Tidak ada rencana aktivasi untuk bulan {currentMonthName} pada kategori ini.
          </div>
        ) : (
          filteredEvents.map(e => {
            const db = getDateBox(e.date);
            const isCompleted = e.status === 'completed';
            const isVerified = e.status === 'verified';
            return (
              <button 
                key={e.id}
                className="card" 
                onClick={() => onNavigate(isCompleted ? 's-detail-realisasi' : 's-detail-rencana', e.id)}
              >
                <div className="act-top">
                  <div className="datebox" style={isCompleted || isVerified ? { background: '#F4ECDF', color: '#4F5B2A', borderColor: '#D8C9A8' } : undefined}>
                    <b>{db.day}</b>
                    <span>{db.month}</span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <h5>{e.id} — {e.title}</h5>
                    <p>{e.type} • {e.location} • {e.time}</p>
                  </div>
                </div>
                <div className="meta">
                  <span>
                    <Target size={11} strokeWidth={2.2} />
                    {e.realization ? `${e.realization.actualQty} Box` : `${e.targetQty} Box`}
                  </span>
                  <span>
                    <Banknote size={11} strokeWidth={2.2} />
                    {formatRupiah(e.realization ? e.realization.actualRevenue : e.targetRevenue)}
                  </span>
                  {e.status === 'planned' ? (
                    <span className="badge b-wait" style={{ background: '#FFFBEB', color: '#B8892D', border: '1px solid #FDE68A' }}>
                      <Clock size={11} strokeWidth={2.2} /> Belum Verifikasi
                    </span>
                  ) : e.status === 'verified' ? (
                    <span className="badge b-plan" style={{ background: '#F4ECDF', color: '#4F5B2A', border: '1px solid #D8C9A8' }}>
                      <ShieldCheck size={11} strokeWidth={2.2} /> Terverifikasi
                    </span>
                  ) : (
                    <span className="badge b-done">
                      <CheckCircle2 size={11} strokeWidth={2.2} /> Selesai
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {currentUser.role === 'pic' && (
        <div style={{ padding: '6px 16px' }}>
          <button className="cta" onClick={() => onNavigate('s-buat')}>
            <Plus size={16} strokeWidth={2.5} />
            Buat Rencana Aktivasi Baru
          </button>
        </div>
      )}
    </section>
  );
};

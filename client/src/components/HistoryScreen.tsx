import React, { useState, useMemo } from 'react';
import { User, EventItem, ScreenType } from '../types';
import { formatRupiah, getDateBox } from '../api';
import { ChevronLeft, CheckCircle2, History, Target, Banknote, Camera } from 'lucide-react';

interface HistoryScreenProps {
  currentUser: User;
  events: EventItem[];
  onNavigate: (screen: ScreenType, eventId?: string) => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  currentUser,
  events,
  onNavigate
}) => {
  const [periodFilter, setPeriodFilter] = useState<'all' | 'current'>('all');

  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentMonthName = now.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

  // Hanya menampilkan realisasi yang sudah selesai
  const completedEvents = useMemo(() => {
    return events
      .filter(e => e.status === 'completed' || !!e.realization)
      .filter(e => {
        if (periodFilter === 'current') {
          return (e.date || '').startsWith(currentMonthStr);
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [events, periodFilter, currentMonthStr]);

  const totalActualRev = useMemo(
    () => completedEvents.reduce((sum, e) => sum + (e.realization?.actualRevenue ?? e.targetRevenue ?? 0), 0),
    [completedEvents]
  );

  const totalActualBox = useMemo(
    () => completedEvents.reduce((sum, e) => sum + (e.realization?.actualQty ?? e.targetQty ?? 0), 0),
    [completedEvents]
  );

  return (
    <section className="screen active" id="s-history">
      <div className="p-head-plain">
        <button className="back" onClick={() => onNavigate('s-home')} title="Kembali ke Beranda">
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <h3>History Realisasi</h3>
        <span className="badge b-done">
          <History size={11} strokeWidth={2.2} /> {completedEvents.length} Selesai
        </span>
      </div>

      {/* Filter Periode */}
      <div className="filterrow">
        <button className={periodFilter === 'all' ? 'on' : ''} onClick={() => setPeriodFilter('all')}>
          Semua History
        </button>
        <button className={periodFilter === 'current' ? 'on' : ''} onClick={() => setPeriodFilter('current')}>
          Bulan Ini ({currentMonthName})
        </button>
      </div>

      {/* Ringkasan Singkat History */}
      <div style={{ margin: '12px 16px 4px', padding: '12px 14px', background: '#FAF6EE', border: '1px solid #D8C9A8', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <div>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#625547', textTransform: 'uppercase' }}>
            Total Omset Selesai
          </div>
          <div style={{ fontSize: '15px', fontWeight: 800, color: '#231B14', marginTop: '2px' }}>
            {formatRupiah(totalActualRev)}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#625547', textTransform: 'uppercase' }}>
            Total Terjual
          </div>
          <div style={{ fontSize: '14px', fontWeight: 800, color: '#4F5B2A', marginTop: '2px' }}>
            {totalActualBox} Box • {completedEvents.length} Event
          </div>
        </div>
      </div>

      <div className="sec">
        {completedEvents.length === 0 ? (
          <div style={{ padding: '40px 16px', textAlign: 'center', color: '#625547', background: '#FFFFFF', borderRadius: '16px', border: '1px solid #D8C9A8', margin: '8px 0' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#F4ECDF', color: '#4F5B2A', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
              <History size={24} strokeWidth={2} />
            </div>
            <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#231B14', margin: '0 0 6px' }}>
              Belum Ada History Realisasi Selesai
            </h4>
            <p style={{ fontSize: '11.5px', color: '#625547', lineHeight: 1.5, margin: 0 }}>
              Realisasi kegiatan {currentUser.outletName.replace('Amanda Brownies ', '')} yang sudah selesai dilaporkan akan tampil di daftar ini.
            </p>
          </div>
        ) : (
          completedEvents.map(e => {
            const db = getDateBox(e.date);
            const actualQty = e.realization?.actualQty ?? e.targetQty;
            const actualRevenue = e.realization?.actualRevenue ?? e.targetRevenue;
            const targetRatio = e.targetRevenue > 0 ? Math.round((actualRevenue / e.targetRevenue) * 100) : 100;
            const photoCount = e.realization?.photos?.length ?? 0;

            return (
              <button
                key={e.id}
                className="card"
                onClick={() => onNavigate('s-detail-realisasi', e.id)}
                style={{ marginBottom: '10px' }}
              >
                <div className="act-top">
                  <div className="datebox" style={{ background: '#F4ECDF', color: '#4F5B2A', borderColor: '#D8C9A8' }}>
                    <b>{db.day}</b>
                    <span>{db.month}</span>
                  </div>
                  <div style={{ flex: 1 }}>
                    <h5>{e.id} — {e.title}</h5>
                    <p>{e.type} • {e.location}</p>
                  </div>
                </div>
                <div className="meta">
                  <span>
                    <Target size={11} strokeWidth={2.2} />
                    {actualQty} Box
                  </span>
                  <span style={{ color: '#4F5B2A', fontWeight: 700 }}>
                    <Banknote size={11} strokeWidth={2.2} />
                    {formatRupiah(actualRevenue)}
                  </span>
                  {photoCount > 0 && (
                    <span>
                      <Camera size={11} strokeWidth={2.2} />
                      {photoCount} Foto
                    </span>
                  )}
                  <span
                    className="badge"
                    style={{
                      background: targetRatio > 80 ? '#F4ECDF' : '#FEE2E2',
                      color: targetRatio > 80 ? '#4F5B2A' : '#DC2626',
                      border: `1px solid ${targetRatio > 80 ? '#D8C9A8' : '#FECACA'}`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontWeight: 700
                    }}
                  >
                    <CheckCircle2 size={11} strokeWidth={2.2} />
                    Selesai ({targetRatio}%)
                  </span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
};

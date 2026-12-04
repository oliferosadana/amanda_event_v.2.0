import React from 'react';
import { User, EventItem, ScreenType } from '../types';
import { getDateBox } from '../api';
import { ChevronLeft, CheckCircle2, ArrowRight, Target, ShieldCheck } from 'lucide-react';

interface RealizationListScreenProps {
  currentUser: User;
  events: EventItem[];
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onToast: (msg: string) => void;
}

export const RealizationListScreen: React.FC<RealizationListScreenProps> = ({
  events,
  onNavigate
}) => {
  const currentMonthName = new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

  // Alur:
  // 1. Aktivasi yang SUDAH diverifikasi oleh admin (status: 'verified') dan belum selesai tampil di sini untuk diisi laporannya.
  // 2. Aktivasi yang sudah selesai (status: 'completed') hanya tampil pada halaman History.
  // 3. Aktivasi yang belum diverifikasi admin (status: 'planned') tetap di menu Aktivasi.
  const verifiedEvents = events.filter(e => e.status === 'verified' && !e.realization);

  return (
    <section className="screen active" id="s-realisasi">
      <div className="p-head-plain">
        <button className="back" onClick={() => onNavigate('s-home')} title="Kembali ke Beranda">
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <h3>Report Realisasi</h3>
        <span className="badge b-done">
          <ShieldCheck size={11} strokeWidth={2.2} /> {currentMonthName} • {verifiedEvents.length} Siap
        </span>
      </div>

      <div className="sec">
        {/* AKTIVASI TERVERIFIKASI (SIAP DIISI REALISASI) */}
        {verifiedEvents.length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <div style={{ padding: '0 4px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#4F5B2A', letterSpacing: '0.04em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <ShieldCheck size={14} /> Aktivasi Terverifikasi ({verifiedEvents.length})
              </span>
              <span style={{ fontSize: '10.5px', color: '#625547' }}>Siap Dilaporkan</span>
            </div>

            {verifiedEvents.map(e => {
              const db = getDateBox(e.date);
              return (
                <button
                  key={e.id}
                  className="card"
                  onClick={() => onNavigate('s-form-realisasi', e.id)}
                  style={{ border: '1.5px solid #D8C9A8', background: '#FFFFFF', marginBottom: '10px' }}
                >
                  <div className="act-top">
                    <div className="datebox" style={{ background: '#F4ECDF', color: '#4F5B2A', borderColor: '#D8C9A8' }}>
                      <b>{db.day}</b>
                      <span>{db.month}</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <h5>{e.id} — {e.title}</h5>
                      <p>{e.type} • {e.location} • {e.time}</p>
                    </div>
                  </div>
                  <div className="meta">
                    <span className="badge b-plan" style={{ background: '#F4ECDF', color: '#4F5B2A', border: '1px solid #D8C9A8' }}>
                      <ShieldCheck size={11} strokeWidth={2.2} /> Terverifikasi
                    </span>
                    <span>
                      <Target size={11} strokeWidth={2.2} /> Target {e.targetQty} Box
                    </span>
                    <span className="badge" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#4F5B2A', color: '#FFFFFF', border: 'none', padding: '4px 8px', borderRadius: '6px' }}>
                      Isi Realisasi <ArrowRight size={11} strokeWidth={2.5} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* EMPTY STATE */}
        {verifiedEvents.length === 0 && (
          <div style={{ padding: '40px 16px', textAlign: 'center', color: '#625547', background: '#FFFFFF', borderRadius: '16px', border: '1px solid #D8C9A8', margin: '8px 0' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#F4ECDF', color: '#4F5B2A', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
              <ShieldCheck size={26} strokeWidth={2} />
            </div>
            <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#231B14', margin: '0 0 6px' }}>
              Belum Ada Kegiatan Siap Dilaporkan
            </h4>
            <p style={{ fontSize: '11.5px', color: '#625547', lineHeight: 1.5, margin: 0 }}>
              Rencana aktivasi yang sudah diverifikasi Admin Pusat akan tampil di sini. Realisasi yang sudah selesai dapat dilihat pada menu <b>History</b>.
            </p>
          </div>
        )}
      </div>

      <div className="banner" style={{ background: '#161C08' }}>
        <b style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <CheckCircle2 size={16} strokeWidth={2.2} /> Laporan Realisasi Langsung Selesai
        </b>
        <p>Aktivasi yang telah diverifikasi dapat langsung dilaporkan penjualannya dan diunggah 4 bukti foto tanpa perlu verifikasi ulang. Kegiatan selesai otomatis masuk ke menu History.</p>
      </div>
    </section>
  );
};

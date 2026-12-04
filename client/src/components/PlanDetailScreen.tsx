import React from 'react';
import { User, EventItem, ScreenType } from '../types';
import { formatRupiah, formatDate } from '../api';
import { ChevronLeft, FileCheck, Check, Clock, Calendar, MapPin, Target, Banknote, Users, ShieldCheck, CheckCircle2, AlertCircle, Pencil } from 'lucide-react';

interface PlanDetailScreenProps {
  currentUser: User;
  event: EventItem | null;
  onNavigate: (screen: ScreenType, eventId?: string) => void;
}

export const PlanDetailScreen: React.FC<PlanDetailScreenProps> = ({
  currentUser,
  event,
  onNavigate
}) => {
  if (!event) {
    return (
      <section className="screen active" id="s-detail-rencana">
        <div className="p-head-plain">
          <button className="back" onClick={() => onNavigate('s-rencana')} title="Kembali">
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>
          <h3>Detail Rencana Aktivasi</h3>
        </div>
        <div style={{ padding: '48px 16px', textAlign: 'center', color: '#625547' }}>
          <p style={{ fontSize: '13px', fontWeight: 600, marginBottom: '16px' }}>
            Data rencana kegiatan tidak ditemukan atau belum dipilih.
          </p>
          <button className="cta" onClick={() => onNavigate('s-rencana')}>
            Lihat Daftar Rencana
          </button>
        </div>
      </section>
    );
  }

  const currentEvent = event;
  const sdmString = currentEvent.sdm && currentEvent.sdm.length > 0 
    ? currentEvent.sdm.map((s, idx) => `${idx + 1}. ${s}`).join(', ')
    : '—';

  return (
    <section className="screen active" id="s-detail-rencana">
      <div className="p-head-plain">
        <button className="back" onClick={() => onNavigate('s-rencana')} title="Kembali">
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <h3>Detail Rencana Aktivasi</h3>
        {currentEvent.status === 'planned' ? (
          <span className="badge b-wait" style={{ background: '#FFFBEB', color: '#B8892D', border: '1px solid #FDE68A' }}>
            <Clock size={11} strokeWidth={2.2} /> Belum Verifikasi
          </span>
        ) : currentEvent.status === 'verified' ? (
          <span className="badge b-plan" style={{ background: '#F4ECDF', color: '#4F5B2A', border: '1px solid #D8C9A8' }}>
            <ShieldCheck size={11} strokeWidth={2.2} /> Terverifikasi
          </span>
        ) : (
          <span className="badge b-done">
            <CheckCircle2 size={11} strokeWidth={2.2} /> Selesai
          </span>
        )}
      </div>

      <div className="hero">
        <span className="badge" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)' }}>
          ID AKTIVASI • {currentEvent.id}
        </span>
        <h4>{currentEvent.title}</h4>
        <p>{currentEvent.type} • {currentEvent.outletName.toUpperCase()}</p>
      </div>

      <div className="kv">
        <h5>Detail Aktivasi</h5>
        <div className="row"><span>Jenis Aktivasi</span><b>{currentEvent.type}</b></div>
        <div className="row"><span>Nama Kegiatan</span><b>{currentEvent.title}</b></div>
        <div className="row"><span>Lokasi Acara</span><b>{currentEvent.location}</b></div>
      </div>

      <div className="kv">
        <h5>Waktu Pelaksanaan</h5>
        <div className="row"><span>Hari / Tanggal</span><b>{formatDate(currentEvent.date)}</b></div>
        <div className="row"><span>Jam Kegiatan</span><b>{currentEvent.time}</b></div>
      </div>

      <div className="kv">
        <h5>SDM Bertugas &amp; Target</h5>
        <div className="row"><span>SDM Bertugas</span><b>{sdmString}</b></div>
        <div className="row"><span>Target Penjualan</span><b>{currentEvent.targetQty} Box</b></div>
        <div className="row"><span>Target Revenue</span><b style={{ color: '#4F5B2A' }}>{formatRupiah(currentEvent.targetRevenue)}</b></div>
        <div className="row"><span>Keterangan</span><b>{currentEvent.notes || '—'}</b></div>
      </div>

      <div className="timeline">
        <h5 style={{ margin: '0 0 10px', fontSize: '11px', letterSpacing: '0.05em', color: '#625547', fontWeight: 700 }}>
          STATUS &amp; ALUR VERIFIKASI
        </h5>
        <div className="tl">
          <i><Check size={11} strokeWidth={3} /></i>
          <div>
            <b>1. Aktivasi Dibuat PIC Outlet</b>
            <small>Format rencana &amp; target terstandarisasi telah tersimpan</small>
          </div>
        </div>
        <div className={`tl ${currentEvent.status === 'planned' ? 'off' : ''}`}>
          <i>
            {currentEvent.status === 'planned' ? (
              <Clock size={11} strokeWidth={2.5} />
            ) : (
              <Check size={11} strokeWidth={3} />
            )}
          </i>
          <div>
            <b>2. Verifikasi Admin Pusat</b>
            <small>
              {currentEvent.status === 'planned' 
                ? 'Menunggu verifikasi admin pusat (Badge: Belum Verifikasi)' 
                : 'Telah disetujui & diverifikasi oleh admin (Badge: Terverifikasi)'}
            </small>
          </div>
        </div>
        <div className={`tl ${currentEvent.status === 'completed' ? '' : 'off'}`}>
          <i>
            {currentEvent.status === 'completed' ? (
              <Check size={11} strokeWidth={3} />
            ) : (
              <Clock size={11} strokeWidth={2.5} />
            )}
          </i>
          <div>
            <b>3. Realisasi Penjualan &amp; 4 Foto</b>
            <small>
              {currentEvent.status === 'completed'
                ? 'Laporan realisasi telah selesai diisi oleh outlet'
                : currentEvent.status === 'verified'
                  ? 'Tampil di menu Realisasi — siap diisi laporannya'
                  : 'Akan muncul di menu Realisasi setelah diverifikasi admin'}
            </small>
          </div>
        </div>
      </div>

      {currentEvent.status === 'planned' ? (
        <div style={{ padding: '8px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {currentUser.role === 'pic' && (
            <button
              className="cta"
              onClick={() => onNavigate('s-edit-rencana', currentEvent.id)}
              style={{ background: '#4F5B2A', color: '#FAF6EE' }}
            >
              <Pencil size={15} strokeWidth={2.2} />
              Edit Rencana Aktivasi
            </button>
          )}
          <div style={{ padding: '12px', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', fontSize: '11.5px', color: '#92400E', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Clock size={16} style={{ flexShrink: 0 }} />
            <span>Rencana aktivasi ini masih berstatus <b>Belum Verifikasi</b> (masih bisa diedit). Setelah diverifikasi Admin Pusat, rencana tidak dapat diubah lagi oleh outlet dan akan masuk ke menu <b>Realisasi</b>.</span>
          </div>
        </div>
      ) : currentEvent.status === 'verified' ? (
        <div style={{ padding: '8px 16px' }}>
          <button className="cta" onClick={() => onNavigate('s-form-realisasi', currentEvent.id)}>
            <FileCheck size={16} strokeWidth={2.2} />
            Isi Laporan Realisasi Sekarang
          </button>
        </div>
      ) : (
        <div style={{ padding: '8px 16px' }}>
          <button className="cta" onClick={() => onNavigate('s-detail-realisasi', currentEvent.id)}>
            <CheckCircle2 size={16} strokeWidth={2.2} />
            Lihat Laporan Realisasi &amp; Bukti Foto
          </button>
        </div>
      )}
    </section>
  );
};

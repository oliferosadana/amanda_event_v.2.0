import React, { useState } from 'react';
import { User, EventItem, ScreenType, PhotoDocumentation } from '../types';
import { formatRupiah, formatDate } from '../api';
import { 
  ChevronLeft, CheckCircle2, Store, Sparkles, Users, Receipt, 
  AlertTriangle, ShieldCheck, Eye, X 
} from 'lucide-react';

interface RealizationDetailScreenProps {
  currentUser: User;
  event: EventItem | null;
  onNavigate: (screen: ScreenType) => void;
  onToast: (msg: string) => void;
}

export const RealizationDetailScreen: React.FC<RealizationDetailScreenProps> = ({
  currentUser,
  event,
  onNavigate,
  onToast
}) => {
  if (!event) {
    return (
      <section className="screen active" id="s-detail-realisasi">
        <div className="p-head-plain">
          <button className="back" onClick={() => onNavigate('s-realisasi')} title="Kembali">
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>
          <h3>Report Realisasi Event</h3>
        </div>
        <div style={{ padding: '48px 16px', textAlign: 'center', color: '#625547' }}>
          <p style={{ fontSize: '13px', fontWeight: 600, marginBottom: '16px' }}>
            Data report realisasi tidak ditemukan atau belum dipilih.
          </p>
          <button className="cta" onClick={() => onNavigate('s-realisasi')}>
            Lihat Daftar Realisasi
          </button>
        </div>
      </section>
    );
  }

  const currentEvent = event;
  const actualQty = currentEvent.realization?.actualQty ?? currentEvent.targetQty;
  const actualRevenue = currentEvent.realization?.actualRevenue ?? currentEvent.targetRevenue;
  const evaluasi = currentEvent.realization?.evaluasi || 'Kegiatan berlangsung lancar.';
  const sdmList = currentEvent.realization?.sdm || currentEvent.sdm || [];
  const sdmString = sdmList.length > 0
    ? sdmList.map((s, idx) => `${idx + 1}. ${s}`).join(', ')
    : '1. Petugas';

  const photosToDisplay = (currentEvent.realization?.photos && currentEvent.realization.photos.length > 0)
    ? currentEvent.realization.photos.map((p, idx) => ({
        title: p.caption || `Foto Dokumentasi ${idx + 1}`,
        caption: p.caption || 'Foto Terverifikasi',
        url: p.url
      }))
    : [];

  const [previewPhoto, setPreviewPhoto] = useState<{ title: string; url: string; caption?: string } | null>(null);

  return (
    <section className="screen active" id="s-detail-realisasi">
      <div className="p-head-plain">
        <button className="back" onClick={() => onNavigate('s-realisasi')} title="Kembali">
          <ChevronLeft size={18} strokeWidth={2.2} />
        </button>
        <h3>Report Realisasi Event</h3>
        <span className="badge b-done"><CheckCircle2 size={11} strokeWidth={2.2} /> Selesai</span>
      </div>

      <div className="hero" style={{ background: '#161C08' }}>
        <span className="badge" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)' }}>
          ID AKTIVASI • {currentEvent.id} • {currentEvent.outletName.replace('Amanda Brownies ', 'OUTLET ').toUpperCase()}
        </span>
        <h4>{currentEvent.title}</h4>
        <p>{currentEvent.type} • {currentEvent.location} • {formatDate(currentEvent.date)} • {currentEvent.time}</p>
      </div>

      <div className="kv">
        <h5>Hasil Penjualan Realisasi</h5>
        <div className="row"><span>Qty Terjual</span><b>{actualQty} Box</b></div>
        <div className="row"><span>Total Revenue</span><b style={{ color: '#4F5B2A' }}>{formatRupiah(actualRevenue)}</b></div>
        <div className="row"><span>SDM Bertugas</span><b>{sdmString}</b></div>
      </div>

      <div className="kv">
        <h5>Evaluasi / Catatan Lapangan</h5>
        <div style={{ padding: '6px 14px 14px', fontSize: '12.5px', color: '#0F172A', lineHeight: 1.5 }}>
          {currentEvent.realization?.hasConstraint && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#B45309', background: '#FEF3C7', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, marginBottom: '6px' }}>
              <AlertTriangle size={12} strokeWidth={2.5} /> Ada Kendala Lapangan
            </div>
          )}
          <div>{evaluasi}</div>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: '14px' }}>
        <div className="sec-head">
          <h4>Dokumentasi Bukti Kegiatan</h4>
          <span style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <ShieldCheck size={13} strokeWidth={2.2} /> 4 Terverifikasi
          </span>
        </div>
      </div>

      <div className="photos" style={{ marginTop: 0 }}>
        {photosToDisplay.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', padding: '18px 16px', textAlign: 'center', color: '#625547', fontSize: '12px', background: '#FAF6EE', borderRadius: '12px', border: '1px solid #D8C9A8' }}>
            Belum ada berkas foto dokumentasi yang dilampirkan.
          </div>
        ) : (
          photosToDisplay.map((item, idx) => (
            <div 
              key={idx}
              className="photo-card has-photo"
              onClick={() => setPreviewPhoto(item)}
              title="Ketuk untuk melihat foto"
            >
              <div className="photo-card-thumb-wrap">
                <img 
                  src={item.url} 
                  alt={item.title} 
                  className="photo-card-img" 
                  loading="lazy" 
                />
                <div className="photo-card-actions">
                  <span className="photo-card-act-btn" style={{ pointerEvents: 'none' }}>
                    <Eye size={13} />
                  </span>
                </div>
              </div>
              <div style={{ marginTop: '4px', width: '100%' }}>
                <div className="photo-card-title">{item.title}</div>
                <span className="photo-card-status">
                  <CheckCircle2 size={11} strokeWidth={2.5} /> Terlampir
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <button className="cta green" onClick={() => onToast(`Record ${currentEvent.id} tersimpan & terverifikasi sistem`)}>
        <ShieldCheck size={16} strokeWidth={2.2} />
        Realisasi Terverifikasi Sistem
      </button>

      {/* Lightbox Preview Modal */}
      {previewPhoto && (
        <div className="lightbox-overlay" onClick={() => setPreviewPhoto(null)}>
          <div className="lightbox-content" onClick={e => e.stopPropagation()}>
            <div className="lightbox-header">
              <span>{previewPhoto.title}</span>
              <button 
                type="button"
                onClick={() => setPreviewPhoto(null)}
                style={{ background: 'transparent', border: 'none', color: '#FAF6EE', cursor: 'pointer', padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>
            <div className="lightbox-img-wrap">
              <img src={previewPhoto.url} alt={previewPhoto.title} className="lightbox-img" />
            </div>
            <div className="lightbox-footer">
              <span>{previewPhoto.caption || 'Dokumentasi Resmi Amanda Brownies'}</span>
              <button 
                type="button"
                onClick={() => setPreviewPhoto(null)}
                style={{ background: '#4F5B2A', border: 'none', color: '#FAF6EE', padding: '4px 10px', borderRadius: 6, fontSize: 11, cursor: 'pointer', fontWeight: 600 }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

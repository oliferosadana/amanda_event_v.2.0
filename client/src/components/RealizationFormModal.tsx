import React, { useState, useRef } from 'react';
import { User, EventItem, ScreenType, PhotoDocumentation } from '../types';
import { formatRupiah, submitRealization, uploadPhoto, formatNominalInput } from '../api';
import {
  ChevronLeft, CheckCircle2, Store, Sparkles, Users, Receipt, Send,
  ShieldCheck, UploadCloud, Camera, Image as ImageIcon, Eye, Trash2, X, RefreshCw, Clock
} from 'lucide-react';

interface RealizationFormModalProps {
  currentUser: User;
  event: EventItem | null;
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onToast: (msg: string) => void;
  onSuccess: () => void;
}

interface PhotoSlotState {
  id: string;
  name: string;
  caption: string;
  url: string;
  isCustom: boolean;
  isUploading: boolean;
}

export const RealizationFormModal: React.FC<RealizationFormModalProps> = ({
  currentUser,
  event,
  onNavigate,
  onToast,
  onSuccess
}) => {
  if (!event) {
    return (
      <section className="screen active" id="s-form-realisasi">
        <div className="p-head-plain">
          <button className="back" onClick={() => onNavigate('s-realisasi')} title="Kembali">
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>
          <h3>Lengkapi Realisasi Kegiatan</h3>
        </div>
        <div style={{ padding: '48px 16px', textAlign: 'center', color: '#625547' }}>
          <p style={{ fontSize: '13px', fontWeight: 600, marginBottom: '16px' }}>
            Kegiatan tidak ditemukan atau belum dipilih untuk realisasi.
          </p>
          <button className="cta" onClick={() => onNavigate('s-realisasi')}>
            Pilih Kegiatan dari Daftar
          </button>
        </div>
      </section>
    );
  }

  if (event.status === 'planned') {
    return (
      <section className="screen active" id="s-form-realisasi">
        <div className="p-head-plain">
          <button className="back" onClick={() => onNavigate('s-realisasi')} title="Kembali">
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>
          <h3>Lengkapi Realisasi Kegiatan</h3>
        </div>
        <div style={{ padding: '48px 16px', textAlign: 'center', color: '#625547' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#FFFBEB', color: '#B8892D', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
            <Clock size={24} strokeWidth={2} />
          </div>
          <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#231B14', marginBottom: '8px' }}>
            Aktivasi Belum Diverifikasi
          </h4>
          <p style={{ fontSize: '12.5px', lineHeight: 1.5, marginBottom: '20px' }}>
            Kegiatan <b>{event.id}</b> berstatus <i>"Belum Verifikasi"</i> dari Admin Area. Laporan realisasi dapat diisi setelah rencana aktivasi disetujui &amp; diverifikasi oleh Admin.
          </p>
          <button className="cta" onClick={() => onNavigate('s-rencana')}>
            Buka Rencana Aktivasi
          </button>
        </div>
      </section>
    );
  }

  const currentEvent = event;
  const [actualQty, setActualQty] = useState(0);
  const [actualRevenue, setActualRevenue] = useState('0');
  const [sdm, setSdm] = useState(
    currentEvent.sdm && currentEvent.sdm.length > 0 ? currentEvent.sdm.join(', ') : currentUser.name
  );
  const [evaluasi, setEvaluasi] = useState('');
  const [hasConstraint, setHasConstraint] = useState(false);
  const [constraintNote, setConstraintNote] = useState('');

  // 4 Photo Slots with Real Upload Support (starts empty, user uploads real photos)
  const [photoSlots, setPhotoSlots] = useState<PhotoSlotState[]>([
    {
      id: 'booth',
      name: 'Foto Booth / Stand',
      caption: 'Foto Booth & Display Kegiatan',
      url: '',
      isCustom: false,
      isUploading: false
    },
    {
      id: 'suasana',
      name: 'Suasana Kegiatan',
      caption: 'Foto Suasana & Keramaian Acara',
      url: '',
      isCustom: false,
      isUploading: false
    },
    {
      id: 'pengunjung',
      name: 'Foto Pengunjung',
      caption: 'Foto Antrean & Pembeli',
      url: '',
      isCustom: false,
      isUploading: false
    },
    {
      id: 'struk',
      name: 'Nota Kasir Fisik',
      caption: 'Foto Struk Nota Kasir Fisik',
      url: '',
      isCustom: false,
      isUploading: false
    }
  ]);

  const cameraInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const galleryInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const [previewPhoto, setPreviewPhoto] = useState<{ title: string; url: string; caption?: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

    const handleTriggerUpload = (slotId: string, source: 'camera' | 'gallery', e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      if (source === 'camera') {
        cameraInputRefs.current[slotId]?.click();
      } else {
        galleryInputRefs.current[slotId]?.click();
      }
    };

    const handleFileChange = async (slotId: string, e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // Reset input so re-selecting same file triggers change
      e.target.value = '';

      // Mark slot as uploading
      setPhotoSlots(prev => prev.map(s => s.id === slotId ? { ...s, isUploading: true } : s));

      const slot = photoSlots.find(s => s.id === slotId);
      const caption = slot ? slot.caption : 'Foto Kegiatan';

      try {
        const result = await uploadPhoto(file, caption);
        if (result.success && result.url) {
          setPhotoSlots(prev => prev.map(s => {
            if (s.id === slotId) {
              return {
                ...s,
                url: result.url,
                isCustom: true,
                isUploading: false
              };
            }
            return s;
          }));
          onToast(`Foto ${slot?.name || ''} berhasil diunggah!`);
        } else {
          setPhotoSlots(prev => prev.map(s => s.id === slotId ? { ...s, isUploading: false } : s));
          onToast('Gagal memproses unggahan foto');
        }
      } catch (err) {
        setPhotoSlots(prev => prev.map(s => s.id === slotId ? { ...s, isUploading: false } : s));
        onToast('Terjadi kesalahan saat mengunggah foto');
      }
    };

    const handleResetPhoto = (slotId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setPhotoSlots(prev => prev.map(s => {
        if (s.id === slotId) {
          return {
            ...s,
            url: '',
            isCustom: false,
            isUploading: false
          };
        }
        return s;
      }));
      onToast(`Foto dibatalkan`);
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();

      if (photoSlots.some(s => s.isUploading)) {
        onToast('Tunggu hingga seluruh proses unggah foto selesai');
        return;
      }

      const missingPhotos = photoSlots.filter(s => !s.url);
      if (missingPhotos.length > 0) {
        onToast(`Wajib mengunggah ${missingPhotos.length} foto dokumentasi yang belum terisi sebelum mengirim realisasi!`);
        return;
      }

      setSubmitting(true);

      const parsedRev = parseInt(actualRevenue.replace(/[^0-9]/g, ''), 10);
      const revNum = isNaN(parsedRev) ? (actualQty * 54000) : parsedRev;
      const finalEvaluasi = hasConstraint && constraintNote
        ? `${evaluasi}. Kendala: ${constraintNote}`
        : evaluasi;

      const photos: PhotoDocumentation[] = photoSlots.map(s => ({
        caption: s.id === 'struk' ? `${s.caption} (${formatRupiah(revNum)})` : s.caption,
        url: s.url
      }));

      const payload = {
        actualQty: Number(actualQty),
        actualRevenue: revNum,
        sdm: sdm.split(',').map(s => s.trim()).filter(Boolean),
        evaluasi: finalEvaluasi,
        hasConstraint,
        photos
      };

      const ok = await submitRealization(currentUser.username, currentEvent.id, payload);
      setSubmitting(false);

      if (ok) {
        setShowSuccess(true);
        onToast(`Report realisasi ${currentEvent.id} berhasil dikirim!`);
        onSuccess();
        setTimeout(() => {
          onNavigate('s-detail-realisasi', currentEvent.id);
        }, 1200);
      } else {
        onToast('Gagal menyimpan report realisasi');
      }
    };

    const renderSlotIcon = (id: string) => {
      switch (id) {
        case 'booth': return <Store size={18} strokeWidth={2} />;
        case 'suasana': return <Sparkles size={18} strokeWidth={2} />;
        case 'pengunjung': return <Users size={18} strokeWidth={2} />;
        case 'struk': return <Receipt size={18} strokeWidth={2} />;
        default: return <Camera size={18} strokeWidth={2} />;
      }
    };

    return (
      <section className="screen active" id="s-form-realisasi">
        <div className="p-head-plain">
          <button className="back" onClick={() => onNavigate('s-realisasi')} title="Kembali">
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>
          <h3>Lengkapi Realisasi Kegiatan</h3>
          <span className="badge b-wait">{currentEvent.id}</span>
        </div>

        <div className={`success ${showSuccess ? 'show' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={18} strokeWidth={2.2} />
            <span>Report realisasi &amp; 4 bukti dokumentasi berhasil disimpan dan tersinkronisasi.</span>
          </div>
        </div>

        <div className="hero" style={{ margin: '14px 16px 0' }}>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)' }}>
            ID AKTIVASI • {currentEvent.id} • {currentEvent.outletName.replace('Amanda Brownies ', 'OUTLET ').toUpperCase()}
          </span>
          <h4>{currentEvent.title}</h4>
          <p>{currentEvent.type} • {currentEvent.location} • Target: {currentEvent.targetQty} Box ({formatRupiah(currentEvent.targetRevenue)})</p>
        </div>

        <form className="form" onSubmit={handleSubmit}>
          {/* Target (Read-Only untuk Perbandingan) */}
          <div className="frow">
            <div className="field">
              <label>Qty Target (Box)</label>
              <input
                type="text"
                value={`${currentEvent.targetQty || 0} Box`}
                readOnly
                disabled
                style={{
                  background: '#FAF6EE',
                  color: '#625547',
                  borderColor: '#D8C9A8',
                  fontWeight: 700,
                  cursor: 'not-allowed'
                }}
              />
            </div>
            <div className="field">
              <label>Target Sales (Rp)</label>
              <input
                type="text"
                value={formatRupiah(currentEvent.targetRevenue || 0)}
                readOnly
                disabled
                style={{
                  background: '#FAF6EE',
                  color: '#625547',
                  borderColor: '#D8C9A8',
                  fontWeight: 700,
                  cursor: 'not-allowed'
                }}
              />
            </div>
          </div>

          {/* Realisasi (Dapat Diedit) */}
          <div className="frow">
            <div className="field">
              <label>Qty Terjual (Box)</label>
              <input
                type="number"
                min={0}
                value={actualQty}
                onChange={e => {
                  const val = Number(e.target.value);
                  setActualQty(val);
                  setActualRevenue((val * 54000).toLocaleString('id-ID'));
                }}
                required
              />
            </div>
            <div className="field">
              <label>Actual Sales (Rp)</label>
              <input
                type="text"
                inputMode="numeric"
                value={actualRevenue}
                onChange={e => setActualRevenue(formatNominalInput(e.target.value))}
                placeholder="0"
                required
              />
            </div>
          </div>

          {/* Ringkasan Perbandingan Target vs Realisasi */}
          {(() => {
            const parsedRev = parseInt(actualRevenue.replace(/[^0-9]/g, ''), 10);
            const curRev = isNaN(parsedRev) ? 0 : parsedRev;
            const targetRev = currentEvent.targetRevenue || 0;
            const pct = targetRev > 0 ? Math.round((curRev / targetRev) * 100) : 0;
            const isAchieved = pct > 80;
            const qtyDiff = actualQty - (currentEvent.targetQty || 0);
            return (
              <div style={{
                margin: '2px 0 12px',
                padding: '9px 12px',
                borderRadius: '10px',
                background: isAchieved ? '#F4ECDF' : '#FEF2F2',
                border: `1px solid ${isAchieved ? '#D8C9A8' : '#FECACA'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '11.5px',
                fontWeight: 700,
                color: isAchieved ? '#4F5B2A' : '#DC2626'
              }}>
                <span>Perbandingan Capaian: {pct}%</span>
                <span>
                  Selisih Qty: {qtyDiff >= 0 ? `+${qtyDiff}` : qtyDiff} Box
                </span>
              </div>
            );
          })()}

          <div className="field">
            <label>SDM Bertugas di Lapangan</label>
            <input
              value={sdm}
              onChange={e => setSdm(e.target.value)}
              placeholder="Nama petugas (cth: Nabila, Ayu)"
              required
            />
          </div>

          <div className="field">
            <label>Evaluasi Kegiatan</label>
            <textarea
              value={evaluasi}
              onChange={e => setEvaluasi(e.target.value)}
              placeholder="Bagaimana jalannya kegiatan, respon pembeli, dll..."
              required
            />
          </div>

          <div className="field" style={{ background: '#FFFDF5', padding: '10px 12px', borderRadius: '10px', border: '1px solid #FDE68A' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={hasConstraint}
                onChange={e => setHasConstraint(e.target.checked)}
                style={{ width: '16px', height: '16px', minHeight: 'auto', margin: 0 }}
              />
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#92400E' }}>Ada Kendala / Cuaca Buruk saat Event?</span>
            </label>
            {hasConstraint && (
              <input
                style={{ marginTop: '8px' }}
                value={constraintNote}
                onChange={e => setConstraintNote(e.target.value)}
                placeholder="Contoh: Hujan deras di lokasi acara jadi tidak sampai selesai"
              />
            )}
          </div>

          <div className="sec" style={{ padding: '8px 0 4px' }}>
            <div className="sec-head">
              <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <ShieldCheck size={16} color="#4F5B2A" /> 4 Bukti Verifikasi Kegiatan (Wajib)
              </h4>
              <span style={{
                fontSize: '10.5px',
                fontWeight: 700,
                color: photoSlots.every(s => !!s.url) ? '#4F5B2A' : '#DC2626'
              }}>
                {photoSlots.filter(s => !!s.url).length}/4 Foto
              </span>
            </div>
            <p style={{ fontSize: '11px', color: '#625547', margin: '0 0 10px' }}>
              Wajib mengunggah seluruh 4 foto dokumentasi kegiatan di bawah ini sebelum mengirim realisasi:
            </p>
          </div>

          <div className="photos" style={{ margin: 0 }}>
            {photoSlots.map(slot => {
              const hasUploadedImage = !!slot.url;
              return (
              <div
                key={slot.id}
                className={`photo-card ${hasUploadedImage ? 'has-photo' : ''}`}
                onClick={() => handleTriggerUpload(slot.id, 'gallery')}
              >
                {/* Hidden File Input: Kamera Langsung */}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  ref={el => { cameraInputRefs.current[slot.id] = el; }}
                  style={{ display: 'none' }}
                  onChange={e => handleFileChange(slot.id, e)}
                />
                {/* Hidden File Input: Pilih dari Galeri */}
                <input
                  type="file"
                  accept="image/*"
                  ref={el => { galleryInputRefs.current[slot.id] = el; }}
                  style={{ display: 'none' }}
                  onChange={e => handleFileChange(slot.id, e)}
                />

                {slot.isUploading ? (
                  <div className="photo-upload-loading">
                    <div className="photo-spinner"></div>
                    <span>Mengunggah...</span>
                  </div>
                ) : hasUploadedImage ? (
                  <>
                    <div className="photo-card-thumb-wrap">
                      <img
                        src={slot.url}
                        alt={slot.name}
                        className="photo-card-img"
                        loading="lazy"
                      />
                      <div className="photo-card-actions">
                        <button
                          type="button"
                          className="photo-card-act-btn"
                          title="Perbesar / Lihat Foto"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewPhoto({ title: slot.name, url: slot.url, caption: slot.caption });
                          }}
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          className="photo-card-act-btn"
                          title="Ambil Ulang via Kamera"
                          onClick={(e) => handleTriggerUpload(slot.id, 'camera', e)}
                        >
                          <Camera size={13} />
                        </button>
                        <button
                          type="button"
                          className="photo-card-act-btn"
                          title="Ganti dari Galeri"
                          onClick={(e) => handleTriggerUpload(slot.id, 'gallery', e)}
                        >
                          <ImageIcon size={13} />
                        </button>
                        {slot.isCustom && (
                          <button
                            type="button"
                            className="photo-card-act-btn"
                            title="Reset Foto"
                            onClick={(e) => handleResetPhoto(slot.id, e)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ marginTop: '4px', width: '100%' }}>
                      <div className="photo-card-title">{slot.name}</div>
                      <span className="photo-card-status">
                        <CheckCircle2 size={11} strokeWidth={2.5} /> {slot.isCustom ? 'Foto Terlampir' : 'Sample Siap'}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="photo-card-icon">
                      {renderSlotIcon(slot.id)}
                    </div>
                    <div className="photo-card-title">{slot.name}</div>
                    <span className="photo-card-status" style={{ color: '#DC2626', fontWeight: 700, marginBottom: '6px' }}>
                      Wajib Upload Foto
                    </span>
                    <div style={{ display: 'flex', gap: '6px', width: '100%', justifyContent: 'center' }}>
                      <button
                        type="button"
                        onClick={(e) => handleTriggerUpload(slot.id, 'camera', e)}
                        style={{
                          flex: 1,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: '1px solid #4F5B2A',
                          background: '#4F5B2A',
                          color: '#FAF6EE',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <Camera size={12} /> Kamera
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleTriggerUpload(slot.id, 'gallery', e)}
                        style={{
                          flex: 1,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: '1px solid #D8C9A8',
                          background: '#FAF6EE',
                          color: '#231B14',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <ImageIcon size={12} /> Galeri
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <button
          className="cta green"
          style={{ margin: '18px 0 6px', width: '100%', opacity: submitting ? 0.7 : 1 }}
          type="submit"
          disabled={submitting}
        >
          <Send size={16} strokeWidth={2.2} />
          {submitting ? 'Mengirim Realisasi...' : 'Simpan & Kirim Report Realisasi'}
        </button>
      </form>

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

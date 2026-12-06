import React from 'react';
import { User, EventItem, ScreenType } from '../types';
import * as XLSX from 'xlsx';
import { Users, FileSpreadsheet, LogOut, ChevronRight, Smartphone } from 'lucide-react';

interface ProfileScreenProps {
  currentUser: User;
  events?: EventItem[];
  onNavigate: (screen: ScreenType) => void;
  onToast: (msg: string) => void;
  onOpenInstallModal?: () => void;
  isPwaInstalled?: boolean;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  currentUser,
  events = [],
  onNavigate,
  onToast,
  onOpenInstallModal,
  isPwaInstalled = false
}) => {
  const isPic = currentUser.role === 'pic';
  const sdmNames = (currentUser.sdmList && currentUser.sdmList.length > 0)
    ? currentUser.sdmList
    : [currentUser.name];

  const handleExportExcel = () => {
    const filtered = isPic && currentUser.outletId
      ? events.filter(e => (e.outletId || '').toUpperCase() === currentUser.outletId!.toUpperCase())
      : events;

    if (filtered.length === 0) {
      onToast('Belum ada data aktivasi untuk diekspor');
      return;
    }

    const rows = filtered.map((e, idx) => ({
      No: idx + 1,
      'ID Aktivasi': e.id,
      Outlet: e.outletName,
      'Jenis Aktivasi': e.type,
      'Nama Kegiatan': e.title,
      Lokasi: e.location,
      Tanggal: e.date,
      Waktu: e.time,
      SDM: (e.sdm || []).join(', '),
      Status: e.status === 'completed' ? 'Selesai' : e.status === 'verified' ? 'Terverifikasi' : 'Belum Verifikasi',
      'Target (Box)': e.targetQty,
      'Target Sales (Rp)': e.targetRevenue,
      'Realisasi (Box)': e.realization?.actualQty ?? 0,
      'Actual Sales (Rp)': e.realization?.actualRevenue ?? 0,
      Evaluasi: e.realization?.evaluasi || '-'
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Aktivasi');
    const fileCode = isPic && currentUser.outletId ? currentUser.outletId : 'SemuaOutlet';
    XLSX.writeFile(wb, `Rekap_Aktivasi_${fileCode}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    onToast('File Excel (.xlsx) berhasil diunduh');
  };

  return (
    <section className="screen active" id="s-profil">
      <div className="p-head">
        <div className="userrow">
          <div>
            <b style={{ fontSize: '15px' }}>{currentUser.name}</b>
            <small style={{ display: 'block', opacity: 0.9 }}>
              {isPic
                ? `PIC Outlet${currentUser.outletId ? ` (${currentUser.outletId})` : ''} • ${currentUser.outletName.replace('Amanda Brownies ', '')}`
                : 'Admin / Marketing Area'}
            </small>
          </div>
        </div>
      </div>

      <div className="summary" style={{ textAlign: 'center' }}>
        <div className="big" style={{ fontSize: '15.5px', margin: 0 }}>
          {currentUser.outletName}
        </div>
        <p style={{ fontSize: '12px', color: '#64748B', margin: '6px 0 0', lineHeight: 1.4 }}>
          {isPic ? (
            <>Akun aktif untuk pengelolaan aktivasi &amp; realisasi <b>{currentUser.outletName}</b>.</>
          ) : (
            <>Akun aktif <b>Admin Marketing Area</b> untuk pengawasan seluruh cabang outlet.</>
          )}
        </p>
      </div>

      <div style={{ height: '14px' }}></div>

      <button className="listitem" onClick={() => onToast(`Tim SDM: ${sdmNames.join(', ')}`)}>
        <span className="gic"><Users size={18} strokeWidth={2} /></span>
        <span style={{ flex: 1 }}>
          <b>Tim &amp; SDM Bertugas</b>
          <span>{sdmNames.join(', ')}</span>
        </span>
        <ChevronRight size={16} color="#94A3B8" />
      </button>

      <button className="listitem" onClick={handleExportExcel}>
        <span className="gic"><FileSpreadsheet size={18} strokeWidth={2} /></span>
        <span style={{ flex: 1 }}>
          <b>Unduh Rekap Excel (.xlsx)</b>
          <span>Ekspor data aktivasi &amp; realisasi</span>
        </span>
        <ChevronRight size={16} color="#94A3B8" />
      </button>

      {onOpenInstallModal && !isPwaInstalled && (
        <button className="listitem" onClick={onOpenInstallModal}>
          <span className="gic"><Smartphone size={18} strokeWidth={2} /></span>
          <span style={{ flex: 1 }}>
            <b>Pasang Aplikasi di HP</b>
            <span>Tambahkan ke layar utama Android / iOS</span>
          </span>
          <ChevronRight size={16} color="#94A3B8" />
        </button>
      )}

      <button className="listitem" onClick={() => onNavigate('s-login')} style={{ color: '#E11D48' }}>
        <span className="gic" style={{ background: '#FFF1F2', color: '#E11D48' }}>
          <LogOut size={18} strokeWidth={2} />
        </span>
        <span style={{ flex: 1 }}>
          <b style={{ color: '#E11D48' }}>Keluar</b>
          <span>Akhiri sesi akun saat ini</span>
        </span>
        <ChevronRight size={16} color="#FDA4AF" />
      </button>
    </section>
  );
};

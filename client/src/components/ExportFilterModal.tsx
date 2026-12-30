import React, { useState, useMemo, useEffect } from 'react';
import { User, EventItem, ActivationType } from '../types';
import { formatRupiah, fetchActivationTypes, fetchUsers } from '../api';
import { isSupabaseConfigured } from '../supabase';
import * as XLSX from 'xlsx';
import { FileSpreadsheet, X, Download, Filter, CheckCircle2, Store, Calendar, Layers, Check } from 'lucide-react';

interface ExportFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: EventItem[];
  currentUser: User;
  onToast: (msg: string) => void;
  defaultOutletId?: string;
  defaultStatus?: string;
  defaultType?: string;
}

export const ExportFilterModal: React.FC<ExportFilterModalProps> = ({
  isOpen,
  onClose,
  events,
  currentUser,
  onToast,
  defaultOutletId = 'all',
  defaultStatus = 'all',
  defaultType = 'all'
}) => {
  const isPic = currentUser.role === 'pic';

  const [outletId, setOutletId] = useState<string>(isPic ? (currentUser.outletId || 'BPP') : defaultOutletId);
  const [status, setStatus] = useState<string>(defaultStatus);
  const [type, setType] = useState<string>(defaultType);
  const [month, setMonth] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [includeSummary, setIncludeSummary] = useState<boolean>(true);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [activationTypes, setActivationTypes] = useState<ActivationType[]>([]);

  useEffect(() => {
    if (isOpen) {
      fetchActivationTypes().then(setActivationTypes);
    }
  }, [isOpen]);

  // List of distinct outlets from events
  const outlets = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    map.set('BPP', { code: 'BPP', name: 'Balikpapan' });
    map.set('SMR', { code: 'SMR', name: 'Samarinda' });
    map.set('TJG', { code: 'TJG', name: 'Tanjung' });
    map.set('BJB', { code: 'BJB', name: 'Banjarbaru' });
    map.set('BTG', { code: 'BTG', name: 'Bontang' });
    map.set('BJM', { code: 'BJM', name: 'Banjarmasin' });
    map.set('TRK', { code: 'TRK', name: 'Tarakan' });
    events.forEach(e => {
      if (e.outletId && !map.has(e.outletId)) {
        map.set(e.outletId, { code: e.outletId, name: e.outletName.replace('Amanda Brownies ', '') });
      }
    });
    return Array.from(map.values());
  }, [events]);

  // Distinct months dynamically computed from events
  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    events.forEach(e => {
      if (e.date && e.date.length >= 7) {
        set.add(e.date.slice(0, 7));
      }
    });
    return Array.from(set).sort().reverse().map(ym => {
      const [y, m] = ym.split('-');
      const d = new Date(Number(y), Number(m) - 1, 1);
      const label = isNaN(d.getTime()) ? ym : d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
      return { value: ym, label };
    });
  }, [events]);

  // Preview matching events
  const matchingEvents = useMemo(() => {
    return events.filter(e => {
      if (isPic && e.outletId !== currentUser.outletId) return false;
      if (!isPic && outletId !== 'all' && e.outletId !== outletId) return false;

      if (status === 'completed' && e.status !== 'completed' && e.status !== 'verified') return false;
      if (status === 'verified' && e.status !== 'verified') return false;
      if (status === 'planned' && e.status !== 'planned') return false;
      if (status === 'constraint' && !e.realization?.hasConstraint) return false;

      if (type !== 'all' && (e.type || '').toLowerCase() !== type.toLowerCase()) return false;
      if (month !== 'all' && !e.date?.startsWith(month)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchId = e.id.toLowerCase().includes(q);
        const matchTitle = e.title.toLowerCase().includes(q);
        const matchLocation = e.location.toLowerCase().includes(q);
        const matchSdm = (e.sdm || []).some(s => s.toLowerCase().includes(q));
        if (!matchId && !matchTitle && !matchLocation && !matchSdm) return false;
      }

      return true;
    });
  }, [events, isPic, currentUser.outletId, outletId, status, type, month, search]);

  // Totals for matching events
  const previewTotals = useMemo(() => {
    let targetRev = 0;
    let actualRev = 0;
    let targetBox = 0;
    let actualBox = 0;
    let completedCount = 0;

    matchingEvents.forEach(e => {
      targetRev += e.targetRevenue || 0;
      targetBox += e.targetQty || 0;
      if (e.realization) {
        completedCount++;
        actualRev += e.realization.actualRevenue || 0;
        actualBox += e.realization.actualQty || 0;
      }
    });

    return { targetRev, actualRev, targetBox, actualBox, completedCount };
  }, [matchingEvents]);

  if (!isOpen) return null;

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const params = new URLSearchParams();
      params.set('auth', currentUser.username);
      params.set('user', currentUser.username);
      if (outletId && outletId !== 'all') params.set('outletId', outletId);
      if (status && status !== 'all') params.set('status', status);
      if (type && type !== 'all') params.set('type', type);
      if (month && month !== 'all') params.set('month', month);
      if (search.trim()) params.set('search', search.trim());
      params.set('includeSummary', includeSummary ? 'true' : 'false');

      const downloadUrl = `/api/export/excel?${params.toString()}`;

      let downloaded = false;
      if (!isSupabaseConfigured()) {
        try {
          const res = await fetch(downloadUrl, {
            headers: {
              'x-user': currentUser.username
            }
          });

          const contentType = (res.headers.get('Content-Type') || '').toLowerCase();
          const isExcelResponse =
            contentType.includes('spreadsheetml') ||
            contentType.includes('application/vnd.ms-excel') ||
            contentType.includes('application/octet-stream');

          if (res.ok && isExcelResponse) {
            let filename = `Laporan_Aktivasi_${outletId !== 'all' ? outletId : 'SemuaCabang'}_${status !== 'all' ? status : 'Semua'}_${Date.now()}.xlsx`;
            const disposition = res.headers.get('Content-Disposition');
            if (disposition && disposition.includes('filename="')) {
              const matches = disposition.match(/filename="([^"]+)"/);
              if (matches && matches[1]) {
                filename = matches[1];
              }
            }

            const blob = await res.blob();
            const headerBytes = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
            const isZipXlsx = headerBytes[0] === 0x50 && headerBytes[1] === 0x4b; // "PK"
            if (isZipXlsx) {
              const blobUrl = window.URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = blobUrl;
              link.download = filename;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              window.URL.revokeObjectURL(blobUrl);
              downloaded = true;
            }
          }
        } catch (e) {
          console.warn('Backend export unavailable, generating in browser with SheetJS...');
        }
      }

      // If backend was unavailable (e.g. static Cloudflare Pages hosting), generate XLSX directly in browser!
      if (!downloaded) {
        const rows = matchingEvents.map(e => ({
          'ID Aktivasi': e.id,
          'Kode Outlet': e.outletId,
          'Nama Outlet': e.outletName,
          'Jenis Aktivasi': e.type,
          'Nama Kegiatan': e.title,
          'Lokasi Venue': e.location,
          'Tanggal Pelaksanaan': e.date,
          'Jam Kegiatan': e.time,
          'SDM Bertugas': (e.realization ? e.realization.sdm : e.sdm || []).join(', '),
          'Target Qty (Box)': e.targetQty,
          'Target Sales (Rp)': e.targetRevenue,
          'Realisasi Qty (Box)': e.realization ? e.realization.actualQty : '-',
          'Actual Sales (Rp)': e.realization ? e.realization.actualRevenue : '-',
          'Pencapaian (%)': e.realization && e.targetRevenue > 0 ? Math.round((e.realization.actualRevenue / e.targetRevenue) * 100) + '%' : '-',
          'Status Kegiatan': e.status === 'verified' ? 'Terverifikasi Area' : (e.status === 'completed' ? 'Sudah Realisasi' : 'Menunggu Pelaksanaan'),
          'Ada Kendala Cuaca/Lapangan': e.realization && e.realization.hasConstraint ? 'Ya, Ada Kendala' : 'Tidak',
          'Catatan Evaluasi / Kendala': e.realization ? e.realization.evaluasi : (e.notes || 'Belum dilaksanakan'),
          'Bukti 4 Foto Terlampir': e.realization ? 'Lengkap (4 Foto)' : 'Belum Ada'
        }));

        const wb = XLSX.utils.book_new();
        const ws1 = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ 'Keterangan': 'Tidak ada data kegiatan yang cocok dengan kriteria filter' }]);
        XLSX.utils.book_append_sheet(wb, ws1, 'Laporan Aktivasi');

        if ((currentUser.role === 'admin' || currentUser.role === 'viewer') && includeSummary) {
          const allUsers = await fetchUsers();
          let summaryUsers = allUsers.filter(u => u.role === 'pic');
          if (outletId && outletId !== 'all') {
            summaryUsers = summaryUsers.filter(u => (u.outletId || '').toUpperCase() === outletId.toUpperCase());
          }
          const summaryRows = summaryUsers.map(u => {
            const oEvents = matchingEvents.filter(e => (e.outletId || '').toUpperCase() === (u.outletId || '').toUpperCase());
            const done = oEvents.filter(e => e.realization || e.status === 'completed');
            const totalRev = done.reduce((sum, e) => sum + (e.realization ? (e.realization.actualRevenue || 0) : 0), 0);
            const totalBox = done.reduce((sum, e) => sum + (e.realization ? (e.realization.actualQty || 0) : 0), 0);
            const targetRev = u.targetMonthlyRevenue || 0;
            return {
              'Kode Cabang': u.outletId,
              'Nama Outlet': u.outletName,
              'Total Event Sesuai Filter': oEvents.length,
              'Event Selesai': done.length,
              'Event Rencana': oEvents.length - done.length,
              'Target Sales Bulanan (Rp)': targetRev,
              'Actual Sales Terfilter (Rp)': totalRev,
              'Realisasi Box Terfilter': totalBox,
              'Ketercapaian Sales (%)': targetRev > 0 ? Math.round((totalRev / targetRev) * 100) + '%' : '0%'
            };
          });
          const ws2 = XLSX.utils.json_to_sheet(summaryRows.length > 0 ? summaryRows : [{ 'Keterangan': 'Tidak ada ringkasan' }]);
          XLSX.utils.book_append_sheet(wb, ws2, 'Ringkasan Outlet');
        }

        const outletLabel = outletId && outletId !== 'all' ? outletId : 'SemuaCabang';
        const statusLabel = status && status !== 'all' ? `_${status}` : '';
        const clientFilename = `Laporan_Aktivasi_Sales_${outletLabel}${statusLabel}_${Date.now()}.xlsx`;
        XLSX.writeFile(wb, clientFilename);
      }

      onToast(`Berhasil mengunduh Excel: ${matchingEvents.length} event sesuai filter.`);
      onClose();
    } catch (err) {
      console.error('Download error:', err);
      onToast('Gagal mengunduh Excel');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#161C08]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-[#D8C9A8] overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-[#161C08] text-white p-5 flex items-center justify-between border-b border-[#353E1B]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4F5B2A] border border-[#B8892D]/40 flex items-center justify-center text-[#FAF6EE] shadow-xs">
              <FileSpreadsheet size={20} className="text-[#B8892D]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#FAF6EE] m-0">
                Ekspor Rekap Laporan Excel (.xlsx)
              </h3>
              <p className="text-[11.5px] text-[#D8C9A8] m-0 mt-0.5">
                Sesuaikan kriteria filter sebelum mengunduh spreadsheet data aktivasi
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-[#D8C9A8] hover:text-[#FAF6EE] flex items-center justify-center transition-all"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body with Form Controls */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs text-[#231B14] bg-white">
          {/* 1. Outlet Selection (Admin only) */}
          {!isPic ? (
            <div>
              <label className="font-bold text-[#625547] block mb-1.5 flex items-center gap-1.5">
                <Store size={14} className="text-[#4F5B2A]" />
                Pilih Cabang Outlet yang Ingin Diekspor
              </label>
              <select
                value={outletId}
                onChange={e => setOutletId(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] font-semibold text-[#231B14] outline-none cursor-pointer focus:border-[#4F5B2A]"
              >
                <option value="all">Semua Cabang (Konsolidasi Seluruh Outlet)</option>
                {outlets.map(o => (
                  <option key={o.code} value={o.code}>
                    {o.name} — Kode: {o.code}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="p-3 bg-[#FAF6EE] rounded-lg border border-[#D8C9A8] flex items-center gap-2 text-xs text-[#4F5B2A]">
              <Store size={16} />
              <span>
                Ekspor dibatasi otomatis untuk cabang Anda: <b>{currentUser.outletName}</b> ({currentUser.outletId}).
              </span>
            </div>
          )}

          {/* 2. Status & Jenis Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Status Filter */}
            <div>
              <label className="font-bold text-[#625547] block mb-1.5 flex items-center gap-1.5">
                <Filter size={14} className="text-[#4F5B2A]" />
                Status Kegiatan
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] font-semibold text-[#231B14] outline-none cursor-pointer focus:border-[#4F5B2A]"
              >
                <option value="all">Semua Status (Selesai &amp; Rencana)</option>
                <option value="completed">Hanya Sudah Realisasi (Lengkap)</option>
                <option value="verified">Hanya Terverifikasi Area</option>
                <option value="planned">Hanya Menunggu Jadwal (Rencana)</option>
                <option value="constraint">Hanya Event dengan Kendala</option>
              </select>
            </div>

            {/* Jenis Aktivasi Filter */}
            <div>
              <label className="font-bold text-[#625547] block mb-1.5 flex items-center gap-1.5">
                <Layers size={14} className="text-[#4F5B2A]" />
                Jenis Aktivasi
              </label>
              <select
                value={type}
                onChange={e => setType(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] font-semibold text-[#231B14] outline-none cursor-pointer focus:border-[#4F5B2A]"
              >
                <option value="all">Semua Jenis Aktivasi</option>
                {activationTypes.length > 0 ? (
                  activationTypes.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="POP UP STORE REGULER">POP UP STORE REGULER</option>
                    <option value="MOBILE STORE">MOBILE STORE</option>
                    <option value="POP UP STORE CONCERT">POP UP STORE CONCERT</option>
                    <option value="GOES TO SCHOOL PERIODE 1">GOES TO SCHOOL PERIODE 1</option>
                    <option value="GOES TO SCHOOL PERIODE 2">GOES TO SCHOOL PERIODE 2</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* 3. Periode Bulan & Kata Kunci */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Bulan Pelaksanaan */}
            <div>
              <label className="font-bold text-[#625547] block mb-1.5 flex items-center gap-1.5">
                <Calendar size={14} className="text-[#4F5B2A]" />
                Periode Bulan
              </label>
              <select
                value={month}
                onChange={e => setMonth(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] font-semibold text-[#231B14] outline-none cursor-pointer focus:border-[#4F5B2A]"
              >
                <option value="all">Semua Periode</option>
                {monthOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Kata Kunci Spesifik */}
            <div>
              <label className="font-bold text-[#625547] block mb-1.5">
                Cari Kata Kunci (Opsional)
              </label>
              <input
                type="text"
                placeholder="cth: Plaza, Yosda, Nabila..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] text-[#231B14] outline-none"
              />
            </div>
          </div>

          {/* 4. Opsi Sheet Ringkasan (Admin only) */}
          {!isPic && (
            <div className="p-3 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
              <label className="flex items-center gap-2.5 cursor-pointer font-semibold text-[#231B14] select-none">
                <input
                  type="checkbox"
                  checked={includeSummary}
                  onChange={e => setIncludeSummary(e.target.checked)}
                  className="w-4 h-4 rounded text-[#4F5B2A] focus:ring-[#4F5B2A]"
                />
                <span>Sertakan sheet <b>"Ringkasan Outlet"</b> (Performa Target vs Realisasi per Cabang)</span>
              </label>
            </div>
          )}

          {/* 5. Live Estimated Preview Card */}
          <div className="bg-[#F4ECDF] border border-[#D8C9A8] rounded-xl p-4 text-[#231B14]">
            <div className="flex items-center justify-between font-bold text-xs mb-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={16} className="text-[#4F5B2A]" />
                Pratinjau Data Terfilter yang Akan Diekspor
              </span>
              <span className="bg-[#4F5B2A] text-[#FAF6EE] text-[11px] px-2 py-0.5 rounded-full font-bold">
                {matchingEvents.length} Event
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-left mt-3 pt-3 border-t border-[#D8C9A8]">
              <div>
                <span className="text-[10.5px] text-[#625547] block">Realisasi Selesai</span>
                <b className="text-xs font-bold text-[#231B14]">{previewTotals.completedCount} event</b>
              </div>
              <div>
                <span className="text-[10.5px] text-[#625547] block">Total Omset Realisasi</span>
                <b className="text-xs font-bold text-[#4F5B2A]">{formatRupiah(previewTotals.actualRev)}</b>
              </div>
              <div>
                <span className="text-[10.5px] text-[#625547] block">Volume Penjualan</span>
                <b className="text-xs font-bold text-[#B8892D]">{previewTotals.actualBox} Box</b>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="bg-[#FAF6EE] px-6 py-4 border-t border-[#D8C9A8] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D8C9A8] text-[#231B14] font-semibold hover:bg-white transition-all text-xs"
          >
            Batal
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={matchingEvents.length === 0}
            className="px-4 py-2 rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#B8892D]/40 font-bold transition-all shadow-sm flex items-center gap-1.5 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={15} />
            <span>Unduh File Excel ({matchingEvents.length} Event)</span>
          </button>
        </div>
      </div>
    </div>
  );
};

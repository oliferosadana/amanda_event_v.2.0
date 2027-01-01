import React, { useState, useEffect, useMemo } from 'react';
import { User, YearTarget, SemesterTarget, MonthTarget } from '../types';
import { formatRupiah, generateDefaultYearlyTarget, MONTH_NAMES, updateUser } from '../api';
import { 
  Target, 
  X, 
  Calendar, 
  Store, 
  TrendingUp, 
  Save, 
  Sparkles, 
  Split, 
  CheckCircle2, 
  Info,
  DollarSign,
  PackageCheck
} from 'lucide-react';

interface SemesterTargetModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  users: User[];
  initialOutletUsername?: string;
  onToast: (msg: string) => void;
  onSaved: () => void;
}

export const SemesterTargetModal: React.FC<SemesterTargetModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  users,
  initialOutletUsername,
  onToast,
  onSaved
}) => {
  const picUsers = useMemo(() => users.filter(u => u.role === 'pic'), [users]);
  const [selectedUsername, setSelectedUsername] = useState<string>(() => {
    return initialOutletUsername || (picUsers[0]?.username || '');
  });

  const currentYear = new Date().getFullYear();
  const currentSemester: 1 | 2 = new Date().getMonth() + 1 <= 6 ? 1 : 2;
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [activeSemester, setActiveSemester] = useState<1 | 2>(currentSemester);
  const [saving, setSaving] = useState<boolean>(false);

  // Quick Distribute inputs
  const [quickSemesterRev, setQuickSemesterRev] = useState<string>('');
  const [quickSemesterBox, setQuickSemesterBox] = useState<number>(0);

  // Selected Outlet User
  const selectedUser = useMemo(() => {
    return picUsers.find(u => u.username === selectedUsername) || picUsers[0] || null;
  }, [picUsers, selectedUsername]);

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    const minYear = Math.min(2025, currentYear);
    const maxYear = currentYear + 3;
    for (let y = minYear; y <= maxYear; y++) set.add(y);
    if (selectedUser?.yearlyTargets) {
      Object.keys(selectedUser.yearlyTargets).forEach(k => {
        const n = Number(k);
        if (!isNaN(n) && n > 2000) set.add(n);
      });
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [currentYear, selectedUser]);

  // Working copy of YearTarget
  const [yearTargetData, setYearTargetData] = useState<YearTarget>(() => {
    return generateDefaultYearlyTarget(currentYear);
  });

  // When selected user or year changes, sync working copy
  useEffect(() => {
    if (!selectedUser) return;
    const yearKey = String(selectedYear);
    const existing = selectedUser.yearlyTargets?.[yearKey];

    if (existing) {
      setYearTargetData(JSON.parse(JSON.stringify(existing)));
    } else {
      const def = generateDefaultYearlyTarget(
        selectedYear, 
        selectedUser.targetMonthlyRevenue || 10800000, 
        selectedUser.targetMonthlyBox || 200
      );
      setYearTargetData(def);
    }
  }, [selectedUser, selectedYear]);

  // Current active semester target
  const currentSemesterTarget: SemesterTarget = useMemo(() => {
    return activeSemester === 1 ? yearTargetData.s1 : yearTargetData.s2;
  }, [yearTargetData, activeSemester]);

  // Real-time totals for active semester
  const semesterTotals = useMemo(() => {
    const months = currentSemesterTarget.months || [];
    const totalRev = months.reduce((sum, m) => sum + (Number(m.targetRevenue) || 0), 0);
    const totalBox = months.reduce((sum, m) => sum + (Number(m.targetBox) || 0), 0);
    return { totalRev, totalBox };
  }, [currentSemesterTarget]);

  // Handle month change
  const handleMonthChange = (monthNum: number, field: 'targetRevenue' | 'targetBox', rawValue: string) => {
    const semKey = activeSemester === 1 ? 's1' : 's2';
    const numValue = field === 'targetRevenue' 
      ? parseInt(rawValue.replace(/[^0-9]/g, ''), 10) || 0 
      : parseInt(rawValue, 10) || 0;

    setYearTargetData(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as YearTarget;
      const targetSem = next[semKey];
      const mIdx = targetSem.months.findIndex(m => m.month === monthNum);
      if (mIdx !== -1) {
        targetSem.months[mIdx][field] = numValue;
      }
      // Re-sum semester totals
      targetSem.targetRevenue = targetSem.months.reduce((s, m) => s + (Number(m.targetRevenue) || 0), 0);
      targetSem.targetBox = targetSem.months.reduce((s, m) => s + (Number(m.targetBox) || 0), 0);
      return next;
    });
  };

  // Quick Distribute semester evenly across 6 months
  const handleQuickDistribute = () => {
    const revNum = parseInt(quickSemesterRev.replace(/[^0-9]/g, ''), 10);
    const boxNum = Number(quickSemesterBox);

    if (!revNum && !boxNum) {
      onToast('Masukkan nilai target sales atau box semester terlebih dahulu');
      return;
    }

    const semKey = activeSemester === 1 ? 's1' : 's2';
    setYearTargetData(prev => {
      const next = JSON.parse(JSON.stringify(prev)) as YearTarget;
      const targetSem = next[semKey];
      
      const revPerMonth = revNum ? Math.round(revNum / 6) : 0;
      const boxPerMonth = boxNum ? Math.round(boxNum / 6) : 0;

      targetSem.months.forEach((m, idx) => {
        if (revNum) {
          // Adjust last month for rounding remainder
          m.targetRevenue = idx === 5 ? (revNum - (revPerMonth * 5)) : revPerMonth;
        }
        if (boxNum) {
          m.targetBox = idx === 5 ? (boxNum - (boxPerMonth * 5)) : boxPerMonth;
        }
      });

      targetSem.targetRevenue = targetSem.months.reduce((s, m) => s + m.targetRevenue, 0);
      targetSem.targetBox = targetSem.months.reduce((s, m) => s + m.targetBox, 0);
      return next;
    });

    onToast(`Target semester berhasil dibagi rata ke 6 bulan di ${currentSemesterTarget.name}`);
    setQuickSemesterRev('');
    setQuickSemesterBox(0);
  };

  // Save changes to backend
  const handleSave = async () => {
    if (!selectedUser) return;
    setSaving(true);

    const yearKey = String(selectedYear);
    const updatedYearlyTargets = {
      ...(selectedUser.yearlyTargets || {}),
      [yearKey]: yearTargetData
    };

    // Determine current active month's target to keep legacy monthly target in sync
    const currentMonth = new Date().getMonth() + 1; // 1 - 12
    const currentYear = new Date().getFullYear();
    let syncMonthlyRev = selectedUser.targetMonthlyRevenue;
    let syncMonthlyBox = selectedUser.targetMonthlyBox;

    if (selectedYear === currentYear) {
      const semKey = currentMonth <= 6 ? 's1' : 's2';
      const mObj = yearTargetData[semKey].months.find(m => m.month === currentMonth);
      if (mObj) {
        syncMonthlyRev = mObj.targetRevenue;
        syncMonthlyBox = mObj.targetBox;
      }
    }

    const payload = {
      yearlyTargets: updatedYearlyTargets,
      targetMonthlyRevenue: syncMonthlyRev,
      targetMonthlyBox: syncMonthlyBox
    };

    const res = await updateUser(currentUser.username, selectedUser.username, payload);
    setSaving(false);

    if (res.success) {
      onToast(`Target 2 Semester untuk ${selectedUser.outletName} berhasil disimpan!`);
      onSaved();
      onClose();
    } else {
      onToast(res.message || 'Gagal menyimpan target outlet');
    }
  };

  if (!isOpen || !selectedUser) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="bg-[#FAF6EE] border border-[#D8C9A8] rounded-2xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 bg-[#161C08] text-[#FAF6EE] flex items-center justify-between border-b border-[#353E1B]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4F5B2A] flex items-center justify-center text-[#FAF6EE] shadow-xs">
              <Target size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm sm:text-base leading-tight">
                  Pengaturan Target 1 Tahun &amp; 2 Semester
                </h3>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#4F5B2A] text-white">
                  Tahun {selectedYear}
                </span>
              </div>
              <p className="text-[11px] text-[#D8C9A8]">
                Tentukan target sales &amp; volume per semester dan per bulan untuk tiap outlet
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#D8C9A8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* MODAL CONTROLS BAR: OUTLET SELECTOR, YEAR & SEMESTER TABS */}
        <div className="bg-[#FAF6EE] border-b border-[#D8C9A8] p-3 sm:p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            {/* Outlet Picker */}
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <Store size={16} className="text-[#4F5B2A] shrink-0" />
              <select
                value={selectedUsername}
                onChange={e => setSelectedUsername(e.target.value)}
                className="w-full text-xs font-bold py-2 px-3 rounded-lg border border-[#D8C9A8] bg-white text-[#231B14] focus:outline-none focus:border-[#4F5B2A] shadow-xs"
              >
                {picUsers.map(u => (
                  <option key={u.username} value={u.username}>
                    {u.outletName} ({u.outletId || 'OUT'}) — PIC: {u.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Year Picker */}
            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-[#D8C9A8] shadow-xs shrink-0">
              <Calendar size={14} className="text-[#4F5B2A] shrink-0" />
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(Number(e.target.value))}
                className="bg-transparent text-xs font-bold text-[#231B14] focus:outline-none cursor-pointer"
                aria-label="Pilih Tahun Target"
              >
                {availableYears.map(y => (
                  <option key={y} value={y}>Tahun {y}</option>
                ))}
              </select>
            </div>
          </div>

          {/* 2 Semester Switcher Tabs */}
          <div className="flex rounded-lg bg-[#EDE4D3] p-1 text-xs font-bold shrink-0">
            <button
              type="button"
              onClick={() => setActiveSemester(1)}
              className={`py-1.5 px-3 rounded-md flex items-center gap-1.5 transition-all ${
                activeSemester === 1 
                  ? 'bg-[#4F5B2A] text-white shadow-xs' 
                  : 'text-[#625547] hover:text-[#231B14]'
              }`}
            >
              <Calendar size={13} />
              <span>Semester 1 (Jan – Jun)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSemester(2)}
              className={`py-1.5 px-3 rounded-md flex items-center gap-1.5 transition-all ${
                activeSemester === 2 
                  ? 'bg-[#4F5B2A] text-white shadow-xs' 
                  : 'text-[#625547] hover:text-[#231B14]'
              }`}
            >
              <Calendar size={13} />
              <span>Semester 2 (Jul – Des)</span>
            </button>
          </div>
        </div>

        {/* MODAL SCROLLABLE CONTENT */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-[#231B14]">
          {/* SEMESTER SUMMARY CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Card 1: Total Omset Semester */}
            <div className="bg-white p-3.5 rounded-xl border border-[#D8C9A8] shadow-xs flex flex-col justify-between">
              <span className="text-[11px] font-bold text-[#625547] uppercase tracking-wider">
                Total Target Sales {currentSemesterTarget.name}
              </span>
              <div className="text-xl font-black text-[#4F5B2A] mt-1">
                {formatRupiah(semesterTotals.totalRev)}
              </div>
              <span className="text-[10.5px] text-[#8C7D6E] mt-1">
                Akumulasi 6 bulan dalam semester
              </span>
            </div>

            {/* Card 2: Total Box Semester */}
            <div className="bg-white p-3.5 rounded-xl border border-[#D8C9A8] shadow-xs flex flex-col justify-between">
              <span className="text-[11px] font-bold text-[#625547] uppercase tracking-wider">
                Total Volume {currentSemesterTarget.name}
              </span>
              <div className="text-xl font-black text-[#231B14] mt-1">
                {semesterTotals.totalBox.toLocaleString('id-ID')} Box
              </div>
              <span className="text-[10.5px] text-[#8C7D6E] mt-1">
                Rata-rata {Math.round(semesterTotals.totalBox / 6)} box / bulan
              </span>
            </div>

            {/* Card 3: Quick Distribute Tool */}
            <div className="bg-[#EDE4D3]/70 p-3 rounded-xl border border-[#D8C9A8] flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#231B14]">
                <Sparkles size={14} className="text-[#B8892D]" />
                <span>Bagi Rata Semester Cepat</span>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                <input
                  type="text"
                  placeholder="Target Sales (Rp)"
                  value={quickSemesterRev}
                  onChange={e => {
                    const num = parseInt(e.target.value.replace(/[^0-9]/g, ''), 10) || 0;
                    setQuickSemesterRev(num ? num.toLocaleString('id-ID') : '');
                  }}
                  className="text-[11px] font-semibold py-1 px-2 rounded border border-[#D8C9A8] bg-white text-[#231B14] outline-none"
                />
                <input
                  type="number"
                  placeholder="Total Box"
                  value={quickSemesterBox || ''}
                  onChange={e => setQuickSemesterBox(Number(e.target.value) || 0)}
                  className="text-[11px] font-semibold py-1 px-2 rounded border border-[#D8C9A8] bg-white text-[#231B14] outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleQuickDistribute}
                className="mt-2 py-1 px-2.5 rounded bg-[#4F5B2A] text-white text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-[#353E1B] transition-all"
              >
                <Split size={12} />
                <span>Bagi Rata ke 6 Bulan</span>
              </button>
            </div>
          </div>

          {/* GRID 6 BULAN DALAM SEMESTER TERPILIH */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#625547] flex items-center gap-1.5 m-0">
                <Calendar size={14} className="text-[#4F5B2A]" />
                <span>Rincian Target Bulanan ({currentSemesterTarget.name})</span>
              </h4>
              <span className="text-[11px] text-[#8C7D6E]">
                Anda dapat mengubah target per bulan sesuai kalender promosi
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {currentSemesterTarget.months.map(m => {
                const monthPctOfSem = semesterTotals.totalRev > 0 
                  ? Math.round((m.targetRevenue / semesterTotals.totalRev) * 100) 
                  : 0;

                return (
                  <div 
                    key={m.month}
                    className="bg-white p-3.5 rounded-xl border border-[#D8C9A8] shadow-xs flex flex-col gap-2 hover:border-[#4F5B2A] transition-all"
                  >
                    <div className="flex items-center justify-between border-b border-[#EDE4D3] pb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-[#F4ECDF] text-[#4F5B2A] font-extrabold text-xs flex items-center justify-center">
                          {m.month}
                        </span>
                        <span className="font-bold text-xs text-[#231B14]">
                          {m.monthName}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAF6EE] text-[#625547] border border-[#D8C9A8]">
                        {monthPctOfSem}% porsi
                      </span>
                    </div>

                    {/* Target Omset Input */}
                    <div>
                      <label className="text-[10.5px] font-bold text-[#625547] block mb-1">
                        Target Sales (Rp)
                      </label>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#8C7D6E]">Rp</span>
                        <input
                          type="text"
                          value={m.targetRevenue.toLocaleString('id-ID')}
                          onChange={e => handleMonthChange(m.month, 'targetRevenue', e.target.value)}
                          className="w-full text-xs font-bold pl-8 pr-2.5 py-1.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] text-[#4F5B2A] outline-none"
                        />
                      </div>
                    </div>

                    {/* Target Volume Box Input */}
                    <div>
                      <label className="text-[10.5px] font-bold text-[#625547] block mb-1">
                        Target Volume Penjualan (Box)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={m.targetBox}
                          onChange={e => handleMonthChange(m.month, 'targetBox', e.target.value)}
                          className="w-full text-xs font-bold px-2.5 py-1.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] text-[#231B14] outline-none"
                        />
                        <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#8C7D6E]">
                          Box
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Visual Percentage Rule Reminder Notice */}
          <div className="p-3 bg-[#EDE4D3]/60 rounded-xl border border-[#D8C9A8] flex items-start gap-2.5 text-xs text-[#625547]">
            <Info size={16} className="text-[#4F5B2A] shrink-0 mt-0.5" />
            <div>
              <b className="text-[#231B14]">Aturan Visual Persentase Outlet:</b>
              <p className="text-[11px] mt-0.5 leading-relaxed">
                Pencapaian penjualan <b>1% s/d 80%</b> akan ditandai dengan bar berwarna <b>Merah</b> pada visual dashboard outlet. Jika berhasil melampaui 80% dan mencapai <b>100%</b>, bar visual otomatis berubah menjadi <b>Hijau</b> sebagai tanda target tercapai.
              </p>
            </div>
          </div>
        </div>

        {/* MODAL FOOTER ACTIONS */}
        <div className="p-3 sm:p-4 bg-[#EDE4D3] border-t border-[#D8C9A8] flex items-center justify-between">
          <div className="text-xs text-[#625547] hidden sm:block">
            Target tersimpan akan langsung tersinkronisasi ke dashboard outlet <b>{selectedUser.outletName}</b>.
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-[#D8C9A8] text-[#231B14] hover:bg-[#FAF6EE] transition-all"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-white border border-[#B8892D]/40 shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Save size={15} />
              <span>{saving ? 'Menyimpan...' : 'Simpan Target Semester & Bulanan'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useMemo, useRef } from 'react';
import { User, EventItem, ScreenType } from '../types';
import { formatRupiah, MONTH_NAMES } from '../api';
import { copySectionAsImage } from '../utils/copySectionImage';
import { 
  BarChart3, 
  Target, 
  TrendingUp, 
  Calendar, 
  Store, 
  ChevronDown, 
  CheckCircle2, 
  AlertTriangle,
  ArrowRight,
  Info,
  Banknote,
  PackageCheck,
  Layers,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';

interface SemesterChartSectionProps {
  users: User[];
  events: EventItem[];
  metricMode: 'revenue' | 'box';
  onNavigate?: (screen: ScreenType, eventId?: string) => void;
  onToast?: (msg: string) => void;
}

export const SemesterChartSection: React.FC<SemesterChartSectionProps> = ({
  users,
  events,
  metricMode,
  onNavigate,
  onToast
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopySemester = async () => {
    setCopying(true);
    const result = await copySectionAsImage(sectionRef.current, `grafik-semester-${selectedYear}`);
    setCopying(false);
    if (result === 'copied') {
      setCopied(true);
      onToast?.('Grafik Kinerja Semester disalin sebagai gambar! Siap di-paste (Ctrl+V).');
      setTimeout(() => setCopied(false), 2000);
    } else if (result === 'downloaded') {
      onToast?.('Browser membatasi clipboard; Grafik Kinerja Semester diunduh sebagai PNG.');
    } else {
      onToast?.('Gagal menyalin Grafik Kinerja Semester.');
    }
  };
  const currentYear = new Date().getFullYear();
  const currentSemester: 1 | 2 = new Date().getMonth() + 1 <= 6 ? 1 : 2;
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedSemester, setSelectedSemester] = useState<1 | 2 | 'all'>(currentSemester);
  const [selectedOutlet, setSelectedOutlet] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'branch' | 'monthly' | 'comparison'>('branch');

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    const minYear = Math.min(2025, currentYear);
    const maxYear = currentYear + 3;
    for (let y = minYear; y <= maxYear; y++) set.add(y);
    events.forEach(e => {
      if (e.date) {
        const y = Number(e.date.split('-')[0]);
        if (!isNaN(y) && y > 2000) set.add(y);
      }
    });
    users.forEach(u => {
      if (u.yearlyTargets) {
        Object.keys(u.yearlyTargets).forEach(k => {
          const y = Number(k);
          if (!isNaN(y) && y > 2000) set.add(y);
        });
      }
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [currentYear, events, users]);

  // Hover Tooltip State
  const [hoveredBar, setHoveredBar] = useState<{
    title: string;
    targetVal: number;
    actualVal: number;
    pct: number;
    subtitle?: string;
  } | null>(null);

  const picUsers = useMemo(() => users.filter(u => u.role === 'pic'), [users]);

  // Distinct outlets
  const outletOptions = useMemo(() => {
    return picUsers.map(u => ({
      code: (u.outletId || 'OUT').toUpperCase(),
      name: u.outletName.replace('Amanda Brownies ', ''),
      fullName: u.outletName,
      user: u
    }));
  }, [picUsers]);

  // Months for active semester:
  // Semester 1: months 1..6
  // Semester 2: months 7..12
  // 'all': months 1..12
  const activeMonths = useMemo(() => {
    if (selectedSemester === 1) return [1, 2, 3, 4, 5, 6];
    if (selectedSemester === 2) return [7, 8, 9, 10, 11, 12];
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }, [selectedSemester]);

  // ====================================================================
  // 1. CALCULATE SEMESTER DATA PER OUTLET
  // ====================================================================
  const outletSemesterStats = useMemo(() => {
    const yearKey = String(selectedYear);

    return outletOptions.map(ot => {
      const u = ot.user;
      const yt = u.yearlyTargets?.[yearKey];

      // Targets: S1 and S2
      let s1TargetRev = 0;
      let s1TargetBox = 0;
      let s2TargetRev = 0;
      let s2TargetBox = 0;

      if (yt) {
        s1TargetRev = yt.s1?.targetRevenue || 0;
        s1TargetBox = yt.s1?.targetBox || 0;
        s2TargetRev = yt.s2?.targetRevenue || 0;
        s2TargetBox = yt.s2?.targetBox || 0;
      } else {
        const defRev = u.targetMonthlyRevenue || 10800000;
        const defBox = u.targetMonthlyBox || 200;
        s1TargetRev = defRev * 6;
        s1TargetBox = defBox * 6;
        s2TargetRev = defRev * 6;
        s2TargetBox = defBox * 6;
      }

      // Filter events belonging to this outlet and selected year
      const otEvents = events.filter(e => {
        const eOt = (e.outletId || '').toUpperCase();
        if (eOt !== ot.code) return false;
        if (!e.date) return false;
        const eYear = parseInt(e.date.slice(0, 4), 10);
        return eYear === selectedYear;
      });

      // Split realization by semester
      let s1ActualRev = 0;
      let s1ActualBox = 0;
      let s1EventCount = 0;
      let s2ActualRev = 0;
      let s2ActualBox = 0;
      let s2EventCount = 0;

      otEvents.forEach(e => {
        const m = parseInt(e.date.slice(5, 7), 10);
        const isDone = e.status === 'completed' || !!e.realization;
        const rev = e.realization?.actualRevenue ?? (isDone ? e.targetRevenue || 0 : 0);
        const box = e.realization?.actualQty ?? (isDone ? e.targetQty || 0 : 0);

        if (m >= 1 && m <= 6) {
          s1EventCount++;
          if (isDone) {
            s1ActualRev += rev;
            s1ActualBox += box;
          }
        } else if (m >= 7 && m <= 12) {
          s2EventCount++;
          if (isDone) {
            s2ActualRev += rev;
            s2ActualBox += box;
          }
        }
      });

      // Determine active values based on selectedSemester
      let activeTargetRev = 0;
      let activeTargetBox = 0;
      let activeActualRev = 0;
      let activeActualBox = 0;
      let activeEventCount = 0;

      if (selectedSemester === 1) {
        activeTargetRev = s1TargetRev;
        activeTargetBox = s1TargetBox;
        activeActualRev = s1ActualRev;
        activeActualBox = s1ActualBox;
        activeEventCount = s1EventCount;
      } else if (selectedSemester === 2) {
        activeTargetRev = s2TargetRev;
        activeTargetBox = s2TargetBox;
        activeActualRev = s2ActualRev;
        activeActualBox = s2ActualBox;
        activeEventCount = s2EventCount;
      } else {
        // 'all' = S1 + S2 (Full Year)
        activeTargetRev = s1TargetRev + s2TargetRev;
        activeTargetBox = s1TargetBox + s2TargetBox;
        activeActualRev = s1ActualRev + s2ActualRev;
        activeActualBox = s1ActualBox + s2ActualBox;
        activeEventCount = s1EventCount + s2EventCount;
      }

      const activeTargetVal = metricMode === 'revenue' ? activeTargetRev : activeTargetBox;
      const activeActualVal = metricMode === 'revenue' ? activeActualRev : activeActualBox;
      const pct = activeTargetVal > 0 ? Math.round((activeActualVal / activeTargetVal) * 100) : 0;

      const s1TargetVal = metricMode === 'revenue' ? s1TargetRev : s1TargetBox;
      const s1ActualVal = metricMode === 'revenue' ? s1ActualRev : s1ActualBox;
      const s1Pct = s1TargetVal > 0 ? Math.round((s1ActualVal / s1TargetVal) * 100) : 0;

      const s2TargetVal = metricMode === 'revenue' ? s2TargetRev : s2TargetBox;
      const s2ActualVal = metricMode === 'revenue' ? s2ActualRev : s2ActualBox;
      const s2Pct = s2TargetVal > 0 ? Math.round((s2ActualVal / s2TargetVal) * 100) : 0;

      return {
        code: ot.code,
        name: ot.name,
        fullName: ot.fullName,
        activeTargetRev,
        activeActualRev,
        activeTargetBox,
        activeActualBox,
        activeTargetVal,
        activeActualVal,
        pct,
        activeEventCount,
        // S1 vs S2 data
        s1TargetVal,
        s1ActualVal,
        s1Pct,
        s1EventCount,
        s2TargetVal,
        s2ActualVal,
        s2Pct,
        s2EventCount
      };
    });
  }, [outletOptions, events, selectedYear, selectedSemester, metricMode]);

  // ====================================================================
  // 2. SEMESTER AGGREGATE KPIS
  // ====================================================================
  const aggregateSemesterKpis = useMemo(() => {
    // If specific outlet is filtered, isolate that outlet
    const filteredList = selectedOutlet === 'all' 
      ? outletSemesterStats 
      : outletSemesterStats.filter(o => o.code === selectedOutlet.toUpperCase());

    let totTarget = 0;
    let totActual = 0;
    let totEvents = 0;

    let totS1Target = 0;
    let totS1Actual = 0;
    let totS2Target = 0;
    let totS2Actual = 0;

    filteredList.forEach(o => {
      totTarget += o.activeTargetVal;
      totActual += o.activeActualVal;
      totEvents += o.activeEventCount;
      totS1Target += o.s1TargetVal;
      totS1Actual += o.s1ActualVal;
      totS2Target += o.s2TargetVal;
      totS2Actual += o.s2ActualVal;
    });

    const pct = totTarget > 0 ? Math.round((totActual / totTarget) * 100) : 0;
    const s1Pct = totS1Target > 0 ? Math.round((totS1Actual / totS1Target) * 100) : 0;
    const s2Pct = totS2Target > 0 ? Math.round((totS2Actual / totS2Target) * 100) : 0;

    // Rule: 1% - 80% Merah (#DC2626), >80% Hijau (#4F5B2A)
    const isAchieved = pct > 80;
    const barColor = isAchieved ? '#4F5B2A' : (pct > 0 ? '#DC2626' : '#94A3B8');

    return {
      totTarget,
      totActual,
      pct,
      isAchieved,
      barColor,
      totEvents,
      totS1Target,
      totS1Actual,
      s1Pct,
      totS2Target,
      totS2Actual,
      s2Pct
    };
  }, [outletSemesterStats, selectedOutlet]);

  // ====================================================================
  // 3. MONTHLY BREAKDOWN FOR THE 6 MONTHS IN SEMESTER
  // ====================================================================
  const monthlyProgressionData = useMemo(() => {
    const yearKey = String(selectedYear);

    return activeMonths.map(monthNum => {
      const monthName = MONTH_NAMES[monthNum - 1];
      const semesterNum = monthNum <= 6 ? 1 : 2;

      let monthTarget = 0;
      let monthActual = 0;
      let eventCount = 0;

      // Filter outlets to aggregate
      const targetUsers = selectedOutlet === 'all'
        ? picUsers
        : picUsers.filter(u => (u.outletId || '').toUpperCase() === selectedOutlet.toUpperCase());

      // Sum target for this month
      targetUsers.forEach(u => {
        const yt = u.yearlyTargets?.[yearKey];
        const sem = semesterNum === 1 ? yt?.s1 : yt?.s2;
        const mt = sem?.months?.find(m => m.month === monthNum);

        if (mt) {
          monthTarget += metricMode === 'revenue' ? mt.targetRevenue : mt.targetBox;
        } else {
          monthTarget += metricMode === 'revenue' 
            ? (u.targetMonthlyRevenue || 10800000) 
            : (u.targetMonthlyBox || 200);
        }
      });

      // Sum actual from events in this month & year
      events.forEach(e => {
        if (!e.date) return;
        const eYear = parseInt(e.date.slice(0, 4), 10);
        const eMonth = parseInt(e.date.slice(5, 7), 10);
        if (eYear !== selectedYear || eMonth !== monthNum) return;

        if (selectedOutlet !== 'all' && (e.outletId || '').toUpperCase() !== selectedOutlet.toUpperCase()) {
          return;
        }

        eventCount++;
        const isDone = e.status === 'completed' || !!e.realization;
        if (isDone) {
          const rev = e.realization?.actualRevenue ?? (e.targetRevenue || 0);
          const box = e.realization?.actualQty ?? (e.targetQty || 0);
          monthActual += metricMode === 'revenue' ? rev : box;
        }
      });

      const pct = monthTarget > 0 ? Math.round((monthActual / monthTarget) * 100) : 0;
      const isDone = pct > 80;
      const color = isDone ? '#4F5B2A' : (pct > 0 ? '#DC2626' : '#94A3B8');

      return {
        monthNum,
        monthName,
        shortName: monthName.slice(0, 3),
        monthTarget,
        monthActual,
        pct,
        isDone,
        color,
        eventCount
      };
    });
  }, [activeMonths, selectedYear, selectedOutlet, picUsers, events, metricMode]);

  // Max scale for charts
  const maxOutletVal = useMemo(() => {
    return Math.max(
      ...outletSemesterStats.map(o => Math.max(o.activeTargetVal, o.activeActualVal)),
      metricMode === 'revenue' ? 20000000 : 400
    );
  }, [outletSemesterStats, metricMode]);

  const maxMonthVal = useMemo(() => {
    return Math.max(
      ...monthlyProgressionData.map(m => Math.max(m.monthTarget, m.monthActual)),
      metricMode === 'revenue' ? 10000000 : 200
    );
  }, [monthlyProgressionData, metricMode]);

  return (
    <section ref={sectionRef} className="bg-white rounded-2xl border border-[#D8C9A8] p-5 md:p-6 shadow-xs flex flex-col gap-5">
      {/* SECTION HEADER & CONTROLS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#D8C9A8]/40 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4F5B2A]"></span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#B8892D] bg-[#F4ECDF] px-2 py-0.5 rounded border border-[#D8C9A8]">
              Target Tahunan 2 Semester
            </span>
            <h3 className="text-sm md:text-base font-bold text-[#231B14] m-0">
              Grafik Kinerja Semester — Analisis Target &amp; Realisasi 6 Bulanan
            </h3>
          </div>
          <p className="text-xs text-[#625547] m-0 mt-1 pl-4.5">
            Monitoring performa aktivasi berbasis semester (Semester 1: Jan–Jun, Semester 2: Jul–Des) dengan aturan warna persentase: <b className="text-[#DC2626]">1%-80% Merah</b> dan <b className="text-[#4F5B2A]">&gt;80% Hijau</b>.
          </p>
        </div>

        {/* Top Control Filters (Tahun & Semester Switcher) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-no-capture="true"
            onClick={handleCopySemester}
            disabled={copying}
            className="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#4F5B2A] border border-[#D8C9A8] flex items-center gap-1.5 transition-all"
            title="Salin grafik ini sebagai gambar untuk di-paste"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copying ? 'Menyalin...' : copied ? 'Tersalin' : 'Salin Grafik'}</span>
          </button>
          {/* Tahun Selector */}
          <div className="flex items-center gap-1.5 bg-[#FAF6EE] px-2.5 py-1.5 rounded-xl border border-[#D8C9A8]">
            <Calendar size={13} className="text-[#625547]" />
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              className="bg-transparent text-xs font-bold text-[#231B14] focus:outline-none cursor-pointer"
            >
              {availableYears.map(y => (
                <option key={y} value={y}>Tahun {y}</option>
              ))}
            </select>
          </div>

          {/* Semester Tabs */}
          <div className="flex items-center p-1 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
            <button
              onClick={() => setSelectedSemester(1)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                selectedSemester === 1
                  ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
                  : 'text-[#625547] hover:text-[#231B14]'
              }`}
            >
              Semester 1 (Jan–Jun)
            </button>
            <button
              onClick={() => setSelectedSemester(2)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                selectedSemester === 2
                  ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
                  : 'text-[#625547] hover:text-[#231B14]'
              }`}
            >
              Semester 2 (Jul–Des)
            </button>
            <button
              onClick={() => setSelectedSemester('all')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                selectedSemester === 'all'
                  ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
                  : 'text-[#625547] hover:text-[#231B14]'
              }`}
            >
              Full Year (S1+S2)
            </button>
          </div>
        </div>
      </div>

      {/* SUB-CONTROLS & KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Card 1: Total Realisasi Semester */}
        <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D8C9A8] flex flex-col justify-between">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547] flex items-center justify-between">
            <span>Actual Sales {selectedSemester === 'all' ? 'Tahunan' : `Semester ${selectedSemester}`}</span>
            <TrendingUp size={15} className="text-[#059669]" />
          </div>
          <div className="text-base md:text-lg font-black text-[#231B14] mt-1">
            {metricMode === 'revenue' 
              ? formatRupiah(aggregateSemesterKpis.totActual) 
              : `${aggregateSemesterKpis.totActual} Box`}
          </div>
          <span className="text-[11px] font-semibold mt-1" style={{ color: aggregateSemesterKpis.barColor }}>
            {aggregateSemesterKpis.pct}% Tercapai
          </span>
        </div>

        {/* Card 2: Target Semester */}
        <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D8C9A8] flex flex-col justify-between">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547] flex items-center justify-between">
            <span>Target Sales {selectedSemester === 'all' ? 'Tahunan' : `Semester ${selectedSemester}`}</span>
            <Target size={15} className="text-[#B8892D]" />
          </div>
          <div className="text-base md:text-lg font-black text-[#231B14] mt-1">
            {metricMode === 'revenue' 
              ? formatRupiah(aggregateSemesterKpis.totTarget) 
              : `${aggregateSemesterKpis.totTarget} Box`}
          </div>
          <span className="text-[11px] text-[#625547] mt-1">
            {selectedOutlet === 'all' ? 'Akumulasi seluruh cabang' : `Cabang ${selectedOutlet}`}
          </span>
        </div>

        {/* Card 3: Status Evaluasi */}
        <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D8C9A8] flex flex-col justify-between">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547] flex items-center justify-between">
            <span>Status Capaian</span>
            {aggregateSemesterKpis.isAchieved ? (
              <CheckCircle2 size={15} className="text-[#4F5B2A]" />
            ) : (
              <AlertTriangle size={15} className="text-[#DC2626]" />
            )}
          </div>
          <div className="mt-1">
            <span 
              className="inline-block text-xs font-bold px-2 py-0.5 rounded-md"
              style={{
                backgroundColor: aggregateSemesterKpis.isAchieved ? '#F4ECDF' : '#FEE2E2',
                color: aggregateSemesterKpis.isAchieved ? '#4F5B2A' : '#DC2626',
                border: `1px solid ${aggregateSemesterKpis.isAchieved ? '#D8C9A8' : '#FECACA'}`
              }}
            >
              {aggregateSemesterKpis.isAchieved ? '✓ Target Tercapai (>80%)' : 'Perlu Peningkatan (≤80%)'}
            </span>
          </div>
          <div className="w-full bg-[#EDE4D3] h-2 rounded-full overflow-hidden mt-2">
            <div 
              className="h-full rounded-full transition-all duration-500"
              style={{ 
                width: `${Math.min(aggregateSemesterKpis.pct, 100)}%`,
                backgroundColor: aggregateSemesterKpis.barColor
              }}
            ></div>
          </div>
        </div>

        {/* Card 4: Filter Cabang Outlet Dropdown */}
        <div className="bg-[#FAF6EE] p-3.5 rounded-xl border border-[#D8C9A8] flex flex-col justify-between">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547]">
            Fokus Cabang Outlet
          </div>
          <div className="relative mt-1">
            <select
              value={selectedOutlet}
              onChange={e => setSelectedOutlet(e.target.value)}
              className="w-full text-xs font-semibold py-1.5 pl-2.5 pr-7 rounded-lg border border-[#D8C9A8] bg-white text-[#231B14] focus:outline-none focus:border-[#4F5B2A] appearance-none cursor-pointer"
            >
              <option value="all">Semua Cabang (Konsolidasi)</option>
              {outletOptions.map(o => (
                <option key={o.code} value={o.code}>{o.code} — {o.name}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#625547] pointer-events-none" />
          </div>
          <span className="text-[10px] text-[#625547] mt-1">
            Total {aggregateSemesterKpis.totEvents} event terdaftar
          </span>
        </div>
      </div>

      {/* VIEW SWITCHER TABS: [ Performa per Cabang ] [ Tren 6 Bulan ] [ Komparasi S1 vs S2 ] */}
      <div className="flex items-center justify-between gap-2 border-b border-[#D8C9A8]/40 pb-2 flex-wrap">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode('branch')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === 'branch'
                ? 'bg-[#4F5B2A] text-[#FAF6EE]'
                : 'bg-[#FAF6EE] text-[#625547] hover:text-[#231B14] border border-[#D8C9A8]'
            }`}
          >
            <Store size={13} />
            <span>Komparasi Antar Cabang</span>
          </button>
          <button
            onClick={() => setViewMode('monthly')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === 'monthly'
                ? 'bg-[#4F5B2A] text-[#FAF6EE]'
                : 'bg-[#FAF6EE] text-[#625547] hover:text-[#231B14] border border-[#D8C9A8]'
            }`}
          >
            <Calendar size={13} />
            <span>Progres 6 Bulan ({selectedSemester === 1 ? 'Jan–Jun' : 'Jul–Des'})</span>
          </button>
          <button
            onClick={() => setViewMode('comparison')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === 'comparison'
                ? 'bg-[#4F5B2A] text-[#FAF6EE]'
                : 'bg-[#FAF6EE] text-[#625547] hover:text-[#231B14] border border-[#D8C9A8]'
            }`}
          >
            <Layers size={13} />
            <span>Perbandingan S1 vs S2</span>
          </button>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#4F5B2A]"></span>
            <span className="text-[#231B14] text-[11px]">Realisasi &gt;80%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#DC2626]"></span>
            <span className="text-[#231B14] text-[11px]">Realisasi ≤80%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#D8C9A8] border border-[#B8892D]"></span>
            <span className="text-[#625547] text-[11px]">Target Semester</span>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* VIEW 1: KOMPARASI ANTAR CABANG OUTLET PADA SEMESTER TERPILIH */}
      {/* ==================================================================== */}
      {viewMode === 'branch' && (
        <div className="relative bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] overflow-hidden">
          <div className="text-[11px] font-bold text-[#625547] uppercase tracking-wider mb-2 flex justify-between items-center">
            <span>
              Capaian {selectedSemester === 'all' ? 'Tahun Penuh' : `Semester ${selectedSemester}`} per Cabang ({outletSemesterStats.length} Outlet)
            </span>
            <span className="text-[#4F5B2A] font-semibold">
              {metricMode === 'revenue' ? 'Nominal Sales (IDR)' : 'Volume (Box Terjual)'}
            </span>
          </div>

          {/* SVG/CSS Bar Chart per Outlet */}
          <div className="w-full overflow-x-auto scrollbar-none py-2">
            <div className="min-w-[620px]">
              <div className="flex items-end justify-around gap-3 h-64 pt-6 pb-2 border-b border-[#D8C9A8]">
                {outletSemesterStats.map((item, idx) => {
                  const targetH = Math.max(Math.round((item.activeTargetVal / maxOutletVal) * 180), 8);
                  const actualH = Math.max(Math.round((item.activeActualVal / maxOutletVal) * 180), item.activeActualVal > 0 ? 8 : 2);
                  const isAchieved = item.pct > 80;
                  const barBg = isAchieved ? '#4F5B2A' : (item.pct > 0 ? '#DC2626' : '#94A3B8');

                  return (
                    <div 
                      key={idx}
                      className="flex-1 flex flex-col items-center gap-1.5 group cursor-pointer"
                      onMouseEnter={() => setHoveredBar({
                        title: `Amanda Brownies ${item.name} (${item.code})`,
                        targetVal: item.activeTargetVal,
                        actualVal: item.activeActualVal,
                        pct: item.pct,
                        subtitle: `Semester ${selectedSemester === 'all' ? '1 + 2' : selectedSemester} (${selectedYear}) • ${item.activeEventCount} event tercatat`
                      })}
                      onMouseLeave={() => setHoveredBar(null)}
                    >
                      {/* Percentage Badge */}
                      <span 
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded transition-all"
                        style={{
                          backgroundColor: isAchieved ? '#ECFDF5' : (item.pct > 0 ? '#FEF2F2' : '#EDE4D3'),
                          color: isAchieved ? '#047857' : (item.pct > 0 ? '#DC2626' : '#625547'),
                          border: `1px solid ${isAchieved ? '#A7F3D0' : (item.pct > 0 ? '#FECACA' : '#D8C9A8')}`
                        }}
                      >
                        {item.pct}%
                      </span>

                      {/* Dual Bars Container */}
                      <div className="flex items-end gap-1.5 h-48 w-full max-w-[64px] justify-center">
                        {/* Actual Bar (Dynamic color based on <=80% vs >80%) */}
                        <div 
                          className="w-1/2 rounded-t-md transition-all duration-300 relative shadow-xs"
                          style={{ 
                            height: `${actualH}px`,
                            backgroundColor: barBg
                          }}
                        >
                        </div>
                        {/* Target Bar */}
                        <div 
                          className="w-1/2 rounded-t-md bg-[#D8C9A8] border border-[#B8892D]/70 group-hover:bg-[#C9B995] transition-all duration-300 relative"
                          style={{ height: `${targetH}px` }}
                        >
                        </div>
                      </div>

                      {/* Outlet Label */}
                      <div className="text-center mt-1">
                        <div className="text-[11px] font-bold text-[#231B14]">{item.code}</div>
                        <div className="text-[9.5px] text-[#625547] truncate max-w-[75px]">{item.name}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hover Tooltip Popup */}
          {hoveredBar && (
            <div className="absolute top-3 right-4 bg-[#161C08] text-[#FAF6EE] p-3 rounded-lg text-xs shadow-lg border border-[#D8C9A8]/30 max-w-xs z-10 animate-fadeIn">
              <div className="font-bold text-[#FAF6EE]">{hoveredBar.title}</div>
              <div className="text-[11px] text-[#D8C9A8] mt-0.5">{hoveredBar.subtitle}</div>
              <div className="mt-2 flex flex-col gap-0.5 text-[11px]">
                <div>Realisasi: <b className="text-[#FAF6EE]">{metricMode === 'revenue' ? formatRupiah(hoveredBar.actualVal) : `${hoveredBar.actualVal} Box`}</b></div>
                <div>Target Semester: <b className="text-[#D8C9A8]">{metricMode === 'revenue' ? formatRupiah(hoveredBar.targetVal) : `${hoveredBar.targetVal} Box`}</b></div>
                <div>
                  Pencapaian: <b style={{ color: hoveredBar.pct > 80 ? '#34D399' : '#F87171' }}>{hoveredBar.pct}%</b>
                  <span className="text-[10px] ml-1.5 opacity-80">
                    {hoveredBar.pct > 80 ? '(Target Tercapai)' : '(Di Bawah Target ≤80%)'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 2: PROGRES 6 BULAN DI DALAM SEMESTER TERPILIH */}
      {/* ==================================================================== */}
      {viewMode === 'monthly' && (
        <div className="relative bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] overflow-hidden">
          <div className="text-[11px] font-bold text-[#625547] uppercase tracking-wider mb-2 flex justify-between items-center">
            <span>
              Progres Bulanan {selectedSemester === 'all' ? '12 Bulan' : `Semester ${selectedSemester} (6 Bulan)`} {selectedOutlet !== 'all' ? `— Outlet ${selectedOutlet}` : '— Seluruh Cabang'}
            </span>
            <span className="text-[#4F5B2A] font-semibold">
              Target Bulanan vs Realisasi Bulanan
            </span>
          </div>

          {/* SVG/CSS Bar Chart per Month */}
          <div className="w-full overflow-x-auto scrollbar-none py-2">
            <div className="min-w-[550px]">
              <div className="flex items-end justify-around gap-4 h-64 pt-6 pb-2 border-b border-[#D8C9A8]">
                {monthlyProgressionData.map((item, idx) => {
                  const targetH = Math.max(Math.round((item.monthTarget / maxMonthVal) * 180), 8);
                  const actualH = Math.max(Math.round((item.monthActual / maxMonthVal) * 180), item.monthActual > 0 ? 8 : 2);
                  const isAchieved = item.pct > 80;
                  const barBg = isAchieved ? '#4F5B2A' : (item.pct > 0 ? '#DC2626' : '#94A3B8');

                  return (
                    <div 
                      key={idx}
                      className="flex-1 flex flex-col items-center gap-1.5 group cursor-pointer"
                      onMouseEnter={() => setHoveredBar({
                        title: `Bulan ${item.monthName} ${selectedYear}`,
                        targetVal: item.monthTarget,
                        actualVal: item.monthActual,
                        pct: item.pct,
                        subtitle: `${selectedOutlet === 'all' ? 'Konsolidasi Seluruh Outlet' : `Outlet ${selectedOutlet}`} • ${item.eventCount} event aktivasi`
                      })}
                      onMouseLeave={() => setHoveredBar(null)}
                    >
                      {/* Percentage Badge */}
                      <span 
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded transition-all"
                        style={{
                          backgroundColor: isAchieved ? '#ECFDF5' : (item.pct > 0 ? '#FEF2F2' : '#EDE4D3'),
                          color: isAchieved ? '#047857' : (item.pct > 0 ? '#DC2626' : '#625547'),
                          border: `1px solid ${isAchieved ? '#A7F3D0' : (item.pct > 0 ? '#FECACA' : '#D8C9A8')}`
                        }}
                      >
                        {item.pct}%
                      </span>

                      {/* Dual Bars Container */}
                      <div className="flex items-end gap-1.5 h-48 w-full max-w-[56px] justify-center">
                        {/* Actual Bar */}
                        <div 
                          className="w-1/2 rounded-t-md transition-all duration-300 relative shadow-xs"
                          style={{ 
                            height: `${actualH}px`,
                            backgroundColor: barBg
                          }}
                        >
                        </div>
                        {/* Target Bar */}
                        <div 
                          className="w-1/2 rounded-t-md bg-[#D8C9A8] border border-[#B8892D]/70 group-hover:bg-[#C9B995] transition-all duration-300 relative"
                          style={{ height: `${targetH}px` }}
                        >
                        </div>
                      </div>

                      {/* Month Label */}
                      <div className="text-center mt-1">
                        <div className="text-[11px] font-bold text-[#231B14]">{item.shortName}</div>
                        <div className="text-[9px] text-[#625547]">Bln {item.monthNum}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hover Tooltip Popup */}
          {hoveredBar && (
            <div className="absolute top-3 right-4 bg-[#161C08] text-[#FAF6EE] p-3 rounded-lg text-xs shadow-lg border border-[#D8C9A8]/30 max-w-xs z-10 animate-fadeIn">
              <div className="font-bold text-[#FAF6EE]">{hoveredBar.title}</div>
              <div className="text-[11px] text-[#D8C9A8] mt-0.5">{hoveredBar.subtitle}</div>
              <div className="mt-2 flex flex-col gap-0.5 text-[11px]">
                <div>Realisasi: <b className="text-[#FAF6EE]">{metricMode === 'revenue' ? formatRupiah(hoveredBar.actualVal) : `${hoveredBar.actualVal} Box`}</b></div>
                <div>Target Bulan: <b className="text-[#D8C9A8]">{metricMode === 'revenue' ? formatRupiah(hoveredBar.targetVal) : `${hoveredBar.targetVal} Box`}</b></div>
                <div>
                  Pencapaian: <b style={{ color: hoveredBar.pct > 80 ? '#34D399' : '#F87171' }}>{hoveredBar.pct}%</b>
                  <span className="text-[10px] ml-1.5 opacity-80">
                    {hoveredBar.pct > 80 ? '(Target Tercapai)' : '(Di Bawah Target ≤80%)'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 3: HEAD-TO-HEAD PERBANDINGAN SEMESTER 1 VS SEMESTER 2 */}
      {/* ==================================================================== */}
      {viewMode === 'comparison' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Semester 1 Summary Box */}
          <div className="bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-[#D8C9A8]/50">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#4F5B2A]"></span>
                  <span className="font-bold text-sm text-[#231B14]">Semester 1 (Januari – Juni)</span>
                </div>
                <span 
                  className="text-xs font-bold px-2 py-0.5 rounded"
                  style={{
                    backgroundColor: aggregateSemesterKpis.s1Pct > 80 ? '#ECFDF5' : '#FEF2F2',
                    color: aggregateSemesterKpis.s1Pct > 80 ? '#047857' : '#DC2626',
                    border: `1px solid ${aggregateSemesterKpis.s1Pct > 80 ? '#A7F3D0' : '#FECACA'}`
                  }}
                >
                  {aggregateSemesterKpis.s1Pct}%
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-[#625547]">Target Semester 1:</span>
                  <b className="text-[#231B14]">
                    {metricMode === 'revenue' ? formatRupiah(aggregateSemesterKpis.totS1Target) : `${aggregateSemesterKpis.totS1Target} Box`}
                  </b>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#625547]">Realisasi Semester 1:</span>
                  <b className="text-[#4F5B2A]">
                    {metricMode === 'revenue' ? formatRupiah(aggregateSemesterKpis.totS1Actual) : `${aggregateSemesterKpis.totS1Actual} Box`}
                  </b>
                </div>
                <div className="w-full bg-[#EDE4D3] h-2.5 rounded-full overflow-hidden mt-1">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${Math.min(aggregateSemesterKpis.s1Pct, 100)}%`,
                      backgroundColor: aggregateSemesterKpis.s1Pct > 80 ? '#4F5B2A' : '#DC2626'
                    }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#D8C9A8]/50 text-[11px] text-[#625547] flex justify-between">
              <span>Status Semester 1:</span>
              <b className={aggregateSemesterKpis.s1Pct > 80 ? 'text-[#4F5B2A]' : 'text-[#DC2626]'}>
                {aggregateSemesterKpis.s1Pct > 80 ? '✓ Selesai & Tercapai' : 'Evaluasi Diperlukan (≤80%)'}
              </b>
            </div>
          </div>

          {/* Semester 2 Summary Box */}
          <div className="bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-[#D8C9A8]/50">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B8892D]"></span>
                  <span className="font-bold text-sm text-[#231B14]">Semester 2 (Juli – Desember)</span>
                </div>
                <span 
                  className="text-xs font-bold px-2 py-0.5 rounded"
                  style={{
                    backgroundColor: aggregateSemesterKpis.s2Pct > 80 ? '#ECFDF5' : '#FEF2F2',
                    color: aggregateSemesterKpis.s2Pct > 80 ? '#047857' : '#DC2626',
                    border: `1px solid ${aggregateSemesterKpis.s2Pct > 80 ? '#A7F3D0' : '#FECACA'}`
                  }}
                >
                  {aggregateSemesterKpis.s2Pct}%
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-[#625547]">Target Semester 2:</span>
                  <b className="text-[#231B14]">
                    {metricMode === 'revenue' ? formatRupiah(aggregateSemesterKpis.totS2Target) : `${aggregateSemesterKpis.totS2Target} Box`}
                  </b>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#625547]">Realisasi Semester 2:</span>
                  <b className="text-[#4F5B2A]">
                    {metricMode === 'revenue' ? formatRupiah(aggregateSemesterKpis.totS2Actual) : `${aggregateSemesterKpis.totS2Actual} Box`}
                  </b>
                </div>
                <div className="w-full bg-[#EDE4D3] h-2.5 rounded-full overflow-hidden mt-1">
                  <div 
                    className="h-full rounded-full transition-all duration-500"
                    style={{ 
                      width: `${Math.min(aggregateSemesterKpis.s2Pct, 100)}%`,
                      backgroundColor: aggregateSemesterKpis.s2Pct > 80 ? '#4F5B2A' : '#DC2626'
                    }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#D8C9A8]/50 text-[11px] text-[#625547] flex justify-between">
              <span>Status Semester 2:</span>
                <b className={aggregateSemesterKpis.s2Pct > 80 ? 'text-[#4F5B2A]' : 'text-[#DC2626]'}>
                {aggregateSemesterKpis.s2Pct > 80 ? '✓ Semester Sedang Berjalan Baik' : 'Fokus Peningkatan Sales'}
              </b>
            </div>
          </div>
        </div>
      )}

      {/* FOOTNOTE & QUICK INSIGHT */}
      <div className="p-3 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8] text-xs text-[#625547] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Info size={14} className="text-[#4F5B2A] flex-none" />
          <span>
            <b>Catatan Evaluasi:</b> Target semester dan target bulanan dapat disesuaikan sewaktu-waktu oleh Admin melalui menu <i>"Target 2 Semester Outlet"</i> pada tab Manajemen Pengguna.
          </span>
        </div>
        <span className="font-semibold text-[#231B14]">
          Tahun Anggaran {selectedYear}
        </span>
      </div>
    </section>
  );
};

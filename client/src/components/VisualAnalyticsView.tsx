import React, { useState, useEffect, useMemo, useRef } from 'react';
import { User, EventItem, ScreenType } from '../types';
import { fetchUsers, formatRupiah, MONTH_NAMES } from '../api';
import { SemesterChartSection } from './SemesterChartSection';
import { copySectionAsImage } from '../utils/copySectionImage';
import { 
  BarChart3, 
  PieChart, 
  TrendingUp, 
  Filter, 
  Calendar, 
  Store, 
  RotateCcw, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Layers, 
  SlidersHorizontal,
  Target,
  Banknote,
  PackageCheck,
  ChevronDown,
  Info,
  Copy,
  Check
} from 'lucide-react';

interface VisualAnalyticsViewProps {
  currentUser: User;
  events: EventItem[];
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onToast: (msg: string) => void;
}

export const VisualAnalyticsView: React.FC<VisualAnalyticsViewProps> = ({
  currentUser,
  events,
  onNavigate,
  onToast
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState<boolean>(true);

  // Metric Toggle: 'revenue' | 'box'
  const [metricMode, setMetricMode] = useState<'revenue' | 'box'>('revenue');

  // Section Navigation: 'all' | 'overall' | 'semester' | 'filter'
  const [sectionView, setSectionView] = useState<'all' | 'overall' | 'semester' | 'filter'>('all');

  // Global Year & Month Filter for Top KPIs & Overall Chart
  const [globalYear, setGlobalYear] = useState<string>('all');
  const [globalMonth, setGlobalMonth] = useState<string>('all');

  // Filter States for Chart 3 (Grafik Filter)
  const [filterYear, setFilterYear] = useState<string>('all');
  const [filterOutlet, setFilterOutlet] = useState<string>('all');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [copyingSection, setCopyingSection] = useState<string | null>(null);
  const overallSectionRef = useRef<HTMLElement | null>(null);
  const filterSectionRef = useRef<HTMLElement | null>(null);

  const handleCopySection = async (
    key: 'overall' | 'filter',
    ref: React.RefObject<HTMLElement | null>,
    filename: string,
    label: string
  ) => {
    setCopyingSection(key);
    const result = await copySectionAsImage(ref.current, filename);
    setCopyingSection(null);
    if (result === 'copied') {
      setCopiedSection(key);
      onToast(`${label} disalin sebagai gambar! Siap di-paste (Ctrl+V).`);
      setTimeout(() => setCopiedSection(prev => (prev === key ? null : prev)), 2000);
    } else if (result === 'downloaded') {
      onToast(`Browser membatasi clipboard; ${label} diunduh sebagai PNG.`);
    } else {
      onToast(`Gagal menyalin ${label}.`);
    }
  };

  // Hover Tooltip State
  const [hoveredBar, setHoveredBar] = useState<{
    title: string;
    targetVal: number;
    actualVal: number;
    pct: number;
    subtitle?: string;
  } | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const uList = await fetchUsers();
        setUsers(uList.filter(u => u.role === 'pic'));
      } catch (err) {
        console.error('Failed to load users for analytics:', err);
      } finally {
        setLoadingUsers(false);
      }
    };
    loadUsers();
  }, []);

  // Distinct outlets from users + events
  const outletList = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    users.forEach(u => {
      if (u.outletId) {
        map.set(u.outletId.toUpperCase(), { 
          code: u.outletId.toUpperCase(), 
          name: u.outletName.replace('Amanda Brownies ', '') 
        });
      }
    });
    events.forEach(e => {
      if (e.outletId && !map.has(e.outletId.toUpperCase())) {
        map.set(e.outletId.toUpperCase(), { 
          code: e.outletId.toUpperCase(), 
          name: e.outletName.replace('Amanda Brownies ', '') 
        });
      }
    });
    return Array.from(map.values());
  }, [users, events]);

  // Distinct years from events + current year
  const yearList = useMemo(() => {
    const set = new Set<string>();
    set.add(String(new Date().getFullYear()));
    events.forEach(e => {
      if (e.date && e.date.length >= 4) {
        const y = e.date.slice(0, 4);
        if (/^\d{4}$/.test(y)) set.add(y);
      }
    });
    return Array.from(set).sort().reverse();
  }, [events]);

  // Distinct months from events (filtered by filterYear when set)
  const monthList = useMemo(() => {
    const set = new Set<string>();
    events.forEach(e => {
      if (e.date) {
        if (filterYear !== 'all' && !e.date.startsWith(filterYear)) return;
        const ym = e.date.slice(0, 7);
        if (ym.length === 7) set.add(ym);
      }
    });
    return Array.from(set).sort().reverse();
  }, [events, filterYear]);

  // Distinct types from events
  const typeList = useMemo(() => {
    const set = new Set<string>();
    events.forEach(e => {
      if (e.type) set.add(e.type);
    });
    return Array.from(set).sort();
  }, [events]);

  const yearScopedEvents = useMemo(() => {
    return events.filter(e => {
      if (globalYear !== 'all' && !(e.date || '').startsWith(globalYear)) return false;
      if (globalMonth !== 'all' && (e.date || '').slice(5, 7) !== globalMonth) return false;
      return true;
    });
  }, [events, globalYear, globalMonth]);

  // ====================================================================
  // DATA PREPARATION FOR 1. GRAFIK KESELURUHAN (ALL OUTLETS COMPARED)
  // ====================================================================
  const overallOutletStats = useMemo(() => {
    return outletList.map(ot => {
      const otEvents = yearScopedEvents.filter(e => (e.outletId || '').toUpperCase() === ot.code);
      const userProfile = users.find(u => (u.outletId || '').toUpperCase() === ot.code);

      let targetRev = 0;
      let actualRev = 0;
      let targetBox = 0;
      let actualBox = 0;
      let completedCount = 0;
      let plannedCount = 0;

      otEvents.forEach(e => {
        targetRev += e.targetRevenue || 0;
        targetBox += e.targetQty || 0;
        if (e.status === 'completed' || !!e.realization) {
          completedCount++;
          actualRev += e.realization?.actualRevenue ?? e.targetRevenue ?? 0;
          actualBox += e.realization?.actualQty ?? e.targetQty ?? 0;
        } else {
          plannedCount++;
        }
      });

      // If user profile has monthly targets and no events yet, show user profile target
      const finalTargetRev = targetRev > 0 ? targetRev : (userProfile?.targetMonthlyRevenue || 10000000);
      const finalTargetBox = targetBox > 0 ? targetBox : (userProfile?.targetMonthlyBox || 200);

      const targetVal = metricMode === 'revenue' ? finalTargetRev : finalTargetBox;
      const actualVal = metricMode === 'revenue' ? actualRev : actualBox;
      const pct = targetVal > 0 ? Math.round((actualVal / targetVal) * 100) : 0;

      return {
        code: ot.code,
        name: ot.name,
        targetRev: finalTargetRev,
        actualRev,
        targetBox: finalTargetBox,
        actualBox,
        targetVal,
        actualVal,
        pct,
        totalEvents: otEvents.length,
        completedCount,
        plannedCount
      };
    });
  }, [outletList, yearScopedEvents, users, metricMode]);

  // Global KPIs across everything
  const globalKpis = useMemo(() => {
    let totTargetRev = 0;
    let totActualRev = 0;
    let totTargetBox = 0;
    let totActualBox = 0;
    let totEvents = yearScopedEvents.length;
    let totCompleted = 0;

    overallOutletStats.forEach(o => {
      totTargetRev += o.targetRev;
      totActualRev += o.actualRev;
      totTargetBox += o.targetBox;
      totActualBox += o.actualBox;
      totCompleted += o.completedCount;
    });

    const totTargetVal = metricMode === 'revenue' ? totTargetRev : totTargetBox;
    const totActualVal = metricMode === 'revenue' ? totActualRev : totActualBox;
    const globalPct = totTargetVal > 0 ? Math.round((totActualVal / totTargetVal) * 100) : 0;

    return {
      totTargetRev,
      totActualRev,
      totTargetBox,
      totActualBox,
      totTargetVal,
      totActualVal,
      globalPct,
      totEvents,
      totCompleted
    };
  }, [overallOutletStats, yearScopedEvents, metricMode]);

  // Distribution by Activation Type for Donut Breakdown
  const typeDistribution = useMemo(() => {
    const map = new Map<string, { type: string; count: number; actualRev: number; actualBox: number }>();
    yearScopedEvents.forEach(e => {
      const t = e.type || 'Lainnya';
      const cur = map.get(t) || { type: t, count: 0, actualRev: 0, actualBox: 0 };
      cur.count++;
      if (e.status === 'completed' || !!e.realization) {
        cur.actualRev += e.realization?.actualRevenue ?? e.targetRevenue ?? 0;
        cur.actualBox += e.realization?.actualQty ?? e.targetQty ?? 0;
      }
      map.set(t, cur);
    });

    const arr = Array.from(map.values()).sort((a, b) => b.actualRev - a.actualRev);
    const totalVal = arr.reduce((sum, item) => sum + (metricMode === 'revenue' ? item.actualRev : item.actualBox), 0);

    const colors = ['#4F5B2A', '#B8892D', '#059669', '#7C3AED', '#D97706', '#353E1B', '#2563EB'];

    return arr.map((item, idx) => {
      const val = metricMode === 'revenue' ? item.actualRev : item.actualBox;
      const share = totalVal > 0 ? Math.round((val / totalVal) * 100) : 0;
      return {
        ...item,
        val,
        share,
        color: colors[idx % colors.length]
      };
    });
  }, [yearScopedEvents, metricMode]);

  // ====================================================================
  // DATA PREPARATION FOR 3. GRAFIK FILTER (SEGMENTED / DEEP DIVE)
  // ====================================================================
  const filteredEvents = useMemo(() => {
    return events.filter(e => {
      if (filterYear !== 'all' && !(e.date || '').startsWith(filterYear)) {
        return false;
      }
      if (filterOutlet !== 'all' && (e.outletId || '').toUpperCase() !== filterOutlet.toUpperCase()) {
        return false;
      }
      if (filterMonth !== 'all' && !(e.date || '').startsWith(filterMonth)) {
        return false;
      }
      if (filterType !== 'all' && e.type !== filterType) {
        return false;
      }
      if (filterStatus === 'completed' && e.status !== 'completed' && !e.realization) {
        return false;
      }
      if (filterStatus === 'planned' && e.status !== 'planned') {
        return false;
      }
      if (filterStatus === 'verified' && e.status !== 'verified') {
        return false;
      }
      if (filterStatus === 'constraint' && !e.realization?.hasConstraint) {
        return false;
      }
      return true;
    });
  }, [events, filterYear, filterOutlet, filterMonth, filterType, filterStatus]);

  // Filtered Slice KPIs
  const filteredKpis = useMemo(() => {
    let totTarget = 0;
    let totActual = 0;
    let constraintCount = 0;

    filteredEvents.forEach(e => {
      const t = metricMode === 'revenue' ? e.targetRevenue || 0 : e.targetQty || 0;
      const a = metricMode === 'revenue' 
        ? (e.realization?.actualRevenue ?? (e.status === 'completed' || e.status === 'verified' ? e.targetRevenue : 0)) 
        : (e.realization?.actualQty ?? (e.status === 'completed' || e.status === 'verified' ? e.targetQty : 0));
      totTarget += t;
      totActual += a;
      if (e.realization?.hasConstraint) constraintCount++;
    });

    const pct = totTarget > 0 ? Math.round((totActual / totTarget) * 100) : 0;
    return {
      totalEvents: filteredEvents.length,
      totTarget,
      totActual,
      pct,
      constraintCount
    };
  }, [filteredEvents, metricMode]);

  const resetFilters = () => {
    setFilterYear('all');
    setFilterOutlet('all');
    setFilterMonth('all');
    setFilterType('all');
    setFilterStatus('all');
    onToast('Filter grafik direset ke semua');
  };

  const hasActiveFilter = filterYear !== 'all' || filterOutlet !== 'all' || filterMonth !== 'all' || filterType !== 'all' || filterStatus !== 'all';

  return (
    <div className="flex flex-col gap-6">
      {/* HEADER SECTION */}
      <div className="bg-white rounded-2xl border border-[#D8C9A8] p-5 md:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8]">
              Executive Dashboard
            </span>
            <span className="text-xs text-[#8C7D6E] font-medium">• Amanda Brownies Kalimantan</span>
          </div>
          <h2 className="text-lg md:text-xl font-bold text-[#231B14] m-0 flex items-center gap-2">
            <BarChart3 className="text-[#4F5B2A]" size={22} />
            Visual Grafik &amp; Analitik Performa Aktivasi
          </h2>
          <p className="text-xs text-[#625547] mt-1 m-0">
            Komparasi visual target vs realisasi, ringkasan komprehensif, serta eksplorasi performa dengan filter dinamis.
          </p>
        </div>

        {/* Global Metric & Year Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#FAF6EE] px-2.5 py-1.5 rounded-xl border border-[#D8C9A8]">
            <Calendar size={14} className="text-[#4F5B2A]" />
            <select
              value={globalYear}
              onChange={e => setGlobalYear(e.target.value)}
              className="bg-transparent text-xs font-bold text-[#231B14] focus:outline-none cursor-pointer"
              aria-label="Filter Tahun Grafik Keseluruhan"
            >
              <option value="all">Semua Tahun</option>
              {yearList.map(y => (
                <option key={y} value={y}>Tahun {y}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
          <button
            onClick={() => setMetricMode('revenue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              metricMode === 'revenue'
                ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
                : 'text-[#625547] hover:text-[#231B14]'
            }`}
          >
            <Banknote size={14} />
            <span>Sales / Penjualan (Rp)</span>
          </button>
          <button
            onClick={() => setMetricMode('box')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              metricMode === 'box'
                ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
                : 'text-[#625547] hover:text-[#231B14]'
            }`}
          >
            <PackageCheck size={14} />
            <span>Volume (Box)</span>
          </button>
          </div>
        </div>
      </div>

      {/* TOP SUMMARY KPIS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547] flex items-center justify-between">
            <span>Actual Sales</span>
            <TrendingUp size={15} className="text-[#059669]" />
          </div>
          <div className="text-base md:text-xl font-extrabold text-[#231B14] mt-1.5">
            {metricMode === 'revenue' ? formatRupiah(globalKpis.totActualRev) : `${globalKpis.totActualBox} Box`}
          </div>
          <span className="text-[11px] text-[#059669] font-semibold block mt-1">
            {globalKpis.globalPct}% dari target
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547] flex items-center justify-between">
            <span>Target Sales Nasional</span>
            <Target size={15} className="text-[#B8892D]" />
          </div>
          <div className="text-base md:text-xl font-extrabold text-[#231B14] mt-1.5">
            {metricMode === 'revenue' ? formatRupiah(globalKpis.totTargetRev) : `${globalKpis.totTargetBox} Box`}
          </div>
          <span className="text-[11px] text-[#8C7D6E] block mt-1">
            Akumulasi target cabang
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547] flex items-center justify-between">
            <span>Total Event</span>
            <Calendar size={15} className="text-[#4F5B2A]" />
          </div>
          <div className="text-base md:text-xl font-extrabold text-[#231B14] mt-1.5">
            {globalKpis.totEvents} Event
          </div>
          <span className="text-[11px] text-[#4F5B2A] font-semibold block mt-1">
            {globalKpis.totCompleted} selesai dilaporkan
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#625547] flex items-center justify-between">
            <span>Pencapaian Global</span>
            <span className="text-xs font-bold text-[#4F5B2A]">{globalKpis.globalPct}%</span>
          </div>
          <div className="w-full bg-[#EDE4D3] h-2.5 rounded-full overflow-hidden mt-2.5">
            <div 
              className="bg-[#4F5B2A] h-full rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(globalKpis.globalPct, 100)}%` }}
            ></div>
          </div>
          <span className="text-[10px] text-[#8C7D6E] block mt-1">
            {globalKpis.globalPct >= 100 ? 'Target tercapai / terlampaui' : `${100 - globalKpis.globalPct}% menuju target`}
          </span>
        </div>
      </div>

      {/* SECTION VIEW SELECTOR TABS */}
      <div className="flex items-center gap-2 p-1.5 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8] overflow-x-auto scrollbar-none">
        <button
          onClick={() => setSectionView('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            sectionView === 'all'
              ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
              : 'text-[#625547] hover:text-[#231B14]'
          }`}
        >
          <BarChart3 size={14} />
          <span>Semua Grafik</span>
        </button>
        <button
          onClick={() => setSectionView('overall')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            sectionView === 'overall'
              ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
              : 'text-[#625547] hover:text-[#231B14]'
          }`}
        >
          <Store size={14} />
          <span>1. Grafik Keseluruhan</span>
        </button>
        <button
          onClick={() => setSectionView('semester')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            sectionView === 'semester'
              ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
              : 'text-[#625547] hover:text-[#231B14]'
          }`}
        >
          <Target size={14} />
          <span>2. Grafik Semester (S1 & S2)</span>
        </button>
        <button
          onClick={() => setSectionView('filter')}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
            sectionView === 'filter'
              ? 'bg-[#4F5B2A] text-[#FAF6EE] shadow-sm'
              : 'text-[#625547] hover:text-[#231B14]'
          }`}
        >
          <Filter size={14} />
          <span>3. Grafik Filter (Sektoral)</span>
        </button>
      </div>

      {/* ==================================================================== */}
      {/* 1. GRAFIK KESELURUHAN (OVERALL PERFORMANCE CHART) */}
      {/* ==================================================================== */}
      {(sectionView === 'all' || sectionView === 'overall') && (
      <section ref={overallSectionRef} className="bg-white rounded-2xl border border-[#D8C9A8] p-5 md:p-6 shadow-xs flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D8C9A8]/40 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4F5B2A]"></span>
              <h3 className="text-sm md:text-base font-bold text-[#231B14] m-0">
                1. Grafik Keseluruhan — Komparasi Target vs Realisasi Seluruh Cabang
              </h3>
            </div>
            <p className="text-xs text-[#625547] m-0 mt-1 pl-4.5">
              Grafik komparatif performa seluruh cabang outlet resmi Amanda Brownies se-Kalimantan.
            </p>
          </div>

          {/* Legend, Year/Month Filters & Copy Button */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold pl-4.5 sm:pl-0">
            <div className="flex items-center gap-1.5 bg-[#FAF6EE] px-2.5 py-1.5 rounded-lg border border-[#D8C9A8]">
              <Calendar size={13} className="text-[#4F5B2A]" />
              <select
                value={globalYear}
                onChange={e => setGlobalYear(e.target.value)}
                className="bg-transparent text-xs font-bold text-[#231B14] focus:outline-none cursor-pointer"
                aria-label="Filter Tahun Grafik Keseluruhan"
              >
                <option value="all">Semua Tahun</option>
                {yearList.map(y => (
                  <option key={y} value={y}>Tahun {y}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5 bg-[#FAF6EE] px-2.5 py-1.5 rounded-lg border border-[#D8C9A8]">
              <select
                value={globalMonth}
                onChange={e => setGlobalMonth(e.target.value)}
                className="bg-transparent text-xs font-bold text-[#231B14] focus:outline-none cursor-pointer"
                aria-label="Filter Bulan Grafik Keseluruhan"
              >
                <option value="all">Semua Bulan</option>
                {MONTH_NAMES.map((name, idx) => {
                  const val = String(idx + 1).padStart(2, '0');
                  return <option key={val} value={val}>{name}</option>;
                })}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#4F5B2A]"></span>
              <span className="text-[#231B14]">Realisasi Tercapai</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#D8C9A8] border border-[#B8892D]"></span>
              <span className="text-[#625547]">Target Cabang</span>
            </div>
            <button
              type="button"
              data-no-capture="true"
              onClick={() => handleCopySection('overall', overallSectionRef, 'grafik-keseluruhan', 'Grafik Keseluruhan')}
              disabled={copyingSection === 'overall'}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#4F5B2A] border border-[#D8C9A8] flex items-center gap-1.5 transition-all"
              title="Salin grafik ini sebagai gambar untuk di-paste"
            >
              {copiedSection === 'overall' ? <Check size={13} /> : <Copy size={13} />}
              <span>{copyingSection === 'overall' ? 'Menyalin...' : copiedSection === 'overall' ? 'Tersalin' : 'Salin Grafik'}</span>
            </button>
          </div>
        </div>

        {/* Visual Multi-Bar Chart */}
        {overallOutletStats.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#8C7D6E] bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
            Belum ada data cabang yang dimuat.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            {/* SVG Grouped Bar Chart (2/3 Width) */}
            <div className="lg:col-span-2 relative bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] overflow-hidden">
              <div className="text-[11px] font-bold text-[#625547] uppercase tracking-wider mb-2 flex justify-between">
                <span>Perbandingan Sales / Volume per Cabang</span>
                <span className="text-[#4F5B2A]">{metricMode === 'revenue' ? 'Rupiah (IDR)' : 'Box Terjual'}</span>
              </div>

              {/* Responsive SVG Graphic */}
              <div className="w-full overflow-x-auto scrollbar-none py-2">
                <div className="min-w-[500px]">
                  {(() => {
                    const maxVal = Math.max(
                      ...overallOutletStats.map(o => Math.max(o.targetVal, o.actualVal)),
                      metricMode === 'revenue' ? 10000000 : 200
                    );

                    return (
                      <div className="flex items-end justify-around gap-2 h-64 pt-6 pb-2 border-b border-[#D8C9A8]">
                        {overallOutletStats.map((item, idx) => {
                          const targetH = Math.max(Math.round((item.targetVal / maxVal) * 180), 8);
                          const actualH = Math.max(Math.round((item.actualVal / maxVal) * 180), item.actualVal > 0 ? 8 : 2);

                          return (
                            <div 
                              key={idx}
                              className="flex-1 flex flex-col items-center gap-1.5 group cursor-pointer"
                              onMouseEnter={() => setHoveredBar({
                                title: `Outlet ${item.name} (${item.code})`,
                                targetVal: item.targetVal,
                                actualVal: item.actualVal,
                                pct: item.pct,
                                subtitle: `${item.completedCount} event selesai • ${item.plannedCount} rencana`
                              })}
                              onMouseLeave={() => setHoveredBar(null)}
                            >
                              {/* Percentage Pill */}
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition-all ${
                                item.pct >= 100 ? 'bg-[#ECFDF5] text-[#047857]' : item.pct >= 70 ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#EDE4D3] text-[#625547]'
                              }`}>
                                {item.pct}%
                              </span>

                              {/* Bars Container */}
                              <div className="flex items-end gap-1.5 h-48 w-full max-w-[64px] justify-center">
                                {/* Actual Bar */}
                                <div 
                                  className="w-1/2 rounded-t-md bg-[#4F5B2A] group-hover:bg-[#353E1B] transition-all duration-300 relative shadow-xs flex items-center justify-center"
                                  style={{ height: `${actualH}px` }}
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
                                <div className="text-[9.5px] text-[#625547] truncate max-w-[70px] hidden sm:block">{item.name}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Tooltip Popup */}
              {hoveredBar && (
                <div className="absolute top-3 right-4 bg-[#161C08] text-[#FAF6EE] p-2.5 rounded-lg text-xs shadow-lg border border-[#D8C9A8]/30 max-w-xs z-10 animate-fadeIn">
                  <div className="font-bold text-[#FAF6EE]">{hoveredBar.title}</div>
                  <div className="text-[11px] text-[#D8C9A8] mt-0.5">{hoveredBar.subtitle}</div>
                  <div className="mt-1.5 flex flex-col gap-0.5 text-[11px]">
                    <div>Realisasi: <b className="text-[#FAF6EE]">{metricMode === 'revenue' ? formatRupiah(hoveredBar.actualVal) : `${hoveredBar.actualVal} Box`}</b></div>
                    <div>Target: <b className="text-[#D8C9A8]">{metricMode === 'revenue' ? formatRupiah(hoveredBar.targetVal) : `${hoveredBar.targetVal} Box`}</b></div>
                    <div>Pencapaian: <b className="text-[#A7F3D0]">{hoveredBar.pct}%</b></div>
                  </div>
                </div>
              )}
            </div>

            {/* Donut / Share Breakdown (1/3 Width) */}
            <div className="bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] flex flex-col justify-between h-full">
              <div>
                <div className="text-[11px] font-bold text-[#625547] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <PieChart size={14} className="text-[#4F5B2A]" />
                  <span>Distribusi Jenis Aktivasi</span>
                </div>
                <p className="text-[11px] text-[#625547] m-0 mb-3">
                  Porsi kontribusi hasil {metricMode === 'revenue' ? 'sales / penjualan' : 'box'} berdasarkan model kegiatan:
                </p>

                {/* Categories List */}
                <div className="flex flex-col gap-2.5">
                  {typeDistribution.length === 0 ? (
                    <div className="text-xs text-[#8C7D6E] italic py-4 text-center">Belum ada event tercatat.</div>
                  ) : (
                    typeDistribution.map((item, idx) => (
                      <div key={idx} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#231B14] flex items-center gap-1.5 truncate max-w-[160px]">
                            <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: item.color }}></span>
                            <span className="truncate">{item.type}</span>
                          </span>
                          <span className="font-bold text-[#4F5B2A]">
                            {item.share}%
                          </span>
                        </div>
                        <div className="w-full bg-[#EDE4D3] h-1.5 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-500" 
                            style={{ width: `${item.share}%`, background: item.color }}
                          ></div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#D8C9A8]/50 text-[11px] text-[#625547] flex justify-between items-center">
                <span>Total Aktivasi Tercatat:</span>
                <b className="text-[#231B14]">{events.length} Kegiatan</b>
              </div>
            </div>
          </div>
        )}
      </section>
      )}

      {/* ==================================================================== */}
      {/* 2. GRAFIK SEMESTER (SEMESTER 1 & SEMESTER 2 PERFORMANCE CHART) */}
      {/* ==================================================================== */}
      {(sectionView === 'all' || sectionView === 'semester') && (
        <SemesterChartSection
          users={users}
          events={events}
          metricMode={metricMode}
          onNavigate={onNavigate}
          onToast={onToast}
        />
      )}

      {/* ==================================================================== */}
      {/* 3. GRAFIK FILTER (FILTERED DEEP-DIVE CHART) */}
      {/* ==================================================================== */}
      {(sectionView === 'all' || sectionView === 'filter') && (
      <section ref={filterSectionRef} className="bg-white rounded-2xl border border-[#D8C9A8] p-5 md:p-6 shadow-xs flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D8C9A8]/40 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B8892D]"></span>
              <h3 className="text-sm md:text-base font-bold text-[#231B14] m-0">
                3. Grafik Filter — Analisis Sektoral &amp; Segmentasi Khusus
              </h3>
            </div>
            <p className="text-xs text-[#625547] m-0 mt-1 pl-4.5">
              Gunakan panel filter di bawah untuk membedah data spesifik per cabang, bulan, kategori acara, dan status.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {hasActiveFilter && (
              <button
                data-no-capture="true"
                onClick={resetFilters}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#FAF6EE] text-[#625547] hover:text-[#231B14] border border-[#D8C9A8] flex items-center gap-1 transition-all"
              >
                <RotateCcw size={12} />
                <span>Reset Filter</span>
              </button>
            )}
            <button
              type="button"
              data-no-capture="true"
              onClick={() => handleCopySection('filter', filterSectionRef, 'grafik-filter', 'Grafik Filter')}
              disabled={copyingSection === 'filter'}
              className="px-2.5 py-1.5 text-xs font-bold rounded-lg bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#4F5B2A] border border-[#D8C9A8] flex items-center gap-1.5 transition-all"
              title="Salin grafik ini sebagai gambar untuk di-paste"
            >
              {copiedSection === 'filter' ? <Check size={13} /> : <Copy size={13} />}
              <span>{copyingSection === 'filter' ? 'Menyalin...' : copiedSection === 'filter' ? 'Tersalin' : 'Salin Grafik'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Filter Controls Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 p-3.5 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
          {/* 0. Filter Tahun */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#625547]">Tahun</label>
            <div className="relative">
              <select
                value={filterYear}
                onChange={e => {
                  const val = e.target.value;
                  setFilterYear(val);
                  if (val !== 'all' && filterMonth !== 'all' && !filterMonth.startsWith(val)) {
                    setFilterMonth('all');
                  }
                }}
                className="w-full text-xs font-semibold py-2 pl-2.5 pr-7 rounded-lg border border-[#D8C9A8] bg-white text-[#231B14] focus:outline-none focus:border-[#4F5B2A] appearance-none"
              >
                <option value="all">Semua Tahun</option>
                {yearList.map(y => (
                  <option key={y} value={y}>Tahun {y}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#625547] pointer-events-none" />
            </div>
          </div>

          {/* 1. Filter Outlet */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#625547]">Cabang Outlet</label>
            <div className="relative">
              <select
                value={filterOutlet}
                onChange={e => setFilterOutlet(e.target.value)}
                className="w-full text-xs font-semibold py-2 pl-2.5 pr-7 rounded-lg border border-[#D8C9A8] bg-white text-[#231B14] focus:outline-none focus:border-[#4F5B2A] appearance-none"
              >
                <option value="all">Semua Cabang (Seluruh Outlet)</option>
                {outletList.map(o => (
                  <option key={o.code} value={o.code}>{o.code} — {o.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#625547] pointer-events-none" />
            </div>
          </div>

          {/* 2. Filter Periode Bulan */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#625547]">Periode Bulan</label>
            <div className="relative">
              <select
                value={filterMonth}
                onChange={e => setFilterMonth(e.target.value)}
                className="w-full text-xs font-semibold py-2 pl-2.5 pr-7 rounded-lg border border-[#D8C9A8] bg-white text-[#231B14] focus:outline-none focus:border-[#4F5B2A] appearance-none"
              >
                <option value="all">Semua Periode (Historis Lengkap)</option>
                {monthList.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#625547] pointer-events-none" />
            </div>
          </div>

          {/* 3. Filter Jenis Aktivasi */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#625547]">Jenis Aktivasi</label>
            <div className="relative">
              <select
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="w-full text-xs font-semibold py-2 pl-2.5 pr-7 rounded-lg border border-[#D8C9A8] bg-white text-[#231B14] focus:outline-none focus:border-[#4F5B2A] appearance-none"
              >
                <option value="all">Semua Jenis Aktivasi</option>
                {typeList.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#625547] pointer-events-none" />
            </div>
          </div>

          {/* 4. Filter Status */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-[#625547]">Status Verifikasi</label>
            <div className="relative">
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="w-full text-xs font-semibold py-2 pl-2.5 pr-7 rounded-lg border border-[#D8C9A8] bg-white text-[#231B14] focus:outline-none focus:border-[#4F5B2A] appearance-none"
              >
                <option value="all">Semua Status</option>
                <option value="planned">Belum Verifikasi</option>
                <option value="verified">Terverifikasi (Siap Realisasi)</option>
                <option value="completed">Selesai Realisasi</option>
                <option value="constraint">Ada Kendala Lapangan</option>
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#625547] pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Filtered Segment Stat Banner */}
        <div className="p-3.5 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-[#4F5B2A]" />
            <span className="font-bold text-[#231B14]">Hasil Segmentasi:</span>
            <span className="text-[#625547]">{filteredKpis.totalEvents} kegiatan ditemukan</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span>Actual Sales: <b className="text-[#059669]">{metricMode === 'revenue' ? formatRupiah(filteredKpis.totActual) : `${filteredKpis.totActual} Box`}</b></span>
            <span>Target Sales: <b className="text-[#231B14]">{metricMode === 'revenue' ? formatRupiah(filteredKpis.totTarget) : `${filteredKpis.totTarget} Box`}</b></span>
            <span className="px-2 py-0.5 rounded bg-[#4F5B2A] text-[#FAF6EE] font-bold">{filteredKpis.pct}%</span>
          </div>
        </div>

        {/* Filtered Chart Graphic */}
        {filteredEvents.length === 0 ? (
          <div className="p-10 text-center bg-[#FAF6EE] rounded-xl border border-[#D8C9A8] flex flex-col items-center justify-center gap-2">
            <Info size={28} className="text-[#8C7D6E]" />
            <div className="font-bold text-[#231B14] text-sm">Tidak Ada Kegiatan yang Cocok</div>
            <p className="text-xs text-[#625547] m-0 max-w-md">
              Kombinasi filter cabang, periode, jenis aktivasi, atau status tidak menemukan kegiatan tercatat di database.
            </p>
            {hasActiveFilter && (
              <button
                onClick={resetFilters}
                className="mt-2 px-3 py-1.5 text-xs font-bold rounded-lg bg-[#4F5B2A] text-[#FAF6EE] hover:bg-[#353E1B] transition-all"
              >
                Kembalikan Filter ke Semua
              </button>
            )}
          </div>
        ) : (
          <div className="bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] overflow-hidden">
            <div className="text-[11px] font-bold text-[#625547] uppercase tracking-wider mb-2 flex justify-between">
              <span>Detail Event-by-Event Sesuai Filter ({filteredEvents.length} Item)</span>
              <span className="text-[#4F5B2A]">Target vs Realisasi</span>
            </div>

            {/* Event-by-Event Bar Breakdown */}
            <div className="w-full overflow-x-auto scrollbar-none py-2">
              <div className="min-w-[600px]">
                {(() => {
                  const maxEventVal = Math.max(
                    ...filteredEvents.map(e => Math.max(
                      metricMode === 'revenue' ? e.targetRevenue || 0 : e.targetQty || 0,
                      metricMode === 'revenue' ? (e.realization?.actualRevenue ?? 0) : (e.realization?.actualQty ?? 0)
                    )),
                    metricMode === 'revenue' ? 2000000 : 35
                  );

                  return (
                    <div className="flex items-end justify-start gap-4 h-64 pt-6 pb-2 border-b border-[#D8C9A8]">
                      {filteredEvents.map((e, idx) => {
                        const targetVal = metricMode === 'revenue' ? e.targetRevenue || 0 : e.targetQty || 0;
                        const isDone = e.status === 'completed' || !!e.realization;
                        const isVerified = e.status === 'verified';
                        const actualVal = metricMode === 'revenue' 
                          ? (e.realization?.actualRevenue ?? (isDone ? e.targetRevenue : 0)) 
                          : (e.realization?.actualQty ?? (isDone ? e.targetQty : 0));
                        const pct = targetVal > 0 ? Math.round((actualVal / targetVal) * 100) : 0;

                        const targetH = Math.max(Math.round((targetVal / maxEventVal) * 180), 8);
                        const actualH = Math.max(Math.round((actualVal / maxEventVal) * 180), actualVal > 0 ? 8 : 2);

                        return (
                          <div 
                            key={e.id}
                            className="flex-1 min-w-[70px] max-w-[100px] flex flex-col items-center gap-1.5 group cursor-pointer"
                            onClick={() => onNavigate(isDone ? 's-detail-realisasi' : 's-detail-rencana', e.id)}
                            title="Klik untuk membuka detail kegiatan"
                          >
                            {/* Pill status */}
                            <span className={`text-[9.5px] font-bold px-1 py-0.5 rounded ${
                              e.realization?.hasConstraint 
                                ? 'bg-[#FEF3C7] text-[#B45309]' 
                                : isDone 
                                ? 'bg-[#FAF6EE] text-[#161C08] border border-[#D8C9A8]' 
                                : isVerified
                                ? 'bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8]'
                                : 'bg-[#FFFBEB] text-[#B8892D] border border-[#FDE68A]'
                            }`}>
                              {e.realization?.hasConstraint ? 'Kendala' : isDone ? `${pct}%` : isVerified ? 'Terverifikasi' : 'Belum Verif'}
                            </span>

                            {/* Dual Bars */}
                            <div className="flex items-end gap-1 h-48 w-full justify-center">
                              {/* Actual */}
                              <div 
                                className={`w-1/2 rounded-t-md transition-all duration-300 relative shadow-xs ${
                                  isDone ? 'bg-[#4F5B2A] group-hover:bg-[#353E1B]' : 'bg-[#CBD5E1]'
                                }`}
                                style={{ height: `${actualH}px` }}
                              >
                              </div>
                              {/* Target */}
                              <div 
                                className="w-1/2 rounded-t-md bg-[#D8C9A8] border border-[#B8892D]/70 group-hover:bg-[#C9B995] transition-all duration-300 relative"
                                style={{ height: `${targetH}px` }}
                              >
                              </div>
                            </div>

                            {/* Event ID and Date */}
                            <div className="text-center mt-1 w-full">
                              <div className="text-[10.5px] font-bold text-[#231B14] truncate">{e.id}</div>
                              <div className="text-[9px] text-[#625547] truncate">{e.date}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Instruction footnote */}
            <div className="mt-3 text-[11px] text-[#625547] flex items-center justify-between">
              <span>* Klik salah satu kartu batang event di atas untuk langsung membuka detail realisasi / rencana kegiatan.</span>
              <span className="font-semibold text-[#4F5B2A]">{filteredEvents.length} Item Sesuai Kriteria</span>
            </div>
          </div>
        )}
      </section>
      )}
    </div>
  );
};

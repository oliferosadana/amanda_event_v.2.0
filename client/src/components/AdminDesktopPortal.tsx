import React, { useState, useMemo, useEffect } from 'react';
import { User, EventItem, ScreenType, ActivationType } from '../types';
import { formatRupiah, formatDate, verifyEvent, updateEvent, deleteEvent, fetchActivationTypes, formatNominalInput, parseNominalInput } from '../api';
import { UserManagementView } from './UserManagementView';
import { ActivationTypesManagementView } from './ActivationTypesManagementView';
import { VisualAnalyticsView } from './VisualAnalyticsView';
import { ExportFilterModal } from './ExportFilterModal';
import {
  Store,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Download,
  RefreshCw,
  Search,
  Calendar,
  MapPin,
  Target,
  Banknote,
  FileSpreadsheet,
  ShieldCheck,
  Eye,
  Monitor,
  LogOut,
  Receipt,
  Sparkles,
  X,
  Check,
  TrendingUp,
  AlertCircle,
  Layers,
  Tag,
  BarChart3,
  Smartphone,
  Pencil,
  Save,
  Trash2
} from 'lucide-react';

interface AdminDesktopPortalProps {
  currentUser: User;
  events: EventItem[];
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
}

export const AdminDesktopPortal: React.FC<AdminDesktopPortalProps> = ({
  currentUser,
  events,
  onNavigate,
  onRefresh,
  onToast
}) => {
  const isReadOnly = currentUser.role === 'viewer';
  const [activeTab, setActiveTab] = useState<'reports' | 'analytics' | 'users' | 'activation-types'>('reports');
  const [selectedOutlet, setSelectedOutlet] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectEvent, setInspectEvent] = useState<EventItem | null>(null);
  const [adminPreviewPhoto, setAdminPreviewPhoto] = useState<{ title: string; url: string; caption?: string } | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [activationTypes, setActivationTypes] = useState<ActivationType[]>([]);
  const [isEditingEvent, setIsEditingEvent] = useState<boolean>(false);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);
  const [editForm, setEditForm] = useState<{
    type: string;
    title: string;
    location: string;
    date: string;
    time: string;
    sdm: string;
    targetQty: number;
    targetRevenue: string;
    actualQty: number;
    actualRevenue: string;
    evaluasi: string;
    hasConstraint: boolean;
    notes: string;
  }>({
    type: '',
    title: '',
    location: '',
    date: '',
    time: '',
    sdm: '',
    targetQty: 0,
    targetRevenue: '0',
    actualQty: 0,
    actualRevenue: '',
    evaluasi: '',
    hasConstraint: false,
    notes: ''
  });

  useEffect(() => {
    setIsEditingEvent(false);
  }, [inspectEvent?.id]);

  const startEditInspectEvent = () => {
    if (!inspectEvent) return;
    const hasReal = inspectEvent.status === 'completed' || !!inspectEvent.realization;
    setEditForm({
      type: inspectEvent.type || '',
      title: inspectEvent.title || '',
      location: inspectEvent.location || '',
      date: inspectEvent.date || '',
      time: inspectEvent.time || '',
      sdm: (inspectEvent.sdm || []).join(', '),
      targetQty: inspectEvent.targetQty || 0,
      targetRevenue: (inspectEvent.targetRevenue || 0).toLocaleString('id-ID'),
      actualQty: hasReal ? (inspectEvent.realization?.actualQty ?? 0) : 0,
      actualRevenue: hasReal ? (inspectEvent.realization?.actualRevenue ?? 0).toLocaleString('id-ID') : '',
      evaluasi: inspectEvent.realization?.evaluasi || '',
      hasConstraint: !!inspectEvent.realization?.hasConstraint,
      notes: inspectEvent.notes || ''
    });
    setIsEditingEvent(true);
  };

  const handleSaveAdminEdit = async () => {
    if (!inspectEvent) return;
    setSavingEdit(true);
    const parsedTargetRev = parseNominalInput(editForm.targetRevenue);
    const parsedActualRev = parseNominalInput(editForm.actualRevenue);
    const alreadyHasReal = inspectEvent.status === 'completed' || !!inspectEvent.realization;
    const adminFilledReal = editForm.actualQty > 0 || parsedActualRev > 0 || editForm.evaluasi.trim().length > 0;

    const payload: any = {
      type: editForm.type,
      title: editForm.title,
      location: editForm.location,
      date: editForm.date,
      time: editForm.time,
      sdm: editForm.sdm.split(',').map(s => s.trim()).filter(Boolean),
      targetQty: Number(editForm.targetQty) || 0,
      targetRevenue: parsedTargetRev,
      notes: editForm.notes
    };

    if (alreadyHasReal || adminFilledReal) {
      payload.realization = {
        actualQty: Number(editForm.actualQty) || 0,
        actualRevenue: parsedActualRev,
        evaluasi: editForm.evaluasi,
        hasConstraint: editForm.hasConstraint
      };
    }

    const res = await updateEvent(currentUser.username, inspectEvent.id, payload);
    setSavingEdit(false);

    if (res.success && res.event) {
      setInspectEvent(res.event);
      setIsEditingEvent(false);
      onRefresh();
      onToast(`Data aktivasi ${inspectEvent.id} berhasil diperbarui`);
    } else {
      onToast(res.message || 'Gagal memperbarui data aktivasi');
    }
  };

  const handleDeleteEvent = async (e: React.MouseEvent, eventItem: EventItem) => {
    e.stopPropagation();
    if (isReadOnly) return;
    const confirmed = window.confirm(
      `Hapus kegiatan aktivasi ${eventItem.id} (${eventItem.title})?\n\nData rencana, realisasi, dan foto terkait akan dihapus permanen.`
    );
    if (!confirmed) return;

    setDeletingId(eventItem.id);
    const res = await deleteEvent(currentUser.username, eventItem.id);
    setDeletingId(null);

    if (res.success) {
      if (inspectEvent && inspectEvent.id === eventItem.id) {
        setInspectEvent(null);
      }
      onRefresh();
      onToast(res.message || `Aktivasi ${eventItem.id} berhasil dihapus`);
    } else {
      onToast(res.message || 'Gagal menghapus aktivasi');
    }
  };

  const loadActivationTypesData = async () => {
    const list = await fetchActivationTypes();
    setActivationTypes(list);
  };

  useEffect(() => {
    loadActivationTypesData();
  }, []);

  // List of distinct outlets
  const outlets = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    map.set('BPP', { code: 'BPP', name: 'Balikpapan' });
    map.set('SMR', { code: 'SMR', name: 'Samarinda' });
    map.set('TJG', { code: 'TJG', name: 'Tanjung' });
    map.set('BJB', { code: 'BJB', name: 'Banjarbaru' });
    events.forEach(e => {
      if (e.outletId && !map.has(e.outletId)) {
        map.set(e.outletId, { code: e.outletId, name: e.outletName.replace('Amanda Brownies ', '') });
      }
    });
    return Array.from(map.values());
  }, [events]);

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    const curYear = new Date().getFullYear();
    set.add(String(curYear));
    events.forEach(e => {
      if (e.date && e.date.length >= 4) {
        const y = e.date.slice(0, 4);
        if (/^\d{4}$/.test(y)) set.add(y);
      }
    });
    return Array.from(set).sort().reverse();
  }, [events]);

  const yearScopedEvents = useMemo(() => {
    if (selectedYear === 'all') return events;
    return events.filter(e => (e.date || '').startsWith(selectedYear));
  }, [events, selectedYear]);

  // Filtered events
  const filteredEvents = useMemo(() => {
    return yearScopedEvents.filter(e => {
      // Outlet filter
      if (selectedOutlet !== 'all' && e.outletId !== selectedOutlet) return false;

      // Status filter
      if (selectedStatus === 'planned' && e.status !== 'planned') return false;
      if (selectedStatus === 'verified' && e.status !== 'verified') return false;
      if (selectedStatus === 'completed' && e.status !== 'completed') return false;
      if (selectedStatus === 'constraint' && !e.realization?.hasConstraint) return false;

      // Type filter
      if (selectedType !== 'all' && e.type !== selectedType) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchId = e.id.toLowerCase().includes(q);
        const matchTitle = e.title.toLowerCase().includes(q);
        const matchLocation = e.location.toLowerCase().includes(q);
        const matchOutlet = e.outletName.toLowerCase().includes(q);
        const matchSdm = (e.sdm || []).some(s => s.toLowerCase().includes(q));
        if (!matchId && !matchTitle && !matchLocation && !matchOutlet && !matchSdm) return false;
      }

      return true;
    });
  }, [yearScopedEvents, selectedOutlet, selectedStatus, selectedType, searchQuery]);

  // Aggregate KPI calculations
  const kpis = useMemo(() => {
    const totalEvents = yearScopedEvents.length;
    let completedCount = 0;
    let plannedCount = 0;
    let totalTargetRev = 0;
    let totalActualRev = 0;
    let totalTargetBox = 0;
    let totalActualBox = 0;
    let constraintCount = 0;
    let verifiedCount = 0;
    let unverifiedCount = 0;

    yearScopedEvents.forEach(e => {
      totalTargetRev += e.targetRevenue || 0;
      totalTargetBox += e.targetQty || 0;
      if (e.status === 'completed' || !!e.realization) {
        completedCount++;
        totalActualRev += e.realization?.actualRevenue ?? e.targetRevenue ?? 0;
        totalActualBox += e.realization?.actualQty ?? e.targetQty ?? 0;
        if (e.realization?.hasConstraint) constraintCount++;
      } else {
        plannedCount++;
      }

      if (e.status === 'verified' || e.status === 'completed') {
        verifiedCount++;
      } else {
        unverifiedCount++;
      }
    });

    const revPercentage = totalTargetRev > 0 ? Math.round((totalActualRev / totalTargetRev) * 100) : 0;
    const boxPercentage = totalTargetBox > 0 ? Math.round((totalActualBox / totalTargetBox) * 100) : 0;
    const verifiedPercent = totalEvents > 0 ? Math.round((verifiedCount / totalEvents) * 100) : 100;

    return {
      totalEvents,
      completedCount,
      plannedCount,
      totalTargetRev,
      totalActualRev,
      revPercentage,
      totalTargetBox,
      totalActualBox,
      boxPercentage,
      constraintCount,
      verifiedCount,
      unverifiedCount,
      verifiedPercent
    };
  }, [yearScopedEvents]);

  // Per outlet breakdown
  const outletBreakdown = useMemo(() => {
    const stats: Record<string, { code: string; name: string; count: number; completed: number; actualRev: number; targetRev: number }> = {};
    outlets.forEach(o => {
      stats[o.code] = { code: o.code, name: o.name, count: 0, completed: 0, actualRev: 0, targetRev: 0 };
    });

    yearScopedEvents.forEach(e => {
      const code = e.outletId || 'BPP';
      if (!stats[code]) {
        stats[code] = { code, name: e.outletName.replace('Amanda Brownies ', ''), count: 0, completed: 0, actualRev: 0, targetRev: 0 };
      }
      stats[code].count++;
      stats[code].targetRev += e.targetRevenue || 0;
      if (e.status === 'completed' || !!e.realization) {
        stats[code].completed++;
        stats[code].actualRev += e.realization?.actualRevenue ?? e.targetRevenue ?? 0;
      }
    });

    return Object.values(stats).sort((a, b) => b.actualRev - a.actualRev);
  }, [yearScopedEvents, outlets]);

  const handleVerify = async (e: React.MouseEvent, eventId: string) => {
    e.stopPropagation();
    setVerifyingId(eventId);
    const ok = await verifyEvent(eventId);
    setVerifyingId(null);
    if (ok) {
      onToast(`Aktivasi ${eventId} berhasil diverifikasi! Kini tampil di menu Realisasi outlet.`);
      onRefresh();
      if (inspectEvent && inspectEvent.id === eventId) {
        setInspectEvent({
          ...inspectEvent,
          status: 'verified'
        });
      }
    } else {
      onToast('Gagal memverifikasi aktivasi');
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F5EFE3] text-[#231B14] flex flex-col font-sans">
      {/* 1. TOPBAR ENTERPRISE ADMIN (RESPONSIVE) */}
      <header className="sticky top-0 z-30 bg-[#FAF6EE] border-b border-[#D8C9A8] text-[#231B14] px-4 md:px-6 py-3 md:py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 md:gap-4">
          <img
            src="/amanda_oval_logo.png"
            alt="Amanda Brownies"
            className="h-7 md:h-8 w-auto object-contain shrink-0"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-sm md:text-base font-bold tracking-tight text-[#231B14] m-0">
                Amanda Brownies — Corporate Sales &amp; Marketing Portal
              </h1>
              <span className="bg-[#4F5B2A] text-[#FAF6EE] text-[10px] md:text-[11px] font-semibold px-2 py-0.5 rounded-full">
                Area
              </span>
              {isReadOnly && (
                <span className="bg-[#FFFBEB] text-[#B8892D] border border-[#FDE68A] text-[10px] md:text-[11px] font-bold px-2 py-0.5 rounded-full">
                  View Only
                </span>
              )}
            </div>
            <p className="text-[11px] md:text-xs text-[#625547] m-0 hidden sm:block">
              Dashboard Konsolidasi &amp; Pengawasan Seluruh Laporan Event Aktivasi Cabang
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {/* Excel Export Button */}
          <button
            onClick={() => setExportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 md:px-3.5 py-1.5 rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#353E1B] text-xs font-semibold shadow-sm transition-all"
            title="Buka Filter & Ekspor Spreadsheet (.xlsx)"
          >
            <FileSpreadsheet size={15} className="text-[#D8C9A8]" />
            <span className="hidden sm:inline">Ekspor Excel (.xlsx)</span>
            <span className="sm:hidden">Excel</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => { onRefresh(); onToast('Data event diperbarui'); }}
            className="p-2 rounded-lg bg-white hover:bg-[#EDE4D3] text-[#4F5B2A] border border-[#D8C9A8] transition-all"
            title="Sinkronisasi Data"
          >
            <RefreshCw size={15} />
          </button>

          <div className="h-6 w-px bg-[#D8C9A8] mx-0.5"></div>

          {/* User profile & logout */}
          <div className="flex items-center gap-2 md:gap-2.5 pl-1">
            <div className="text-left hidden md:block">
              <div className="text-xs font-semibold text-[#231B14] leading-tight">{currentUser.name}</div>
              <div className="text-[10px] text-[#625547]">
                {isReadOnly ? 'Viewer Admin (Hanya Lihat)' : 'Admin Marketing Area'}
              </div>
            </div>
            <button
              onClick={() => onNavigate('s-login')}
              className="p-1.5 rounded-lg hover:bg-[#EDE4D3] text-[#625547] hover:text-[#231B14] transition-all ml-0.5"
              title="Keluar"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* SUB-NAVIGATION TABS (RESPONSIVE SCROLLABLE ON MOBILE/TABLET) */}
      <div className="bg-[#FAF6EE] border-b border-[#D8C9A8] px-4 md:px-6 flex items-center gap-1 overflow-x-auto scrollbar-none sticky top-[57px] md:top-[61px] z-20 shadow-xs">
        <div className="flex items-center gap-1 min-w-max">
          <button
            onClick={() => setActiveTab('reports')}
            className={`py-3 px-3.5 md:px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'reports'
              ? 'border-[#4F5B2A] text-[#4F5B2A]'
              : 'border-transparent text-[#625547] hover:text-[#231B14]'
              }`}
          >
            <Layers size={15} />
            <span>Konsolidasi Laporan Event ({events.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`py-3 px-3.5 md:px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'analytics'
              ? 'border-[#4F5B2A] text-[#4F5B2A]'
              : 'border-transparent text-[#625547] hover:text-[#231B14]'
              }`}
          >
            <BarChart3 size={15} />
            <span>Visual Grafik &amp; Analitik</span>
          </button>
          {!isReadOnly && (
            <>
              <button
                onClick={() => setActiveTab('users')}
                className={`py-3 px-3.5 md:px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'users'
                  ? 'border-[#4F5B2A] text-[#4F5B2A]'
                  : 'border-transparent text-[#625547] hover:text-[#231B14]'
                  }`}
              >
                <Users size={15} />
                <span>Manajemen User &amp; Outlet Cabang</span>
              </button>
              <button
                onClick={() => setActiveTab('activation-types')}
                className={`py-3 px-3.5 md:px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-all whitespace-nowrap ${activeTab === 'activation-types'
                  ? 'border-[#4F5B2A] text-[#4F5B2A]'
                  : 'border-transparent text-[#625547] hover:text-[#231B14]'
                  }`}
              >
                <Tag size={15} />
                <span>Manajemen Jenis Aktivasi</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. MAIN DESKTOP CONTENT AREA */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 md:p-6 flex flex-col gap-5 md:gap-6">
        {activeTab === 'analytics' ? (
          <VisualAnalyticsView
            currentUser={currentUser}
            events={events}
            onNavigate={onNavigate}
            onToast={onToast}
          />
        ) : !isReadOnly && activeTab === 'users' ? (
          <UserManagementView currentUser={currentUser} onToast={onToast} />
        ) : !isReadOnly && activeTab === 'activation-types' ? (
          <ActivationTypesManagementView
            currentUser={currentUser}
            onToast={onToast}
            onTypesUpdated={() => {
              loadActivationTypesData();
              onRefresh();
            }}
          />
        ) : (
          <>
            {/* KPI OVERVIEW CARDS */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total Events */}
              <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-[#625547]">
                  <span className="text-xs font-bold uppercase tracking-wider">Total Aktivasi Cabang</span>
                  <div className="w-8 h-8 rounded-lg bg-[#F4ECDF] text-[#4F5B2A] flex items-center justify-center">
                    <Calendar size={18} />
                  </div>
                </div>
                <div className="mt-2">
                  <div className="text-2xl font-black text-[#231B14]">{kpis.totalEvents} Event</div>
                  <div className="text-xs text-[#625547] mt-1 flex items-center gap-2">
                    <span className="text-[#4F5B2A] font-bold">{kpis.completedCount} Selesai</span>
                    <span>•</span>
                    <span className="text-[#B8892D] font-bold">{kpis.plannedCount} Rencana</span>
                  </div>
                </div>
                <div className="w-full bg-[#EDE4D3] h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="bg-[#4F5B2A] h-full rounded-full transition-all duration-300"
                    style={{ width: `${kpis.totalEvents ? (kpis.completedCount / kpis.totalEvents) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              {/* Card 2: Revenue Realization */}
              <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-[#625547]">
                  <span className="text-xs font-bold uppercase tracking-wider">Actual Event Sales</span>
                  <div className="w-8 h-8 rounded-lg bg-[#F4ECDF] text-[#B8892D] flex items-center justify-center">
                    <Banknote size={18} />
                  </div>
                </div>
                <div className="mt-2">
                  <div className="text-2xl font-black text-[#231B14]">{formatRupiah(kpis.totalActualRev)}</div>
                  <div className="text-xs text-[#625547] mt-1">
                    Target: <span className="font-semibold text-[#231B14]">{formatRupiah(kpis.totalTargetRev)}</span> ({kpis.revPercentage}%)
                  </div>
                </div>
                <div className="w-full bg-[#EDE4D3] h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="bg-[#B8892D] h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(kpis.revPercentage, 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Card 3: Box Sold */}
              <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-[#625547]">
                  <span className="text-xs font-bold uppercase tracking-wider">Volume Penjualan</span>
                  <div className="w-8 h-8 rounded-lg bg-[#FAF6EE] text-[#B8892D] flex items-center justify-center">
                    <Target size={18} />
                  </div>
                </div>
                <div className="mt-2">
                  <div className="text-2xl font-black text-[#231B14]">{kpis.totalActualBox} Box</div>
                  <div className="text-xs text-[#625547] mt-1">
                    Target: <span className="font-semibold text-[#231B14]">{kpis.totalTargetBox} Box</span> ({kpis.boxPercentage}%)
                  </div>
                </div>
                <div className="w-full bg-[#EDE4D3] h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="bg-[#B8892D] h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(kpis.boxPercentage, 100)}%` }}
                  ></div>
                </div>
              </div>

              {/* Card 4: Compliance & Verification */}
              <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between text-[#625547]">
                  <span className="text-xs font-bold uppercase tracking-wider">Verifikasi Aktivasi</span>
                  <div className="w-8 h-8 rounded-lg bg-[#F4ECDF] text-[#4F5B2A] flex items-center justify-center">
                    <ShieldCheck size={18} />
                  </div>
                </div>
                <div className="mt-2">
                  <div className="text-2xl font-black text-[#4F5B2A]">
                    {kpis.verifiedPercent}%
                  </div>
                  <div className="text-xs text-[#625547] mt-1 flex items-center gap-2">
                    <span className="text-[#4F5B2A] font-bold">{kpis.verifiedCount} Terverifikasi</span>
                    <span>•</span>
                    <span className="text-[#B8892D] font-bold">{kpis.unverifiedCount} Belum Verifikasi</span>
                  </div>
                </div>
                <div className="w-full bg-[#EDE4D3] h-1.5 rounded-full mt-3 overflow-hidden">
                  <div
                    className="bg-[#4F5B2A] h-full rounded-full transition-all duration-300"
                    style={{ width: `${kpis.verifiedPercent}%` }}
                  ></div>
                </div>
              </div>
            </section>

            {/* OUTLET RANKING LEADERBOARD (COLLAPSIBLE / QUICK BAR) */}
            <section className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-[#B8892D]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#625547] m-0">
                    Peringkat &amp; Kontribusi Sales / Penjualan per Outlet Cabang
                  </h3>
                </div>
                <span className="text-xs text-[#8C7D6E]">
                  Klik nama outlet untuk memfilter tabel di bawah
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {outletBreakdown.map((item, idx) => {
                  const isSelected = selectedOutlet === item.code;
                  return (
                    <button
                      key={item.code}
                      onClick={() => setSelectedOutlet(isSelected ? 'all' : item.code)}
                      className={`text-left p-3 rounded-lg border transition-all ${isSelected
                        ? 'bg-[#F4ECDF] border-[#B8892D] ring-2 ring-[#D8C9A8]'
                        : 'bg-[#FAF6EE] border-[#D8C9A8] hover:border-[#B8892D]'
                        }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-[#231B14]">
                          #{idx + 1} {item.name}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#D8C9A8] text-[#625547]">
                          {item.code}
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-[#4F5B2A]">
                        {formatRupiah(item.actualRev)}
                      </div>
                      <div className="text-[11px] text-[#625547] mt-0.5">
                        {item.completed} selesai dari {item.count} event
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. TABLE FILTER & TOOLBAR */}
            <section className="bg-white rounded-xl border border-[#D8C9A8] shadow-xs flex flex-col overflow-hidden">
              {/* Header Controls */}
              <div className="p-4 border-b border-[#D8C9A8] flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-white">
                {/* Search Input */}
                <div className="relative flex-1 max-w-md">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7D6E]" />
                  <input
                    type="text"
                    placeholder="Cari ID (cth: BPP2611-002), nama kegiatan, venue, atau PIC..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] text-[#231B14] outline-none transition-all placeholder:text-[#8C7D6E]"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C7D6E] hover:text-[#231B14]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Dropdown Filters */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Year Filter */}
                  <select
                    value={selectedYear}
                    onChange={e => setSelectedYear(e.target.value)}
                    className="text-xs py-2 px-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] font-semibold outline-none cursor-pointer focus:border-[#4F5B2A]"
                  >
                    <option value="all">Semua Tahun</option>
                    {availableYears.map(y => (
                      <option key={y} value={y}>Tahun {y}</option>
                    ))}
                  </select>

                  {/* Outlet Filter */}
                  <select
                    value={selectedOutlet}
                    onChange={e => setSelectedOutlet(e.target.value)}
                    className="text-xs py-2 px-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] font-semibold outline-none cursor-pointer focus:border-[#4F5B2A]"
                  >
                    <option value="all">Semua Cabang ({yearScopedEvents.length})</option>
                    {outlets.map(o => (
                      <option key={o.code} value={o.code}>
                        {o.name} ({o.code})
                      </option>
                    ))}
                  </select>

                  {/* Status Filter */}
                  <select
                    value={selectedStatus}
                    onChange={e => setSelectedStatus(e.target.value)}
                    className="text-xs py-2 px-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] font-semibold outline-none cursor-pointer focus:border-[#4F5B2A]"
                  >
                    <option value="all">Semua Status</option>
                    <option value="planned">Belum Verifikasi</option>
                    <option value="verified">Terverifikasi (Siap Realisasi)</option>
                    <option value="completed">Selesai Realisasi</option>
                    <option value="constraint">Ada Kendala Lapangan</option>
                  </select>

                  {/* Event Type Filter */}
                  <select
                    value={selectedType}
                    onChange={e => setSelectedType(e.target.value)}
                    className="text-xs py-2 px-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] font-semibold outline-none cursor-pointer focus:border-[#4F5B2A]"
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

                  {/* Reset filter button */}
                  {(selectedYear !== 'all' || selectedOutlet !== 'all' || selectedStatus !== 'all' || selectedType !== 'all' || searchQuery) && (
                    <button
                      onClick={() => {
                        setSelectedYear('all');
                        setSelectedOutlet('all');
                        setSelectedStatus('all');
                        setSelectedType('all');
                        setSearchQuery('');
                      }}
                      className="text-xs px-2.5 py-2 text-[#BE123C] hover:bg-[#FFF1F2] rounded-lg font-semibold transition-all"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* Table Count info */}
              <div className="bg-[#EDE4D3] px-4 py-2 border-b border-[#D8C9A8] flex items-center justify-between text-xs text-[#625547]">
                <div>
                  Menampilkan <span className="font-bold text-[#231B14]">{filteredEvents.length}</span> dari total{' '}
                  <span className="font-bold text-[#231B14]">{yearScopedEvents.length}</span> event aktivasi
                  {selectedYear !== 'all' && <span className="font-semibold text-[#4F5B2A]"> (Tahun {selectedYear})</span>}
                </div>
                {selectedOutlet !== 'all' && (
                  <span className="bg-[#FAF6EE] text-[#4F5B2A] font-bold px-2 py-0.5 rounded text-[11px] border border-[#D8C9A8]">
                    Filter Cabang: {outlets.find(o => o.code === selectedOutlet)?.name || selectedOutlet}
                  </span>
                )}
              </div>

              {/* Table Component */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#EDE4D3] text-[#231B14] font-bold uppercase tracking-wider text-[11px] border-b border-[#D8C9A8]">
                      <th className="py-3 px-4">ID Aktivasi</th>
                      <th className="py-3 px-4">Cabang &amp; Petugas</th>
                      <th className="py-3 px-4">Kegiatan &amp; Waktu</th>
                      <th className="py-3 px-4 text-right">Target Sales</th>
                      <th className="py-3 px-4 text-right">Actual Sales</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-center">Bukti 4 Foto</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8C9A8]">
                    {filteredEvents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-[#625547]">
                          Tidak ada laporan event yang sesuai dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filteredEvents.map(e => {
                        const hasRealization = e.status === 'completed' || !!e.realization;
                        const actualQty = e.realization?.actualQty ?? 0;
                        const actualRev = e.realization?.actualRevenue ?? 0;
                        const targetRatio = e.targetRevenue > 0 ? Math.round((actualRev / e.targetRevenue) * 100) : 0;
                        const hasConstraint = !!e.realization?.hasConstraint;

                        return (
                          <tr
                            key={e.id}
                            onClick={() => setInspectEvent(e)}
                            className="hover:bg-[#FAF6EE] cursor-pointer transition-colors"
                          >
                            {/* ID Aktivasi */}
                            <td className="py-3 px-4 font-mono font-bold text-[#4F5B2A] whitespace-nowrap">
                              {e.id}
                            </td>

                            {/* Cabang & PIC */}
                            <td className="py-3 px-4">
                              <div className="font-bold text-[#231B14] flex items-center gap-1.5">
                                <span>{e.outletName.replace('Amanda Brownies ', '')}</span>
                                <span className="text-[10px] bg-[#FAF6EE] text-[#4F5B2A] font-bold px-1.5 py-0.2 rounded border border-[#D8C9A8]">
                                  {e.outletId}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#625547]">
                                PIC: {(e.sdm || ['Petugas']).join(', ')}
                              </div>
                            </td>

                            {/* Kegiatan & Waktu */}
                            <td className="py-3 px-4 max-w-xs">
                              <div className="font-semibold text-[#231B14] truncate" title={e.title}>
                                {e.title}
                              </div>
                              <div className="text-[11px] text-[#625547] flex items-center gap-1 mt-0.5">
                                <span className="font-medium text-[#4F5B2A]">{e.type}</span>
                                <span>•</span>
                                <span>{e.date} ({e.time})</span>
                              </div>
                            </td>

                            {/* Target */}
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="font-semibold text-[#231B14]">{formatRupiah(e.targetRevenue)}</div>
                              <div className="text-[11px] text-[#625547]">{e.targetQty} Box</div>
                            </td>

                            {/* Realisasi */}
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              {hasRealization ? (
                                <>
                                  <div className="font-bold text-[#4F5B2A]">{formatRupiah(actualRev)}</div>
                                  <div className="text-[11px] text-[#231B14] font-medium flex items-center justify-end gap-1">
                                    <span>{actualQty} Box</span>
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                      targetRatio > 80 
                                        ? 'bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8]' 
                                        : 'bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]'
                                    }`}>
                                      {targetRatio}%
                                    </span>
                                  </div>
                                </>
                              ) : (
                                <span className="text-[#8C7D6E] italic">Belum realisasi</span>
                              )}
                            </td>

                            {/* Status */}
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              <div className="flex flex-col items-center gap-1">
                                {e.status === 'planned' ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#FFFBEB] text-[#B8892D] border border-[#FDE68A]">
                                    <Clock size={11} strokeWidth={2.5} /> Belum Verifikasi
                                  </span>
                                ) : e.status === 'verified' ? (
                                  <>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8]">
                                      <ShieldCheck size={11} strokeWidth={2.5} /> Terverifikasi
                                    </span>
                                    <span className="text-[10px] text-[#625547]">Tampil di outlet</span>
                                  </>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#FAF6EE] text-[#161C08] border border-[#D8C9A8]">
                                    <CheckCircle2 size={11} strokeWidth={2.5} /> Selesai
                                  </span>
                                )}

                                {hasConstraint && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
                                    <AlertTriangle size={10} /> Kendala
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Bukti 4 Foto */}
                            <td className="py-3 px-4 text-center whitespace-nowrap">
                              {hasRealization ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4F5B2A] bg-[#F4ECDF] px-2 py-1 rounded-md border border-[#D8C9A8]">
                                  <CheckCircle2 size={12} strokeWidth={2.5} /> 4/4 Lengkap
                                </span>
                              ) : (
                                <span className="text-[11px] text-[#8C7D6E] italic">
                                  {e.status === 'verified' ? 'Siap diisi' : 'Menunggu'}
                                </span>
                              )}
                            </td>

                            {/* Aksi */}
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                                <button
                                  onClick={() => setInspectEvent(e)}
                                  className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#231B14] border border-[#D8C9A8] transition-all flex items-center gap-1"
                                  title="Buka Laporan Lengkap"
                                >
                                  <Eye size={13} /> Detail
                                </button>

                                {!isReadOnly && e.status === 'planned' && (
                                  <button
                                    onClick={evt => handleVerify(evt, e.id)}
                                    disabled={verifyingId === e.id}
                                    className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#B8892D]/40 shadow-xs transition-all flex items-center gap-1"
                                    title="Verifikasi Aktivasi Ini Agar Muncul di Outlet"
                                  >
                                    <ShieldCheck size={13} /> {verifyingId === e.id ? '...' : 'Verifikasi'}
                                  </button>
                                )}

                                {!isReadOnly && (
                                  <button
                                    onClick={evt => handleDeleteEvent(evt, e)}
                                    disabled={deletingId === e.id}
                                    className="p-1.5 text-xs font-semibold rounded-md bg-white hover:bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3] transition-all flex items-center"
                                    title="Hapus Aktivasi Ini"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {/* 4. DETAIL INSPECTION MODAL DRAWER */}
      {inspectEvent && (
        <div className="fixed inset-0 z-50 bg-[#161C08]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-[#D8C9A8] max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-[#161C08] text-white p-5 flex items-center justify-between border-b border-[#353E1B]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#4F5B2A] border border-[#B8892D]/40 flex items-center justify-center text-[#FAF6EE] font-bold text-sm shadow-xs">
                  {inspectEvent.outletId}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#B8892D]">
                      {inspectEvent.id}
                    </span>
                    <span className="text-[11px] font-semibold bg-[#353E1B] text-[#D8C9A8] border border-[#B8892D]/30 px-2 py-0.5 rounded-full">
                      {inspectEvent.outletName}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-[#FAF6EE] m-0 mt-0.5 leading-snug">
                    {inspectEvent.title}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setInspectEvent(null)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-[#D8C9A8] hover:text-[#FAF6EE] flex items-center justify-center transition-all"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs text-[#231B14] bg-white">
              {isEditingEvent ? (
                <div className="bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8] space-y-3">
                  <div className="flex items-center justify-between border-b border-[#D8C9A8] pb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#4F5B2A] m-0 flex items-center gap-1.5">
                      <Pencil size={13} /> Edit Data Aktivasi (Akses Admin Area)
                    </h4>
                    <span className="text-[11px] text-[#625547]">ID: <b>{inspectEvent.id}</b></span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#625547] mb-1">Jenis Aktivasi</label>
                      <select
                        value={editForm.type}
                        onChange={e => setEditForm(prev => ({ ...prev, type: e.target.value }))}
                        className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs font-semibold text-[#231B14]"
                      >
                        {activationTypes.map(t => (
                          <option key={t.id} value={t.name}>{t.name}</option>
                        ))}
                        {!activationTypes.some(t => t.name === editForm.type) && editForm.type && (
                          <option value={editForm.type}>{editForm.type}</option>
                        )}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#625547] mb-1">Nama Kegiatan</label>
                      <input
                        value={editForm.title}
                        onChange={e => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                        className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#625547] mb-1">Lokasi Acara</label>
                      <input
                        value={editForm.location}
                        onChange={e => setEditForm(prev => ({ ...prev, location: e.target.value }))}
                        className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-[#625547] mb-1">Tanggal</label>
                        <input
                          type="date"
                          value={editForm.date}
                          onChange={e => setEditForm(prev => ({ ...prev, date: e.target.value }))}
                          className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#625547] mb-1">Jam Kegiatan</label>
                        <input
                          value={editForm.time}
                          onChange={e => setEditForm(prev => ({ ...prev, time: e.target.value }))}
                          className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#625547] mb-1">SDM Bertugas (pisah koma)</label>
                      <input
                        value={editForm.sdm}
                        onChange={e => setEditForm(prev => ({ ...prev, sdm: e.target.value }))}
                        className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-[#625547] mb-1">Target Qty (Box)</label>
                        <input
                          type="number"
                          min={0}
                          value={editForm.targetQty}
                          onChange={e => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setEditForm(prev => ({
                              ...prev,
                              targetQty: val,
                              targetRevenue: (val * 54000).toLocaleString('id-ID')
                            }));
                          }}
                          className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#625547] mb-1">Target Sales (Rp)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editForm.targetRevenue}
                          onChange={e => setEditForm(prev => ({ ...prev, targetRevenue: formatNominalInput(e.target.value) }))}
                          placeholder="0"
                          className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-[#4F5B2A] mb-1">Actual Qty (Box)</label>
                        <input
                          type="number"
                          min={0}
                          value={editForm.actualQty}
                          onChange={e => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setEditForm(prev => ({
                              ...prev,
                              actualQty: val,
                              actualRevenue: (val * 54000).toLocaleString('id-ID')
                            }));
                          }}
                          className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#4F5B2A] mb-1">Actual Sales (Rp)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={editForm.actualRevenue}
                          onChange={e => setEditForm(prev => ({ ...prev, actualRevenue: formatNominalInput(e.target.value) }))}
                          placeholder={inspectEvent.realization ? '0' : 'Kosongkan jika belum realisasi'}
                          className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#625547] mb-1">Evaluasi Realisasi</label>
                      <input
                        value={editForm.evaluasi}
                        onChange={e => setEditForm(prev => ({ ...prev, evaluasi: e.target.value }))}
                        placeholder="Catatan evaluasi realisasi..."
                        className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                      />
                    </div>
                    <div className="flex items-center gap-2 pt-5">
                      <input
                        id="admin-edit-constraint"
                        type="checkbox"
                        checked={editForm.hasConstraint}
                        onChange={e => setEditForm(prev => ({ ...prev, hasConstraint: e.target.checked }))}
                        className="rounded border-[#D8C9A8] accent-[#4F5B2A]"
                      />
                      <label htmlFor="admin-edit-constraint" className="text-[11px] font-bold text-[#625547] cursor-pointer">
                        Ada Kendala Cuaca / Lapangan
                      </label>
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-bold text-[#625547] mb-1">Keterangan</label>
                      <textarea
                        rows={2}
                        value={editForm.notes}
                        onChange={e => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                        className="w-full p-2 rounded-lg border border-[#D8C9A8] bg-white text-xs text-[#231B14]"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <>
              {/* Event Meta Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
                  <span className="text-[#625547] text-[11px] block font-medium">Jenis Aktivasi</span>
                  <b className="text-xs font-bold text-[#231B14] mt-0.5 block">{inspectEvent.type}</b>
                </div>
                <div className="p-3 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
                  <span className="text-[#625547] text-[11px] block font-medium">Waktu Pelaksanaan</span>
                  <b className="text-xs font-bold text-[#231B14] mt-0.5 block">{inspectEvent.date}</b>
                  <span className="text-[10.5px] text-[#625547]">{inspectEvent.time}</span>
                </div>
                <div className="p-3 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
                  <span className="text-[#625547] text-[11px] block font-medium">Lokasi Venue</span>
                  <b className="text-xs font-bold text-[#231B14] mt-0.5 block truncate" title={inspectEvent.location}>
                    {inspectEvent.location}
                  </b>
                </div>
                <div className="p-3 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8]">
                  <span className="text-[#625547] text-[11px] block font-medium">SDM Bertugas</span>
                  <b className="text-xs font-bold text-[#231B14] mt-0.5 block">
                    {(inspectEvent.sdm || ['Petugas']).join(', ')}
                  </b>
                </div>
              </div>

              {/* Target vs Realisasi Comparison */}
              <div className="bg-[#FAF6EE] p-4 rounded-xl border border-[#D8C9A8]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#625547] m-0 mb-3">
                  Perbandingan Target &amp; Hasil Realisasi Penjualan
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div className="bg-white p-3 rounded-lg border border-[#D8C9A8]">
                    <div className="text-[11px] text-[#625547]">Target Sales</div>
                    <div className="text-base font-extrabold text-[#231B14] mt-1">
                      {formatRupiah(inspectEvent.targetRevenue)}
                    </div>
                    <div className="text-xs text-[#625547] font-medium">{inspectEvent.targetQty} Box</div>
                  </div>

                  {(() => {
                    const inspectHasRealization = inspectEvent.status === 'completed' || !!inspectEvent.realization;
                    const inspectActualRev = inspectEvent.realization?.actualRevenue ?? 0;
                    const inspectActualQty = inspectEvent.realization?.actualQty ?? 0;
                    const inspectRatio = inspectEvent.targetRevenue > 0
                      ? Math.round((inspectActualRev / inspectEvent.targetRevenue) * 100)
                      : 0;
                    const isHigh = inspectRatio > 80;

                    return (
                      <>
                        <div className="bg-white p-3 rounded-lg border border-[#D8C9A8]">
                          <div className="text-[11px] text-[#4F5B2A] font-bold">Actual Sales</div>
                          {inspectHasRealization ? (
                            <>
                              <div className="text-base font-extrabold text-[#4F5B2A] mt-1">
                                {formatRupiah(inspectActualRev)}
                              </div>
                              <div className="text-xs text-[#4F5B2A] font-bold">
                                {inspectActualQty} Box
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-base font-extrabold text-[#8C7D6E] mt-1">-</div>
                              <div className="text-xs text-[#8C7D6E] italic">Belum realisasi</div>
                            </>
                          )}
                        </div>

                        <div className="bg-white p-3 rounded-lg border border-[#D8C9A8]">
                          <div className="text-[11px] text-[#625547]">Pencapaian Target</div>
                          {inspectHasRealization ? (
                            <>
                              <div className={`text-base font-extrabold mt-1 ${isHigh ? 'text-[#4F5B2A]' : 'text-[#DC2626]'}`}>
                                {inspectRatio}%
                              </div>
                              <div className="text-xs text-[#625547]">
                                {isHigh ? '✓ Target tercapai (>80%)' : 'Perlu ditingkatkan (≤80%)'}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="text-base font-extrabold text-[#8C7D6E] mt-1">-</div>
                              <div className="text-xs text-[#8C7D6E] italic">
                                {inspectEvent.status === 'verified' ? 'Menunggu realisasi outlet' : 'Menunggu pelaksanaan'}
                              </div>
                            </>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Catatan Lapangan & Evaluasi */}
              <div className="bg-white p-4 rounded-xl border border-[#D8C9A8]">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#625547] m-0 mb-2">
                  Evaluasi &amp; Catatan Lapangan PIC
                </h4>
                {inspectEvent.realization?.hasConstraint && (
                  <div className="mb-2 p-2 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[#B45309] font-semibold text-xs flex items-center gap-2">
                    <AlertTriangle size={15} />
                    <span>Ada Kendala Cuaca / Lapangan dilaporkan oleh PIC</span>
                  </div>
                )}
                <p className="text-xs text-[#231B14] leading-relaxed bg-[#FAF6EE] p-3 rounded-lg border border-[#EDE4D3] m-0">
                  {inspectEvent.realization?.evaluasi || inspectEvent.notes || 'Belum ada catatan evaluasi dari outlet.'}
                </p>
              </div>

              {/* 4 Bukti Verifikasi Foto Fisik */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#625547] m-0 flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-[#4F5B2A]" /> 4 Bukti Verifikasi Dokumentasi Fisik
                  </h4>
                  <span className="text-[11px] font-bold text-[#4F5B2A]">
                    {inspectEvent.realization ? '✓ 4 Berkas Terlampir' : 'Menunggu Pelaporan'}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {(() => {
                    const defaultCategories = [
                      { title: 'Foto Booth & Display', caption: 'Foto Booth & Display Kegiatan', icon: <Store size={18} /> },
                      { title: 'Suasana Acara', caption: 'Foto Suasana Kegiatan Acara', icon: <Sparkles size={18} /> },
                      { title: 'Foto Pengunjung', caption: 'Foto Peserta & Pengunjung', icon: <Users size={18} /> },
                      { title: 'Struk Nota Kasir Fisik', caption: 'Struk Nota Kasir Fisik', icon: <Receipt size={18} /> }
                    ];

                    const displayPhotos = defaultCategories.map((cat, idx) => {
                      const uploaded = inspectEvent.realization?.photos?.[idx];
                      return {
                        title: uploaded?.caption || cat.title,
                        caption: uploaded?.caption || cat.caption,
                        url: uploaded?.url || '',
                        icon: cat.icon
                      };
                    });

                    return displayPhotos.map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => {
                          if (item.url) setAdminPreviewPhoto(item);
                        }}
                        className={`p-2.5 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8] text-left transition-all ${item.url ? 'hover:border-[#4F5B2A] cursor-pointer group' : 'opacity-80'}`}
                        title={item.url ? 'Klik untuk memperbesar foto' : 'Belum ada foto'}
                      >
                        <div className="w-full h-24 rounded-lg overflow-hidden bg-[#EDE4D3] border border-[#E2D7C3] mb-2 relative flex items-center justify-center">
                          {item.url ? (
                            <>
                              <img
                                src={item.url}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                              <div className="absolute inset-0 bg-[#161C08]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[#FAF6EE]">
                                <div className="w-7 h-7 rounded-full bg-[#161C08]/80 flex items-center justify-center">
                                  <Eye size={14} />
                                </div>
                              </div>
                            </>
                          ) : (
                            <div className="text-[#8C7D6E]">
                              {item.icon}
                            </div>
                          )}
                        </div>
                        <div className="font-bold text-[#231B14] text-xs truncate">{item.title}</div>
                        <span className={`text-[10px] font-bold block mt-0.5 ${item.url ? 'text-[#4F5B2A]' : 'text-[#8C7D6E]'}`}>
                          {item.url ? '✓ Berkas Valid' : 'Belum Dilampirkan'}
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
                </>
              )}
            </div>

            {/* Modal Actions Footer */}
            <div className="bg-[#FAF6EE] px-6 py-4 border-t border-[#D8C9A8] flex items-center justify-between flex-wrap gap-2">
              <div className="text-xs text-[#625547]">
                ID Database: <code className="bg-[#EDE4D3] px-1 py-0.5 rounded font-mono text-[#231B14]">{inspectEvent.id}</code>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                {isEditingEvent ? (
                  <>
                    <button
                      onClick={() => setIsEditingEvent(false)}
                      disabled={savingEdit}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-[#D8C9A8] text-[#231B14] hover:bg-[#EDE4D3] transition-all"
                    >
                      Batal
                    </button>
                    <button
                      onClick={handleSaveAdminEdit}
                      disabled={savingEdit}
                      className="px-4 py-2 text-xs font-bold rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <Save size={14} />
                      {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setInspectEvent(null)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-[#D8C9A8] text-[#231B14] hover:bg-[#EDE4D3] transition-all"
                    >
                      Tutup
                    </button>

                    {!isReadOnly && (
                      <>
                        <button
                          onClick={e => handleDeleteEvent(e, inspectEvent)}
                          disabled={deletingId === inspectEvent.id}
                          className="px-3.5 py-2 text-xs font-bold rounded-lg bg-white border border-[#FECDD3] text-[#BE123C] hover:bg-[#FFF1F2] transition-all flex items-center gap-1.5"
                        >
                          <Trash2 size={14} />
                          {deletingId === inspectEvent.id ? 'Menghapus...' : 'Hapus'}
                        </button>
                        <button
                          onClick={startEditInspectEvent}
                          className="px-3.5 py-2 text-xs font-bold rounded-lg bg-white border border-[#B8892D] text-[#8C671D] hover:bg-[#F4ECDF] transition-all flex items-center gap-1.5"
                        >
                          <Pencil size={14} />
                          Edit Aktivasi &amp; Realisasi
                        </button>
                      </>
                    )}

                    {inspectEvent.status === 'planned' ? (
                      !isReadOnly ? (
                        <button
                          onClick={e => handleVerify(e, inspectEvent.id)}
                          disabled={verifyingId === inspectEvent.id}
                          className="px-4 py-2 text-xs font-bold rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#B8892D]/40 shadow-sm transition-all flex items-center gap-1.5"
                        >
                          <ShieldCheck size={15} />
                          {verifyingId === inspectEvent.id ? 'Memverifikasi...' : 'Verifikasi Aktivasi (Kirim ke Outlet)'}
                        </button>
                      ) : (
                        <span className="px-3.5 py-2 text-xs font-bold rounded-lg bg-[#FFFBEB] text-[#B8892D] border border-[#FDE68A] flex items-center gap-1.5">
                          <Clock size={15} /> Belum Verifikasi (View Only)
                        </span>
                      )
                    ) : inspectEvent.status === 'verified' ? (
                      <span className="px-3.5 py-2 text-xs font-bold rounded-lg bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8] flex items-center gap-1.5">
                        <ShieldCheck size={15} /> Aktivasi Terverifikasi
                      </span>
                    ) : (
                      <span className="px-3.5 py-2 text-xs font-bold rounded-lg bg-[#FAF6EE] text-[#161C08] border border-[#D8C9A8] flex items-center gap-1.5">
                        <CheckCircle2 size={15} /> Laporan Realisasi Selesai
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. DYNAMIC EXPORT FILTER MODAL */}
      <ExportFilterModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        events={events}
        currentUser={currentUser}
        onToast={onToast}
        defaultOutletId={selectedOutlet}
        defaultStatus={selectedStatus}
        defaultType={selectedType}
      />

      {/* 6. LIGHTBOX PREVIEW MODAL FOR ADMIN */}
      {adminPreviewPhoto && (
        <div
          className="fixed inset-0 bg-[#161C08]/85 z-[9999] flex flex-col items-center justify-center p-4"
          onClick={() => setAdminPreviewPhoto(null)}
        >
          <div
            className="relative max-w-3xl w-full max-h-[90vh] bg-[#161C08] border border-[#D8C9A8] rounded-xl overflow-hidden shadow-2xl flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#161C08] border-b border-[#D8C9A8]/20 flex items-center justify-between text-[#FAF6EE]">
              <div>
                <span className="font-bold text-sm block">{adminPreviewPhoto.title}</span>
                <span className="text-[11px] text-[#D8C9A8] opacity-80">{adminPreviewPhoto.caption}</span>
              </div>
              <button
                onClick={() => setAdminPreviewPhoto(null)}
                className="text-[#FAF6EE] hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                title="Tutup Pratinjau"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-3 bg-[#0D1005] flex items-center justify-center max-h-[72vh] overflow-auto">
              <img
                src={adminPreviewPhoto.url}
                alt={adminPreviewPhoto.title}
                className="max-w-full max-h-[70vh] object-contain rounded"
              />
            </div>
            <div className="px-5 py-3 bg-[#161C08] border-t border-[#D8C9A8]/20 flex items-center justify-between text-[#D8C9A8] text-xs">
              <span className="flex items-center gap-1.5 text-[#FAF6EE]">
                <ShieldCheck size={14} className="text-[#4F5B2A]" /> Dokumentasi Terverifikasi Sistem
              </span>
              <button
                onClick={() => setAdminPreviewPhoto(null)}
                className="px-4 py-1.5 bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] rounded-lg text-xs font-semibold transition-colors"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

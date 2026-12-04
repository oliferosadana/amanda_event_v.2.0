import React from 'react';
import { User, EventItem, StatsData, ScreenType } from '../types';
import { formatRupiah, getDateBox, getOutletActiveMonthTarget } from '../api';
import { 
  MapPin, 
  RefreshCw, 
  PlusCircle, 
  CheckCircle2, 
  Calendar, 
  BarChart3, 
  Target, 
  Users, 
  History, 
  Settings, 
  Banknote, 
  Clock, 
  AlertCircle,
  ShieldCheck, 
  ChevronRight, 
  ArrowUpRight
} from 'lucide-react';

interface HomeScreenProps {
  currentUser: User;
  events: EventItem[];
  semesterEvents?: EventItem[];
  stats: StatsData | null;
  onNavigate: (screen: ScreenType, eventId?: string) => void;
  onToast: (msg: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  currentUser,
  events,
  semesterEvents,
  stats,
  onNavigate,
  onToast
}) => {
  const now = new Date();
  const curMonthNum = now.getMonth() + 1; // 1 - 12
  const curYear = now.getFullYear();

  // Ambil target dinamis semester & bulanan
  const dynamicTarget = getOutletActiveMonthTarget(currentUser, curYear, curMonthNum);
  const actualRev = stats?.actualRevenue ?? 0;
  const targetRev = dynamicTarget.targetRevenue;
  const targetBox = dynamicTarget.targetBox;
  const semesterNum = dynamicTarget.semesterNum;
  const semesterTargetRev = dynamicTarget.semesterTargetRevenue;
  const semesterTargetBox = dynamicTarget.semesterTargetBox;
  const percentage = targetRev > 0 ? Math.round((actualRev / targetRev) * 100) : 0;
  const actualBox = stats?.actualBox ?? 0;

  // Aturan Visual Persentase Outlet:
  // 1% - 80%: Bar berwarna MERAH (#DC2626)
  // Melewati 80% dan sampai 100%+: Bar berwarna HIJAU (#4F5B2A)
  const isAchieved = percentage > 80;
  const barColor = isAchieved ? '#4F5B2A' : (percentage > 0 ? '#DC2626' : '#E2E8F0');

  const totalEvents = stats?.totalEvents ?? events.length;
  const completedEvents = stats?.completedEvents ?? events.filter(e => e.status === 'completed' || !!e.realization).length;
  const verifiedEvents = events.filter(e => e.status === 'verified' && !e.realization).length;
  const plannedEvents = stats?.plannedEvents ?? events.filter(e => e.status === 'planned').length;

  const latestCompletedEvent = events.find(e => e.status === 'completed' || !!e.realization);

  // Dynamic month label (e.g. "Nov 2026")
  const currentMonthName = now.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

  // Find nearest upcoming planned/verified event in this active month
  const upcomingEvent = events.find(e => e.status === 'verified' || e.status === 'planned') || null;
  const db = upcomingEvent ? getDateBox(upcomingEvent.date) : { day: '--', month: 'AKT' };

  // Dynamic greeting based on current local time
  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours >= 4 && hours < 11) return 'Selamat pagi';
    if (hours >= 11 && hours < 15) return 'Selamat siang';
    if (hours >= 15 && hours < 18) return 'Selamat sore';
    return 'Selamat malam';
  };

  // State & Data untuk Grafik Semester 6 Bulan
  const [showSemesterChart, setShowSemesterChart] = React.useState<boolean>(false);
  const semesterMonths = semesterNum === 1 ? [1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12];
  const shortMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const semesterMonthsData = React.useMemo(() => {
    const yearKey = String(curYear);
    const sem = semesterNum === 1 ? currentUser.yearlyTargets?.[yearKey]?.s1 : currentUser.yearlyTargets?.[yearKey]?.s2;
    const chartEvents = semesterEvents || events;

    return semesterMonths.map(m => {
      const monthTarget = sem?.months?.find(x => x.month === m);
      const tRev = monthTarget?.targetRevenue ?? currentUser.targetMonthlyRevenue ?? 10800000;
      const tBox = monthTarget?.targetBox ?? currentUser.targetMonthlyBox ?? 200;

      // Filter events in this month of curYear
      let aRev = 0;
      let aBox = 0;
      chartEvents.forEach(e => {
        if (!e.date) return;
        const eY = parseInt(e.date.slice(0, 4), 10);
        const eM = parseInt(e.date.slice(5, 7), 10);
        if (eY === curYear && eM === m) {
          const isDone = e.status === 'completed' || !!e.realization;
          if (isDone) {
            aRev += e.realization?.actualRevenue ?? (e.targetRevenue || 0);
            aBox += e.realization?.actualQty ?? (e.targetQty || 0);
          }
        }
      });

      const pct = tRev > 0 ? Math.round((aRev / tRev) * 100) : 0;
      const isDone = pct > 80;
      const color = isDone ? '#4F5B2A' : (pct > 0 ? '#DC2626' : '#94A3B8');

      return {
        month: m,
        name: shortMonthNames[m - 1],
        targetRev: tRev,
        actualRev: aRev,
        targetBox: tBox,
        actualBox: aBox,
        pct,
        isDone,
        color
      };
    });
  }, [currentUser, curYear, semesterNum, events, semesterEvents]);

  return (
    <section className="screen active" id="s-home">
      {/* PHONE HEADER */}
      <div className="p-head">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <img 
            src="/amanda_oval_logo.png" 
            alt="Amanda Brownies" 
            style={{ height: '26px', width: 'auto', objectFit: 'contain' }} 
          />
          <span style={{ fontSize: '10.5px', color: '#D8C9A8', fontWeight: 600, letterSpacing: '0.02em', background: 'rgba(216, 201, 168, 0.15)', padding: '2px 8px', borderRadius: '999px', border: '1px solid rgba(216, 201, 168, 0.25)' }}>
            Sales &amp; Marketing
          </span>
        </div>
        <div className="userrow">
          <div onClick={() => onNavigate('s-login')} style={{ cursor: 'pointer', flex: 1 }}>
            <small>{getGreeting()}</small>
            <b>{currentUser.role === 'admin' ? 'Admin' : 'PIC'}</b>
            <small>
              <MapPin size={11} strokeWidth={2.5} />
              {currentUser.outletName}
            </small>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button 
              className="iconbtn" 
              onClick={() => onNavigate('s-login')} 
              aria-label="Ganti Akun" 
              title="Ganti Akun Cepat"
            >
              <RefreshCw size={15} strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>

      {/* SUMMARY CARD DENGAN TARGET SEMESTER & ATURAN WARNA BAR */}
      <div className="summary">
        <div className="lbl">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Ringkasan • {currentMonthName}</span>
            <span style={{ fontSize: '9.5px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', background: 'rgba(216, 201, 168, 0.3)', color: '#4F5B2A' }}>
              Semester {semesterNum}
            </span>
          </div>
          <span 
            onClick={() => onNavigate('s-rencana')} 
            style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '2px' }}
          >
            Lihat Semua <ChevronRight size={13} />
          </span>
        </div>
        <div className="big">
          {formatRupiah(actualRev)} <small>/ target {formatRupiah(targetRev)}</small>
        </div>

        {/* Visual Bar: 1% s/d 80% MERAH (#DC2626), >80% HIJAU (#4F5B2A) */}
        <div className="bar" style={{ background: '#EDE4D3' }}>
          <i 
            style={{ 
              width: `${Math.min(percentage, 100)}%`,
              backgroundColor: barColor,
              transition: 'all 0.5s ease'
            }}
          ></i>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', marginTop: '6px' }}>
          <span style={{ fontWeight: 600, color: '#231B14' }}>
            Tercapai <b style={{ color: barColor }}>{percentage}%</b> • {actualBox} dari {targetBox} box
          </span>
          <span style={{
            fontSize: '10px',
            fontWeight: 700,
            padding: '2px 7px',
            borderRadius: '6px',
            background: isAchieved ? '#F4ECDF' : '#FEE2E2',
            color: isAchieved ? '#4F5B2A' : '#DC2626',
            border: `1px solid ${isAchieved ? '#D8C9A8' : '#FECACA'}`
          }}>
            {isAchieved ? '✓ Target Tercapai' : 'Perlu Ditingkatkan (≤80%)'}
          </span>
        </div>

        {/* Info Target Semester Outlet */}
        <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #EDE4D3', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10.5px', color: '#625547' }}>
          <span>Target Semester {semesterNum} (6 Bulan):</span>
          <b style={{ color: '#231B14' }}>{formatRupiah(semesterTargetRev)} ({semesterTargetBox} box)</b>
        </div>

        {/* Toggle Button Grafik Semester */}
        <div style={{ marginTop: '6px', textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => setShowSemesterChart(!showSemesterChart)}
            style={{
              background: showSemesterChart ? '#4F5B2A' : '#FAF6EE',
              color: showSemesterChart ? '#FAF6EE' : '#4F5B2A',
              border: '1px solid #D8C9A8',
              borderRadius: '8px',
              padding: '4px 10px',
              fontSize: '10.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.2s ease'
            }}
          >
            <BarChart3 size={12} />
            <span>{showSemesterChart ? 'Tutup Grafik Semester' : `Lihat Grafik Semester ${semesterNum}`}</span>
          </button>
        </div>

        {/* Visual Mini 6-Month Chart */}
        {showSemesterChart && (
          <div style={{ marginTop: '8px', padding: '10px', background: '#FAF6EE', borderRadius: '10px', border: '1px solid #D8C9A8' }}>
            <div style={{ fontSize: '10px', fontWeight: 700, color: '#625547', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', textTransform: 'uppercase' }}>
              <span>Progres 6 Bulan (Semester {semesterNum})</span>
              <span style={{ color: '#4F5B2A' }}>Tahun {curYear}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '6px', height: '105px', paddingTop: '8px', borderBottom: '1px solid #D8C9A8' }}>
              {semesterMonthsData.map(item => {
                const maxVal = Math.max(...semesterMonthsData.map(d => Math.max(d.targetRev, d.actualRev)), 12000000);
                const targetH = Math.max(Math.round((item.targetRev / maxVal) * 75), 8);
                const actualH = Math.max(Math.round((item.actualRev / maxVal) * 75), item.actualRev > 0 ? 6 : 2);

                return (
                  <div key={item.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                    <span style={{ 
                      fontSize: '8.5px', 
                      fontWeight: 700, 
                      color: item.pct > 80 ? '#047857' : (item.pct > 0 ? '#DC2626' : '#625547'),
                      background: item.pct > 80 ? '#ECFDF5' : (item.pct > 0 ? '#FEE2E2' : '#EDE4D3'),
                      padding: '1px 3px',
                      borderRadius: '3px'
                    }}>
                      {item.pct}%
                    </span>

                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '75px', width: '100%', maxWidth: '30px', justifyContent: 'center' }}>
                      {/* Actual */}
                      <div 
                        style={{ 
                          width: '50%', 
                          height: `${actualH}px`, 
                          backgroundColor: item.color, 
                          borderRadius: '3px 3px 0 0',
                          transition: 'height 0.3s ease'
                        }} 
                        title={`Realisasi: ${formatRupiah(item.actualRev)}`}
                      />
                      {/* Target */}
                      <div 
                        style={{ 
                          width: '50%', 
                          height: `${targetH}px`, 
                          backgroundColor: '#D8C9A8', 
                          border: '1px solid rgba(184, 137, 45, 0.6)', 
                          borderRadius: '3px 3px 0 0' 
                        }} 
                        title={`Target: ${formatRupiah(item.targetRev)}`}
                      />
                    </div>

                    <span style={{ fontSize: '9px', fontWeight: item.month === curMonthNum ? 800 : 600, color: item.month === curMonthNum ? '#4F5B2A' : '#231B14' }}>
                      {item.name}
                      {item.month === curMonthNum && '•'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', fontSize: '9px', color: '#625547' }}>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '2px', background: '#4F5B2A' }}></span>
                <span>&gt;80% Hijau</span>
                <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '2px', background: '#DC2626' }}></span>
                <span>≤80% Merah</span>
                <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '2px', background: '#D8C9A8', border: '1px solid #B8892D' }}></span>
                <span>Target</span>
              </div>
              <span style={{ fontStyle: 'italic' }}>• Bulan aktif</span>
            </div>
          </div>
        )}

        <div className="minirow">
          <div><b>{totalEvents}</b><span>Aktivasi bulan ini</span></div>
          <div><b>{completedEvents}</b><span>Sudah realisasi</span></div>
          <div><b>{plannedEvents}</b><span>Menunggu jadwal</span></div>
        </div>
      </div>

      {/* 4 QUICK ACTIONS */}
      <div className="quick">
        {currentUser.role === 'admin' ? (
          <button onClick={() => onNavigate('s-admin')}>
            <span className="qic">
              <ShieldCheck size={20} strokeWidth={2} />
            </span>
            Panel Admin
          </button>
        ) : (
          <button onClick={() => onNavigate('s-buat')}>
            <span className="qic">
              <PlusCircle size={20} strokeWidth={2} />
            </span>
            Buat Rencana
          </button>
        )}
        <button onClick={() => onNavigate('s-realisasi')}>
          <span className="qic">
            <CheckCircle2 size={20} strokeWidth={2} />
          </span>
          Realisasi
        </button>
        <button onClick={() => onNavigate('s-rencana')}>
          <span className="qic">
            <Calendar size={20} strokeWidth={2} />
          </span>
          Jadwal
        </button>
        <button onClick={() => onNavigate('s-history')}>
          <span className="qic">
            <History size={20} strokeWidth={2} />
          </span>
          History
        </button>
      </div>

      {/* MENU AKTIVASI (3 GRID NON-DUPLIKAT) */}
      <div className="sec">
        <div className="sec-head">
          <h4>Menu Aktivasi</h4>
        </div>
        <div className="gridmenu" style={{ padding: 0, gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button onClick={() => onToast(`Target outlet: ${targetBox} box / bulan`)}>
            <span className="gic"><Target size={18} strokeWidth={2} /></span>
            Target
          </button>
          <button onClick={() => onToast(`Tim outlet ${currentUser.outletName.replace('Amanda Brownies ', '')}: ${(currentUser.sdmList || ['Nabila dkk.']).join(', ')}`)}>
            <span className="gic"><Users size={18} strokeWidth={2} /></span>
            Tim Outlet
          </button>
          <button onClick={() => onNavigate('s-profil')}>
            <span className="gic"><Settings size={18} strokeWidth={2} /></span>
            Lainnya
          </button>
        </div>
      </div>

      {/* AKTIVASI TERDEKAT */}
      <div className="sec">
        <div className="sec-head">
          <h4>Aktivasi Terdekat</h4>
          <button onClick={() => onNavigate('s-rencana')} style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
            Lihat Semua <ChevronRight size={13} />
          </button>
        </div>
        {upcomingEvent ? (
          <button className="card" onClick={() => onNavigate('s-detail-rencana', upcomingEvent.id)}>
            <div className="act-top">
              <div className="datebox">
                <b>{db.day}</b>
                <span>{db.month}</span>
              </div>
              <div style={{ flex: 1 }}>
                <h5>{upcomingEvent.title}</h5>
                <p>{upcomingEvent.type} • {upcomingEvent.location}<br />{upcomingEvent.date} • {upcomingEvent.time}</p>
              </div>
            </div>
            <div className="meta">
              <span><Target size={12} strokeWidth={2.2} /> Target {upcomingEvent.targetQty} Box</span>
              <span><Banknote size={12} strokeWidth={2.2} /> {formatRupiah(upcomingEvent.targetRevenue)}</span>
              <span className="badge b-wait"><Clock size={11} strokeWidth={2.2} /> Menunggu Pelaksanaan</span>
            </div>
          </button>
        ) : (
          <div style={{ padding: '16px', textAlign: 'center', color: '#625547', fontSize: '12px', background: '#FAF6EE', borderRadius: '12px', border: '1px solid #D8C9A8' }}>
            Belum ada rencana aktivasi tersisa untuk bulan {currentMonthName}.
          </div>
        )}
      </div>

      {/* PERLU DIBUAT REALISASI */}
      <div className="sec">
        <div className="sec-head">
          <h4>Perlu Dibuat Realisasi</h4>
        </div>
        {upcomingEvent ? (
          <button 
            className="card" 
            onClick={() => onNavigate('s-form-realisasi', upcomingEvent.id)} 
            style={{ border: '1px solid #FDE68A', background: '#FFFDF5' }}
          >
            <div className="act-top">
              <div className="datebox" style={{ background: '#FEF3C7', color: '#B45309', borderColor: '#FCD34D' }}>
                <AlertCircle size={20} strokeWidth={2.2} style={{ margin: '2px auto 0' }} />
                <span style={{ fontSize: '9px', marginTop: '2px' }}>SEGERA</span>
              </div>
              <div style={{ flex: 1 }}>
                <h5>{upcomingEvent.id} — Lengkapi Report Realisasi</h5>
                <p>Isi hasil penjualan, evaluasi kendala, dan lampirkan 4 bukti dokumentasi kegiatan.</p>
              </div>
            </div>
            <div className="meta" style={{ borderColor: '#FEF3C7' }}>
              <span className="badge b-wait" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                Isi Form Realisasi <ArrowUpRight size={12} />
              </span>
            </div>
          </button>
        ) : (
          <div style={{ padding: '14px', textAlign: 'center', color: '#4F5B2A', fontSize: '12px', background: '#FAF6EE', borderRadius: '12px', border: '1px solid #D8C9A8', fontWeight: 600 }}>
            ✓ Seluruh laporan realisasi bulan {currentMonthName} telah lengkap
          </div>
        )}
      </div>
    </section>
  );
};

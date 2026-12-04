import React from 'react';
import { ScreenType, User } from '../types';
import { Home, ClipboardList, CheckCircle2, User as UserIcon, Plus } from 'lucide-react';

interface BottomNavProps {
  currentScreen: ScreenType;
  currentUser?: User;
  onNavigate: (screen: ScreenType) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, currentUser, onNavigate }) => {
  const isAdmin = currentUser?.role === 'admin';
  const isHome = currentScreen === 's-home' || currentScreen === 's-admin';
  const isRencana = currentScreen === 's-rencana' || currentScreen === 's-detail-rencana';
  const isRealisasi = currentScreen === 's-realisasi' || currentScreen === 's-detail-realisasi';
  const isProfil = currentScreen === 's-profil';

  // Navigation for Admin role (Monitoring & Oversight - No Add Event Button)
  if (isAdmin) {
    return (
      <nav className="bnav" aria-label="Navigasi Admin" style={{ justifyContent: 'space-around' }}>
        <button 
          className={currentScreen === 's-admin' ? 'on' : ''} 
          onClick={() => onNavigate('s-admin')}
          title="Panel Admin"
        >
          <Home size={19} strokeWidth={currentScreen === 's-admin' ? 2.3 : 1.8} />
          <span>Admin</span>
        </button>

        <button 
          className={isRencana ? 'on' : ''} 
          onClick={() => onNavigate('s-rencana')}
          title="Laporan Aktivasi Cabang"
        >
          <ClipboardList size={19} strokeWidth={isRencana ? 2.3 : 1.8} />
          <span>Aktivasi</span>
        </button>

        <button 
          className={isRealisasi ? 'on' : ''} 
          onClick={() => onNavigate('s-realisasi')}
          title="Laporan Realisasi Cabang"
        >
          <CheckCircle2 size={19} strokeWidth={isRealisasi ? 2.3 : 1.8} />
          <span>Realisasi</span>
        </button>

        <button 
          className={isProfil ? 'on' : ''} 
          onClick={() => onNavigate('s-profil')}
          title="Profil Admin"
        >
          <UserIcon size={19} strokeWidth={isProfil ? 2.3 : 1.8} />
          <span>Saya</span>
        </button>
      </nav>
    );
  }

  // Navigation for PIC Outlet (Includes Add Plan FAB Button)
  return (
    <nav className="bnav" aria-label="Navigasi Utama">
      <button 
        className={isHome ? 'on' : ''} 
        data-nav="s-home" 
        onClick={() => onNavigate('s-home')}
        title="Beranda"
      >
        <Home size={19} strokeWidth={isHome ? 2.3 : 1.8} />
        <span>Beranda</span>
      </button>

      <button 
        className={isRencana ? 'on' : ''} 
        data-nav="s-rencana" 
        onClick={() => onNavigate('s-rencana')}
        title="Aktivasi"
      >
        <ClipboardList size={19} strokeWidth={isRencana ? 2.3 : 1.8} />
        <span>Aktivasi</span>
      </button>

      {/* FLOATING ACTION BUTTON (+) FOR OUTLET ONLY */}
      <button 
        className="fab" 
        onClick={() => onNavigate('s-buat')} 
        aria-label="Buat rencana baru"
        title="Buat Rencana Baru"
      >
        <Plus size={22} strokeWidth={2.5} />
      </button>

      <button 
        style={{ marginLeft: '52px' }} 
        className={isRealisasi ? 'on' : ''} 
        data-nav="s-realisasi" 
        onClick={() => onNavigate('s-realisasi')}
        title="Realisasi"
      >
        <CheckCircle2 size={19} strokeWidth={isRealisasi ? 2.3 : 1.8} />
        <span>Realisasi</span>
      </button>

      <button 
        className={isProfil ? 'on' : ''} 
        data-nav="s-profil" 
        onClick={() => onNavigate('s-profil')}
        title="Saya"
      >
        <UserIcon size={19} strokeWidth={isProfil ? 2.3 : 1.8} />
        <span>Saya</span>
      </button>
    </nav>
  );
};

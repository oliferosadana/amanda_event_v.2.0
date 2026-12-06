import React, { useState, useEffect, useMemo } from 'react';
import { User, EventItem, StatsData, ScreenType, UserRole } from './types';
import { fetchEvents, fetchStats, fetchUsers, createEvent, updateEvent, generateEventId } from './api';
import { HomeScreen } from './components/HomeScreen';
import { PlanListScreen } from './components/PlanListScreen';
import { PlanDetailScreen } from './components/PlanDetailScreen';
import { PlanFormModal } from './components/PlanFormModal';
import { RealizationListScreen } from './components/RealizationListScreen';
import { RealizationDetailScreen } from './components/RealizationDetailScreen';
import { RealizationFormModal } from './components/RealizationFormModal';
import { HistoryScreen } from './components/HistoryScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminDesktopPortal } from './components/AdminDesktopPortal';
import { ProfileScreen } from './components/ProfileScreen';
import { LoginScreen } from './components/LoginScreen';
import { BottomNav } from './components/BottomNav';
import { InstallPwaModal, BeforeInstallPromptEvent } from './components/InstallPwaModal';

const SESSION_USER_KEY = 'amanda_session_user';
const SESSION_SCREEN_KEY = 'amanda_session_screen';
const SESSION_EVENT_KEY = 'amanda_session_event_id';

function getSavedUser(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.username && parsed.role) return parsed as User;
  } catch {
    // ignore corrupted storage
  }
  return null;
}

function getSavedScreen(user: User | null): ScreenType {
  if (!user) return 's-login';
  const isPortalUser = user.role === 'admin' || user.role === 'viewer';
  try {
    const saved = localStorage.getItem(SESSION_SCREEN_KEY) as ScreenType | null;
    if (saved && saved !== 's-login') {
      if (isPortalUser && saved === 's-buat') return 's-admin';
      return saved;
    }
  } catch {
    // ignore
  }
  return isPortalUser ? 's-admin' : 's-home';
}

export function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => getSavedUser());
  const [currentRole, setCurrentRole] = useState<UserRole>(() => getSavedUser()?.role || 'pic');
  const [currentScreen, setCurrentScreen] = useState<ScreenType>(() => getSavedScreen(getSavedUser()));
  const [selectedEventId, setSelectedEventId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_EVENT_KEY);
    } catch {
      return null;
    }
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [installModalOpen, setInstallModalOpen] = useState<boolean>(false);
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isPwaInstalled, setIsPwaInstalled] = useState<boolean>(() => {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    );
  });

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPwaPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsPwaInstalled(true);
      setDeferredPwaPrompt(null);
      setInstallModalOpen(false);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // Toast helper
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(null);
    }, 2500);
  };

  // Load data from backend
  const loadData = async (userToUse?: User | null) => {
    const targetUser = userToUse || currentUser;
    if (!targetUser) return;
    try {
      const evs = await fetchEvents(
        targetUser.username,
        targetUser.role === 'pic' ? (targetUser.outletId || undefined) : undefined,
        true
      );
      setEvents(evs);
      const st = await fetchStats(targetUser.username);
      setStats(st);
    } catch (err) {
      console.error('loadData error:', err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadData(currentUser);
    } else {
      setEvents([]);
      setStats(null);
    }
  }, [currentUser?.username]);

  // Sync latest user profile/targets from backend on initial mount if restored from session
  useEffect(() => {
    if (!currentUser) return;
    fetchUsers()
      .then((users) => {
        const fresh = users.find(
          (u) => u.username.toLowerCase() === currentUser.username.toLowerCase()
        );
        if (fresh) {
          setCurrentUser(fresh);
          localStorage.setItem(SESSION_USER_KEY, JSON.stringify(fresh));
        }
      })
      .catch(() => {
        // ignore network errors on background sync
      });
  }, []);

  // Handle Login
  const handleLogin = (user: User) => {
    const isPortalUser = user.role === 'admin' || user.role === 'viewer';
    const nextScreen: ScreenType = isPortalUser ? 's-admin' : 's-home';
    setCurrentUser(user);
    setCurrentRole(user.role);
    setCurrentScreen(nextScreen);
    setSelectedEventId(null);
    try {
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
      localStorage.setItem(SESSION_SCREEN_KEY, nextScreen);
      localStorage.removeItem(SESSION_EVENT_KEY);
    } catch {
      // ignore storage quota errors
    }
    loadData(user);
    const vp = document.getElementById('viewport');
    if (vp) vp.scrollTop = 0;
  };

  // Handle Logout / Reset to Login Screen
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentScreen('s-login');
    setSelectedEventId(null);
    try {
      localStorage.removeItem(SESSION_USER_KEY);
      localStorage.removeItem(SESSION_SCREEN_KEY);
      localStorage.removeItem(SESSION_EVENT_KEY);
    } catch {
      // ignore
    }
    showToast('Berhasil keluar dari akun');
  };

  const handleNavigate = (screen: ScreenType, eventId?: string) => {
    if (screen === 's-login') {
      handleLogout();
      return;
    }
    if (!currentUser) {
      setCurrentScreen('s-login');
      return;
    }
    // Admin is only for oversight and monitoring, not for adding branch plans
    if (screen === 's-buat' && (currentUser.role === 'admin' || currentUser.role === 'viewer')) {
      showToast('Akun Admin / View Only tidak dapat menambah rencana kegiatan cabang.');
      return;
    }
    if (eventId) {
      setSelectedEventId(eventId);
      try {
        localStorage.setItem(SESSION_EVENT_KEY, eventId);
      } catch {
        // ignore
      }
    }
    setCurrentScreen(screen);
    try {
      localStorage.setItem(SESSION_SCREEN_KEY, screen);
    } catch {
      // ignore
    }
    const vp = document.getElementById('viewport');
    if (vp) vp.scrollTop = 0;
  };

  // Submit new plan
  const handleCreatePlan = async (formData: any): Promise<boolean> => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') {
      showToast('Admin tidak dapat membuat kegiatan cabang.');
      return false;
    }
    const enrichedPayload = {
      ...formData,
      outletId: formData.outletId || currentUser.outletId || 'BPP',
      outletName: formData.outletName || currentUser.outletName
    };
    const newEvent = await createEvent(currentUser.username, enrichedPayload);
    if (newEvent) {
      setEvents(prev => [newEvent, ...prev]);
      await loadData(currentUser);
      return true;
    }
    const localEvent: EventItem = {
      ...formData,
      outletId: currentUser.outletId || 'BPP',
      outletName: currentUser.outletName,
      createdBy: currentUser.username,
      status: 'planned',
      realization: null,
      createdAt: new Date().toISOString()
    };
    setEvents(prev => [localEvent, ...prev]);
    return true;
  };

  // Update existing plan (outlet only allowed when status === 'planned')
  const handleUpdatePlan = async (eventId: string, formData: any): Promise<boolean> => {
    if (!currentUser) return false;
    const res = await updateEvent(currentUser.username, eventId, formData);
    if (res.success && res.event) {
      setEvents(prev => prev.map(e => (e.id === res.event!.id ? res.event! : e)));
      await loadData(currentUser);
      return true;
    }
    showToast(res.message || 'Gagal memperbarui rencana aktivasi');
    return false;
  };

  // Sequence ID format [KODE][YY][MM]-[00X] (e.g. BPP2611-002)
  const todayStr = new Date().toISOString().split('T')[0];
  const nextId = currentUser ? generateEventId(currentUser.outletId || 'BPP', todayStr, events) : '';
  const selectedEvent = events.find(e => e.id.toUpperCase() === (selectedEventId || '').toUpperCase()) || events[0] || null;

  // Filter events for User Outlet: only display events in the current active month (YYYY-MM)
  // When month rolls over, previous month records are hidden on outlet view to keep the UI clean
  const currentMonthStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const outletEvents = useMemo(() => {
    if (!currentUser || currentUser.role === 'admin') {
      return events;
    }
    return events.filter(e => {
      if (!e.date) return false;
      return e.date.startsWith(currentMonthStr);
    });
  }, [events, currentUser, currentMonthStr]);

  // 1. DEDICATED RESPONSIVE DESKTOP PORTAL VIEW (FOR ADMIN & VIEW-ONLY VIEWER)
  if (currentUser && (currentUser.role === 'admin' || currentUser.role === 'viewer') && currentScreen !== 's-login') {
    return (
      <div className="desktop-scroll-wrapper">
        <AdminDesktopPortal
          currentUser={currentUser}
          events={events}
          onNavigate={handleNavigate}
          onRefresh={() => loadData(currentUser)}
          onToast={showToast}
        />
        {/* Floating Toast */}
        <div className={`toast ${toastMsg ? 'show' : ''}`} style={{ position: 'fixed', bottom: '24px' }}>
          {toastMsg || 'Tersimpan'}
        </div>
        <InstallPwaModal
          isOpen={installModalOpen}
          onClose={() => setInstallModalOpen(false)}
          onToast={showToast}
          deferredPrompt={deferredPwaPrompt}
          isInstalled={isPwaInstalled}
          onClearPrompt={() => setDeferredPwaPrompt(null)}
        />
      </div>
    );
  }

  // 2. MOBILE PHONE VIEW (FOR PIC OUTLET USERS & INITIAL LOGIN SCREEN)
  return (
    <div className="app-container">
      {/* MOBILE PHONE APP VIEW */}
      <div className="phone">
        <div className="screen-wrap">
          {/* SCROLLABLE VIEWPORT */}
          <div className="viewport" id="viewport">
            {(!currentUser || currentScreen === 's-login') && (
              <LoginScreen
                currentUser={currentUser || undefined}
                onLogin={handleLogin}
                onToast={showToast}
                onCancel={currentUser ? () => handleNavigate(currentUser.role === 'admin' ? 's-admin' : 's-home') : undefined}
                onOpenInstallModal={!isPwaInstalled ? () => setInstallModalOpen(true) : undefined}
              />
            )}

            {currentUser && currentScreen === 's-home' && (
              <HomeScreen
                currentUser={currentUser}
                events={outletEvents}
                semesterEvents={events}
                stats={stats}
                onNavigate={handleNavigate}
                onToast={showToast}
              />
            )}

            {currentUser && currentScreen === 's-rencana' && (
              <PlanListScreen
                currentUser={currentUser}
                events={outletEvents}
                onNavigate={handleNavigate}
                onToast={showToast}
              />
            )}

            {currentUser && currentScreen === 's-detail-rencana' && (
              <PlanDetailScreen
                currentUser={currentUser}
                event={selectedEvent}
                onNavigate={handleNavigate}
              />
            )}

            {currentUser && currentScreen === 's-buat' && (
              <PlanFormModal
                currentUser={currentUser}
                events={events}
                nextId={nextId}
                onNavigate={handleNavigate}
                onSubmit={handleCreatePlan}
                onToast={showToast}
              />
            )}

            {currentUser && currentScreen === 's-edit-rencana' && selectedEvent && selectedEvent.status === 'planned' && (
              <PlanFormModal
                currentUser={currentUser}
                events={events}
                editingEvent={selectedEvent}
                onNavigate={handleNavigate}
                onSubmit={(formData) => handleUpdatePlan(selectedEvent.id, formData)}
                onToast={showToast}
              />
            )}

            {currentUser && currentScreen === 's-realisasi' && (
              <RealizationListScreen
                currentUser={currentUser}
                events={outletEvents}
                onNavigate={handleNavigate}
                onToast={showToast}
              />
            )}

            {currentUser && currentScreen === 's-history' && (
              <HistoryScreen
                currentUser={currentUser}
                events={events}
                onNavigate={handleNavigate}
              />
            )}

            {currentUser && currentScreen === 's-detail-realisasi' && (
              <RealizationDetailScreen
                currentUser={currentUser}
                event={selectedEvent}
                onNavigate={handleNavigate}
                onToast={showToast}
              />
            )}

            {currentUser && currentScreen === 's-form-realisasi' && (
              <RealizationFormModal
                currentUser={currentUser}
                event={selectedEvent}
                onNavigate={handleNavigate}
                onToast={showToast}
                onSuccess={() => loadData(currentUser)}
              />
            )}

            {currentUser && currentScreen === 's-profil' && (
              <ProfileScreen
                currentUser={currentUser}
                events={events}
                onNavigate={handleNavigate}
                onToast={showToast}
                onOpenInstallModal={() => setInstallModalOpen(true)}
                isPwaInstalled={isPwaInstalled}
              />
            )}
          </div>

          {/* FLOATING TOAST */}
          <div className={`toast ${toastMsg ? 'show' : ''}`} id="toast">
            {toastMsg || 'Tersimpan'}
          </div>

          {/* BOTTOM NAVIGATION WITH FAB (+) (STICKY BOTTOM FOR OUTLET) */}
          {currentUser && currentScreen !== 's-login' && (
            <BottomNav
              currentScreen={currentScreen}
              currentUser={currentUser}
              onNavigate={handleNavigate}
            />
          )}
        </div>
      </div>

      {/* INSTALL PWA MODAL (RENDERED OUTSIDE PHONE CLIP CONTAINER) */}
      <InstallPwaModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        onToast={showToast}
        deferredPrompt={deferredPwaPrompt}
        isInstalled={isPwaInstalled}
        onClearPrompt={() => setDeferredPwaPrompt(null)}
      />
    </div>
  );
}

export default App;

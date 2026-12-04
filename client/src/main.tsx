import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Terjadi kesalahan saat memuat aplikasi.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[AppErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', background: '#F5EFE3', color: '#231B14', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'sans-serif' }}>
          <div style={{ maxWidth: '420px', width: '100%', background: '#FFFFFF', border: '1px solid #D8C9A8', borderRadius: '16px', padding: '20px', textAlign: 'center' }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '16px', fontWeight: 800 }}>Gagal Memuat Aplikasi</h2>
            <p style={{ margin: '0 0 14px', fontSize: '12px', color: '#625547', wordBreak: 'break-word' }}>
              {this.state.errorMessage}
            </p>
            <button
              onClick={() => {
                try {
                  localStorage.removeItem('amanda_session_user');
                  localStorage.removeItem('amanda_session_screen');
                  localStorage.removeItem('amanda_session_event_id');
                } catch {}
                window.location.reload();
              }}
              style={{ background: '#4F5B2A', color: '#FAF6EE', border: 'none', borderRadius: '10px', padding: '10px 16px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
            >
              Reset Sesi &amp; Muat Ulang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Register PWA Service Worker for Android / mobile app experience
if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        reg.update().catch(() => {});
        console.log('[PWA] Service Worker terdaftar dengan scope:', reg.scope);
      })
      .catch((err) => {
        console.warn('[PWA] Service Worker gagal terdaftar:', err);
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);

import React, { useState } from 'react';
import { User } from '../types';
import { loginUser } from '../api';
import {
  Store,
  ShieldCheck,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  ChevronLeft,
  Smartphone
} from 'lucide-react';

interface LoginScreenProps {
  onLogin: (user: User) => void;
  onToast: (msg: string) => void;
  currentUser?: User;
  onCancel?: () => void;
  onOpenInstallModal?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  onToast,
  currentUser,
  onCancel,
  onOpenInstallModal
}) => {
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) {
      setErrorMessage('Username atau Kode Outlet wajib diisi');
      return;
    }
    if (!passwordInput) {
      setErrorMessage('Password wajib diisi');
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const result = await loginUser(usernameInput.trim(), passwordInput);
      if (result.success && result.user) {
        onLogin(result.user);
        onToast(`Selamat datang, ${result.user.name}!`);
      } else {
        setErrorMessage(result.message || 'Username atau password tidak sesuai.');
        onToast('Autentikasi gagal');
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('Terjadi gangguan koneksi ke server autentikasi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="screen active" id="s-login" style={{ paddingBottom: '32px' }}>
      {/* BRAND LOGIN HEADER (AMANDA ARTISAN PALETTE) */}
      <div
        style={{
          background: '#161C08',
          color: '#fff',
          padding: '28px 20px 24px',
          borderRadius: '0 0 24px 24px',
          boxShadow: '0 6px 20px rgba(22, 28, 8, 0.25)',
          borderBottom: '1px solid rgba(216, 201, 168, 0.3)',
          position: 'relative'
        }}
      >
        {onCancel && (
          <button
            className="back"
            onClick={onCancel}
            title="Kembali"
            style={{
              position: 'absolute',
              top: '16px',
              left: '16px',
              color: '#231B14',
              background: '#F5EFE3',
              border: '1px solid #D8C9A8',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
            }}
          >
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>
        )}

        <div style={{ textAlign: 'center', marginTop: onCancel ? '10px' : '0' }}>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '0 auto 14px' }}>
            <img
              src="/amanda_oval_logo.png"
              alt="Amanda Brownies"
              style={{
                height: '68px',
                width: 'auto',
                maxWidth: '190px',
                objectFit: 'contain',
                filter: 'drop-shadow(0 4px 14px rgba(0, 0, 0, 0.35))'
              }}
            />
          </div>
          <h2 style={{ margin: '0 0 4px', fontSize: '19px', fontWeight: 800, letterSpacing: '-0.02em', color: '#F5EFE3' }}>
            Amanda Brownies Kalimantan
          </h2>
          <p style={{ margin: 0, fontSize: '12.5px', color: '#D8C9A8', opacity: 0.95 }}>
            A6 Sales &amp; Marketing Portal
          </p>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              marginTop: '12px',
              background: 'rgba(216, 201, 168, 0.18)',
              border: '1px solid rgba(216, 201, 168, 0.35)',
              padding: '4px 14px',
              borderRadius: '999px',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.02em',
              color: '#F5EFE3'
            }}
          >
            <ShieldCheck size={14} strokeWidth={2.2} color="#D19F39" />
            Autentikasi Resmi Perusahaan
          </div>
        </div>
      </div>

      {/* LOGIN CREDENTIAL FORM */}
      <div style={{ padding: '20px 16px 0' }}>
        <div
          style={{
            background: '#fff',
            borderRadius: '16px',
            border: '1px solid #D8C9A8',
            boxShadow: '0 2px 10px rgba(35, 27, 20, 0.05)',
            padding: '20px 16px'
          }}
        >
          <div style={{ marginBottom: '16px', textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '15px', fontWeight: 700, color: '#231B14' }}>
              Masuk ke Akun Anda
            </h3>
            <p style={{ margin: 0, fontSize: '12px', color: '#625547' }}>
              Silakan masukkan kredensial akun outlet atau admin pusat
            </p>
          </div>

          {errorMessage && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: '10px',
                color: '#DC2626',
                fontSize: '12px',
                marginBottom: '16px',
                fontWeight: 600
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-4">
            {/* Username / Outlet Code Field */}
            <div className="field" style={{ marginBottom: '14px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, fontSize: '12px', color: '#4A3E33', marginBottom: '6px' }}>
                <UserIcon size={14} className="text-[#4F5B2A]" /> Username / Kode Outlet
              </label>
              <input
                type="text"
                autoComplete="username"
                placeholder="Contoh: balikpapan atau admin"
                value={usernameInput}
                onChange={e => setUsernameInput(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid #D8C9A8',
                  background: '#FAF6EE',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#231B14',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Password Field */}
            <div className="field" style={{ marginBottom: '18px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, fontSize: '12px', color: '#4A3E33', marginBottom: '6px' }}>
                <Lock size={14} className="text-[#4F5B2A]" /> Kata Sandi (Password)
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi Anda"
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 40px 10px 12px',
                    borderRadius: '10px',
                    border: '1px solid #D8C9A8',
                    background: '#FAF6EE',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: '#231B14',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#8C7D6E',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                  title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="cta"
              style={{
                width: '100%',
                margin: '0',
                padding: '12px',
                borderRadius: '10px',
                background: '#4F5B2A',
                color: '#fff',
                fontSize: '13px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(79, 91, 42, 0.35)',
                border: '1px solid rgba(216, 201, 168, 0.4)',
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? (
                <span>Memverifikasi kredensial...</span>
              ) : (
                <>
                  <span>Masuk ke Sistem</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Security & Access Info */}
          <div
            style={{
              marginTop: '18px',
              padding: '12px',
              borderRadius: '10px',
              background: '#FAF6EE',
              border: '1px solid #D8C9A8',
              fontSize: '11px',
              color: '#625547',
              lineHeight: 1.5,
              display: 'flex',
              gap: '8px',
              alignItems: 'flex-start'
            }}
          >
            <Lock size={15} color="#B8892D" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <b style={{ color: '#231B14' }}>Akses Terbatas:</b> Portal ini dikhususkan bagi PIC Outlet Cabang resmi &amp; Tim Marketing Pusat PT Amanda Brownies. Seluruh aktivitas terekam dalam log sistem.
            </div>
          </div>

          {/* Quick PWA Install Button on Login */}
          {onOpenInstallModal && (
            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <button
                type="button"
                onClick={onOpenInstallModal}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #D8C9A8',
                  color: '#4F5B2A',
                  fontSize: '12px',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.03)'
                }}
              >
                <Smartphone size={15} color="#4F5B2A" />
                <span>Pasang Aplikasi di HP (Android / iOS)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

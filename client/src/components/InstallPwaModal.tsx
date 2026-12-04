import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Smartphone, 
  X, 
  CheckCircle2, 
  ChevronRight, 
  Info, 
  Share2, 
  MoreVertical, 
  PlusSquare,
  Sparkles,
  ExternalLink
} from 'lucide-react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface InstallPwaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToast?: (msg: string) => void;
  deferredPrompt?: BeforeInstallPromptEvent | null;
  isInstalled?: boolean;
  onClearPrompt?: () => void;
}

export const InstallPwaModal: React.FC<InstallPwaModalProps> = ({
  isOpen,
  onClose,
  onToast,
  deferredPrompt: externalPrompt,
  isInstalled: externalInstalled,
  onClearPrompt
}) => {
  const [activeTab, setActiveTab] = useState<'android' | 'ios'>('android');
  const [localPrompt, setLocalPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [localInstalled, setLocalInstalled] = useState<boolean>(false);

  const deferredPrompt = externalPrompt !== undefined ? externalPrompt : localPrompt;
  const isInstalled = externalInstalled !== undefined ? externalInstalled : localInstalled;

  useEffect(() => {
    if (externalPrompt !== undefined && externalInstalled !== undefined) {
      return;
    }

    // Check if already running as installed PWA (standalone)
    const isStandalone = 
      window.matchMedia('(display-mode: standalone)').matches || 
      (window.navigator as any).standalone === true;
    
    if (isStandalone) {
      setLocalInstalled(true);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setLocalPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setLocalInstalled(true);
      setLocalPrompt(null);
      if (onToast) onToast('Aplikasi Amanda Brownies berhasil dipasang di HP!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [onToast, externalPrompt, externalInstalled]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      return;
    }
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        if (onToast) onToast('Memasang aplikasi ke layar utama HP...');
        onClose();
      }
      if (onClearPrompt) {
        onClearPrompt();
      } else {
        setLocalPrompt(null);
      }
    } catch (err) {
      console.warn('Install prompt error:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <div 
        className="bg-[#FAF6EE] border border-[#D8C9A8] rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-[#161C08] text-[#FAF6EE] flex items-center justify-between border-b border-[#353E1B]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#4F5B2A] flex items-center justify-center text-[#FAF6EE] shadow-xs">
              <Smartphone size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base leading-tight">Pasang Aplikasi di HP</h3>
              <p className="text-[11px] text-[#D8C9A8]">Jadikan seperti aplikasi Android tanpa buka browser</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#D8C9A8] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-4 text-[#231B14]">
          {/* App Card Preview */}
          <div className="bg-white rounded-xl p-3.5 border border-[#D8C9A8] flex items-center gap-3.5 shadow-xs">
            <img 
              src="/icons/icon-192x192.png" 
              alt="Logo Amanda" 
              className="w-14 h-14 rounded-2xl shadow-xs border border-[#EDE4D3] object-contain bg-[#FAF6EE] p-1 flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-[#231B14] truncate">Amanda Brownies</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-sm bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8]">
                  PWA
                </span>
              </div>
              <p className="text-xs text-[#625547] truncate">Sistem Aktivasi Sales Event</p>
              <div className="flex items-center gap-2 mt-1 text-[11px] text-[#4F5B2A] font-medium">
                <span className="flex items-center gap-1">
                  <CheckCircle2 size={12} className="text-[#4F5B2A]" /> Layar Penuh
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 size={12} className="text-[#4F5B2A]" /> Ringan &amp; Cepat
                </span>
              </div>
            </div>
          </div>

          {/* Quick Direct Install Button (If supported by Android Chrome) */}
          {deferredPrompt && !isInstalled && (
            <button
              onClick={handleInstallClick}
              className="w-full py-3 px-4 rounded-xl bg-[#4F5B2A] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:bg-[#353E1B] active:scale-[0.98] transition-all"
            >
              <Download size={18} />
              <span>Pasang Aplikasi Sekarang</span>
            </button>
          )}

          {isInstalled && (
            <div className="p-3 bg-[#EAF2D8] border border-[#A4C268] rounded-xl flex items-center gap-2.5 text-xs text-[#2A4010]">
              <CheckCircle2 size={18} className="text-[#4F5B2A] flex-shrink-0" />
              <span>Aplikasi sudah terpasang di HP Anda dan siap digunakan dari layar utama.</span>
            </div>
          )}

          {/* Platform Tab Switcher */}
          <div className="flex rounded-lg bg-[#EDE4D3] p-1 text-xs font-bold">
            <button
              onClick={() => setActiveTab('android')}
              className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'android'
                  ? 'bg-white text-[#231B14] shadow-xs'
                  : 'text-[#625547] hover:text-[#231B14]'
              }`}
            >
              <span>Android (Google Chrome)</span>
            </button>
            <button
              onClick={() => setActiveTab('ios')}
              className={`flex-1 py-1.5 rounded-md flex items-center justify-center gap-1.5 transition-all ${
                activeTab === 'ios'
                  ? 'bg-white text-[#231B14] shadow-xs'
                  : 'text-[#625547] hover:text-[#231B14]'
              }`}
            >
              <span>iPhone / iOS (Safari)</span>
            </button>
          </div>

          {/* Step by Step Guide */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#625547] flex items-center gap-1.5">
              <Sparkles size={13} className="text-[#B8892D]" />
              <span>Cara Pasang ke Layar Utama HP:</span>
            </h4>

            {activeTab === 'android' ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#161C08] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <span className="font-bold text-[#231B14]">Buka di Google Chrome</span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Buka tautan sistem Amanda Brownies ini menggunakan browser <strong>Google Chrome</strong> di HP Anda.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#161C08] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <span className="font-bold text-[#231B14] flex items-center gap-1">
                      Ketuk Titik Tiga <MoreVertical size={13} className="inline text-[#4F5B2A]" />
                    </span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Ketuk ikon menu titik tiga di sudut kanan atas browser Chrome Anda.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#161C08] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <span className="font-bold text-[#231B14]">Pilih "Instal aplikasi" / "Tambahkan ke Layar Utama"</span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Cari menu <em>"Tambahkan ke Layar utama"</em> atau <em>"Instal aplikasi"</em> (Add to Home screen).</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#4F5B2A] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    4
                  </div>
                  <div>
                    <span className="font-bold text-[#4F5B2A]">Konfirmasi "Instal"</span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Ketuk <strong>Instal</strong>. Ikon aplikasi Amanda Brownies akan langsung terpasang di menu utama HP Anda dan dapat dibuka tanpa bar browser!</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#161C08] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    1
                  </div>
                  <div>
                    <span className="font-bold text-[#231B14]">Buka di Safari iPhone</span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Buka tautan ini menggunakan browser <strong>Safari</strong> bawaan iOS.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#161C08] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    2
                  </div>
                  <div>
                    <span className="font-bold text-[#231B14] flex items-center gap-1">
                      Ketuk Tombol Bagikan <Share2 size={13} className="inline text-[#4F5B2A]" />
                    </span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Ketuk tombol <strong>Share / Bagikan</strong> (ikon kotak dengan panah atas) di menu bawah Safari.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#161C08] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    3
                  </div>
                  <div>
                    <span className="font-bold text-[#231B14] flex items-center gap-1">
                      Pilih "Tambah ke Layar Utama" <PlusSquare size={13} className="inline text-[#4F5B2A]" />
                    </span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Gulir ke bawah dan pilih <strong>"Add to Home Screen"</strong> (Tambah ke Layar Utama).</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 bg-white p-2.5 rounded-xl border border-[#D8C9A8]">
                  <div className="w-5 h-5 rounded-full bg-[#4F5B2A] text-white flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    4
                  </div>
                  <div>
                    <span className="font-bold text-[#4F5B2A]">Ketuk "Tambah"</span>
                    <p className="text-[#625547] text-[11px] mt-0.5">Ketuk tombol <strong>Tambah (Add)</strong> di pojok kanan atas. Aplikasi siap digunakan!</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Keuntungan Menggunakan Aplikasi PWA */}
          <div className="bg-[#EDE4D3]/60 rounded-xl p-3 border border-[#D8C9A8] space-y-1.5 text-[11px] text-[#625547]">
            <div className="font-bold text-[#231B14] flex items-center gap-1.5">
              <Info size={13} className="text-[#4F5B2A]" />
              <span>Keuntungan Pasang di HP:</span>
            </div>
            <ul className="list-disc list-inside space-y-0.5 pl-1">
              <li>Membuka aplikasi langsung dari beranda HP dalam 1 kali ketuk.</li>
              <li>Tampilan bersih layar penuh (Full Screen) tanpa bilah URL browser.</li>
              <li>Akses input rencana, realisasi, dan upload dokumentasi foto lebih nyaman.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#EDE4D3] border-t border-[#D8C9A8] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white border border-[#D8C9A8] text-xs font-bold text-[#231B14] hover:bg-[#FAF6EE] transition-all"
          >
            Mengerti &amp; Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

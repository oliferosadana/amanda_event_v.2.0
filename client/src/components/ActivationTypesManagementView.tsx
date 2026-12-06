import React, { useState, useEffect, useMemo } from 'react';
import { User, ActivationType } from '../types';
import { 
  fetchActivationTypes, 
  createActivationType, 
  updateActivationType, 
  deleteActivationType 
} from '../api';
import { 
  Layers, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Target, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  RefreshCw, 
  Store, 
  ShoppingBag, 
  Gift, 
  Users, 
  Award, 
  Sparkles, 
  MapPin, 
  Megaphone, 
  Flag, 
  Calendar,
  Coffee,
  Music,
  Check,
  Tag,
  Eye,
  Info,
  AlertCircle
} from 'lucide-react';

interface ActivationTypesManagementViewProps {
  currentUser: User;
  onToast: (msg: string) => void;
  onTypesUpdated?: () => void;
}

// Icon helper map
const ICON_COMPONENTS: Record<string, React.ComponentType<{ size?: number | string; className?: string; style?: React.CSSProperties }>> = {
  Store,
  ShoppingBag,
  Gift,
  Users,
  Award,
  Sparkles,
  MapPin,
  Megaphone,
  Flag,
  Calendar,
  Coffee,
  Music,
  Layers,
  Tag
};

const COLOR_PRESETS = [
  { label: 'Artisan Olive', value: '#4F5B2A', bg: '#F4ECDF', border: '#D8C9A8' },
  { label: 'Caramel Gold', value: '#B8892D', bg: '#FAF6EE', border: '#D8C9A8' },
  { label: 'Hijau Emerald', value: '#059669', bg: '#ECFDF5', border: '#A7F3D0' },
  { label: 'Kuning Amber', value: '#D97706', bg: '#FFFBEB', border: '#FDE68A' },
  { label: 'Espresso Cocoa', value: '#231B14', bg: '#EDE4D3', border: '#D8C9A8' },
  { label: 'Ungu Royal', value: '#7C3AED', bg: '#F5F3FF', border: '#DDD6FE' },
  { label: 'Merah Rose', value: '#DC2626', bg: '#FEF2F2', border: '#FECACA' },
  { label: 'Teal Segar', value: '#0D9488', bg: '#F0FDFA', border: '#99F6E4' }
];

export const ActivationTypesManagementView: React.FC<ActivationTypesManagementViewProps> = ({
  currentUser,
  onToast,
  onTypesUpdated
}) => {
  const [types, setTypes] = useState<ActivationType[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Modal State
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editId, setEditId] = useState<string>('');
  const [deleteModalItem, setDeleteModalItem] = useState<ActivationType | null>(null);

  // Form State
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    icon: string;
    color: string;
    isActive: boolean;
  }>({
    name: '',
    description: '',
    icon: 'Store',
    color: '#4F5B2A',
    isActive: true
  });

  const [submitting, setSubmitting] = useState<boolean>(false);

  // Load Activation Types
  const loadTypes = async () => {
    setLoading(true);
    const data = await fetchActivationTypes();
    setTypes(data);
    setLoading(false);
  };

  useEffect(() => {
    loadTypes();
  }, []);

  // Filtered types
  const filteredTypes = useMemo(() => {
    return types.filter(t => {
      if (statusFilter === 'active' && !t.isActive) return false;
      if (statusFilter === 'inactive' && t.isActive) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = t.name.toLowerCase().includes(q);
        const matchDesc = (t.description || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [types, statusFilter, searchQuery]);

  // Aggregate stats
  const stats = useMemo(() => {
    const total = types.length;
    const activeCount = types.filter(t => t.isActive).length;
    const inactiveCount = total - activeCount;
    const totalEventsUsed = types.reduce((acc, curr) => acc + (curr.eventCount || 0), 0);
    return { total, activeCount, inactiveCount, totalEventsUsed };
  }, [types]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditId('');
    setFormData({
      name: '',
      description: '',
      icon: 'Store',
      color: '#4F5B2A',
      isActive: true
    });
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item: ActivationType) => {
    setIsEditing(true);
    setEditId(item.id);
    setFormData({
      name: item.name,
      description: item.description || '',
      icon: item.icon || 'Store',
      color: item.color || '#4F5B2A',
      isActive: item.isActive !== undefined ? item.isActive : true
    });
    setModalOpen(true);
  };

  // Submit Create or Edit Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      onToast('Nama jenis aktivasi wajib diisi');
      return;
    }

    try {
      setSubmitting(true);
      if (isEditing) {
        const res = await updateActivationType(currentUser.username, editId, formData);
        if (res.success) {
          onToast(`Jenis aktivasi '${formData.name}' berhasil diperbarui`);
          setModalOpen(false);
          await loadTypes();
          if (onTypesUpdated) onTypesUpdated();
        } else {
          onToast(res.message || 'Gagal memperbarui jenis aktivasi');
        }
      } else {
        const res = await createActivationType(currentUser.username, formData);
        if (res.success) {
          onToast(`Jenis aktivasi '${formData.name}' berhasil ditambahkan`);
          setModalOpen(false);
          await loadTypes();
          if (onTypesUpdated) onTypesUpdated();
        } else {
          onToast(res.message || 'Gagal menambahkan jenis aktivasi');
        }
      }
    } catch (err) {
      console.error(err);
      onToast('Terjadi kesalahan sistem');
    } finally {
      setSubmitting(false);
    }
  };

  // Quick Toggle Active Status
  const handleQuickToggleActive = async (item: ActivationType) => {
    try {
      const updatedStatus = !item.isActive;
      const res = await updateActivationType(currentUser.username, item.id, { isActive: updatedStatus });
      if (res.success) {
        onToast(`Status '${item.name}' diubah menjadi ${updatedStatus ? 'Aktif' : 'Non-aktif'}`);
        await loadTypes();
        if (onTypesUpdated) onTypesUpdated();
      } else {
        onToast(res.message || 'Gagal mengubah status');
      }
    } catch (err) {
      console.error(err);
      onToast('Gagal mengubah status');
    }
  };

  // Handle Delete Confirmation
  const handleConfirmDelete = async () => {
    if (!deleteModalItem) return;
    try {
      setSubmitting(true);
      const res = await deleteActivationType(currentUser.username, deleteModalItem.id);
      if (res.success) {
        onToast(res.message || `Jenis aktivasi '${deleteModalItem.name}' berhasil dihapus`);
        setDeleteModalItem(null);
        await loadTypes();
        if (onTypesUpdated) onTypesUpdated();
      } else {
        onToast(res.message || 'Gagal menghapus jenis aktivasi');
      }
    } catch (err) {
      console.error(err);
      onToast('Terjadi kesalahan saat menghapus');
    } finally {
      setSubmitting(false);
    }
  };

  const renderIcon = (iconName: string, size = 18, className = '') => {
    const Component = ICON_COMPONENTS[iconName] || Store;
    return <Component size={size} className={className} />;
  };

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-200">
      {/* 1. TOP STATS OVERVIEW CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Types */}
        <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#625547] block">
              Total Jenis Aktivasi
            </span>
            <div className="text-2xl font-black text-[#231B14] mt-1">{stats.total}</div>
            <div className="text-xs text-[#625547] mt-0.5">Kategori master program</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F4ECDF] text-[#4F5B2A] flex items-center justify-center">
            <Layers size={20} />
          </div>
        </div>

        {/* Active Types */}
        <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#625547] block">
              Status Aktif
            </span>
            <div className="text-2xl font-black text-[#4F5B2A] mt-1">{stats.activeCount}</div>
            <div className="text-xs text-[#625547] mt-0.5">Siap dipilih di form cabang</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F4ECDF] text-[#4F5B2A] flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
        </div>

        {/* Total Usage in Events */}
        <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#625547] block">
              Total Penggunaan
            </span>
            <div className="text-2xl font-black text-[#B8892D] mt-1">{stats.totalEventsUsed} Event</div>
            <div className="text-xs text-[#625547] mt-0.5">Tercatat di riwayat cabang</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF6EE] text-[#B8892D] flex items-center justify-center">
            <Tag size={20} />
          </div>
        </div>

        {/* Inactive Types */}
        <div className="bg-white rounded-xl p-4 border border-[#D8C9A8] shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#625547] block">
              Status Non-aktif
            </span>
            <div className="text-2xl font-black text-[#8C7D6E] mt-1">{stats.inactiveCount}</div>
            <div className="text-xs text-[#625547] mt-0.5">Diarsipkan dari form cabang</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EDE4D3] text-[#8C7D6E] flex items-center justify-center">
            <AlertCircle size={20} />
          </div>
        </div>
      </section>

      {/* 2. TABLE / CARD LIST SECTION */}
      <section className="bg-white rounded-xl border border-[#D8C9A8] shadow-xs overflow-hidden flex flex-col">
        {/* Table Controls Header */}
        <div className="p-4 border-b border-[#D8C9A8] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2 flex-1">
            {/* Search Box */}
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7D6E]" />
              <input
                type="text"
                placeholder="Cari jenis aktivasi atau deskripsi..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] placeholder-[#8C7D6E] focus:bg-white focus:border-[#4F5B2A] outline-none transition-all"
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

            {/* Status Filter */}
            <div className="flex items-center bg-[#EDE4D3] p-0.5 rounded-lg border border-[#D8C9A8] text-xs">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  statusFilter === 'all'
                    ? 'bg-white text-[#231B14] shadow-xs'
                    : 'text-[#625547] hover:text-[#231B14]'
                }`}
              >
                Semua ({types.length})
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  statusFilter === 'active'
                    ? 'bg-white text-[#4F5B2A] shadow-xs'
                    : 'text-[#625547] hover:text-[#4F5B2A]'
                }`}
              >
                Aktif ({types.filter(t => t.isActive).length})
              </button>
              <button
                onClick={() => setStatusFilter('inactive')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-all ${
                  statusFilter === 'inactive'
                    ? 'bg-white text-[#DC2626] shadow-xs'
                    : 'text-[#625547] hover:text-[#DC2626]'
                }`}
              >
                Non-aktif ({types.filter(t => !t.isActive).length})
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => { loadTypes(); onToast('Data jenis aktivasi dimuat ulang'); }}
              disabled={loading}
              className="p-2 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#625547] hover:text-[#231B14] transition-all"
              title="Muat Ulang"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin text-[#4F5B2A]' : ''} />
            </button>

            {currentUser.role === 'admin' && (
              <button
                onClick={handleOpenCreate}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#B8892D]/40 text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                <Plus size={15} />
                <span>Tambah Jenis Aktivasi</span>
              </button>
            )}
          </div>
        </div>

        {/* Count notification bar */}
        <div className="bg-[#EDE4D3] px-4 py-2 border-b border-[#D8C9A8] flex items-center justify-between text-xs text-[#625547]">
          <div>
            Menampilkan <span className="font-bold text-[#231B14]">{filteredTypes.length}</span> dari total{' '}
            <span className="font-bold text-[#231B14]">{types.length}</span> jenis aktivasi
          </div>
          <div className="flex items-center gap-1 text-[11px] text-[#625547]">
            <Info size={13} className="text-[#4F5B2A]" />
            <span>Jenis aktivasi aktif akan langsung muncul di dropdown formulir cabang</span>
          </div>
        </div>

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#EDE4D3] text-[#231B14] font-bold uppercase tracking-wider text-[11px] border-b border-[#D8C9A8]">
                <th className="py-3 px-4">Jenis Aktivasi</th>
                <th className="py-3 px-4">Deskripsi Program</th>
                <th className="py-3 px-4 text-center">Riwayat Penggunaan</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8C9A8]">
              {filteredTypes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#625547]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Layers size={32} className="text-[#D8C9A8]" />
                      <span className="font-medium">Tidak ada jenis aktivasi yang cocok dengan kriteria pencarian.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTypes.map(item => {
                  const preset = COLOR_PRESETS.find(p => p.value.toLowerCase() === item.color.toLowerCase()) || {
                    value: item.color,
                    bg: '#FAF6EE',
                    border: '#D8C9A8'
                  };

                  return (
                    <tr key={item.id} className="hover:bg-[#FAF6EE] transition-colors">
                      {/* Name with Icon Badge */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shadow-xs shrink-0"
                            style={{ backgroundColor: item.color }}
                          >
                            {renderIcon(item.icon, 18, 'text-white')}
                          </div>
                          <div>
                            <div className="font-bold text-[#231B14] text-xs flex items-center gap-1.5">
                              <span>{item.name}</span>
                              <span 
                                className="text-[10px] font-bold px-1.5 py-0.2 rounded-md"
                                style={{ backgroundColor: preset.bg, color: preset.value, border: `1px solid ${preset.border}` }}
                              >
                                {item.id}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-[#8C7D6E] font-mono mt-0.5">
                              Ikon: {item.icon} • Warna: {item.color}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="py-3 px-4 max-w-sm">
                        <p className="text-xs text-[#231B14] line-clamp-2 leading-relaxed m-0" title={item.description}>
                          {item.description || <span className="text-[#8C7D6E] italic">Belum ada deskripsi</span>}
                        </p>
                      </td>

                      {/* Usage Count */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                          (item.eventCount || 0) > 0 
                            ? 'bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8]' 
                            : 'bg-[#EDE4D3] text-[#625547] border border-[#D8C9A8]'
                        }`}>
                          <Tag size={12} />
                          {item.eventCount || 0} Event
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => currentUser.role === 'admin' && handleQuickToggleActive(item)}
                          disabled={currentUser.role !== 'admin'}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                            currentUser.role === 'admin' ? 'cursor-pointer' : 'cursor-default opacity-85'
                          } ${
                            item.isActive
                              ? 'bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8] hover:bg-[#EDE4D3]'
                              : 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEE2E2]'
                          }`}
                          title={currentUser.role === 'admin' ? 'Klik untuk mengaktifkan / menonaktifkan' : 'Mode View Only'}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${item.isActive ? 'bg-[#4F5B2A]' : 'bg-[#DC2626]'}`}></span>
                          {item.isActive ? 'Aktif' : 'Non-aktif'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {currentUser.role === 'viewer' ? (
                          <span className="text-[11px] text-[#8C7D6E] italic">View Only</span>
                        ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-xs font-semibold rounded-lg bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#231B14] border border-[#D8C9A8] transition-all cursor-pointer"
                            title="Edit Jenis Aktivasi"
                          >
                            <Edit2 size={13} />
                          </button>

                          <button
                            onClick={() => setDeleteModalItem(item)}
                            className="p-1.5 text-xs font-semibold rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] transition-all cursor-pointer"
                            title="Hapus Jenis Aktivasi"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. MODAL FORM: CREATE / EDIT */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#161C08]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-[#D8C9A8] max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-[#161C08] text-white p-5 flex items-center justify-between border-b border-[#353E1B]">
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-xs border border-[#B8892D]/40"
                  style={{ backgroundColor: formData.color }}
                >
                  {renderIcon(formData.icon, 20, 'text-white')}
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#FAF6EE] m-0">
                    {isEditing ? 'Edit Jenis Aktivasi' : 'Tambah Jenis Aktivasi Baru'}
                  </h2>
                  <p className="text-xs text-[#D8C9A8] m-0 mt-0.5">
                    {isEditing ? `Perbarui data untuk kategori ${formData.name}` : 'Buat kategori program aktivasi sales baru untuk cabang'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-[#D8C9A8] hover:text-[#FAF6EE] flex items-center justify-center transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <form onSubmit={handleSubmitForm} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-[#231B14] bg-white">
              {/* Nama Jenis Aktivasi */}
              <div>
                <label className="font-bold text-[#231B14] block mb-1.5">
                  Nama Jenis Aktivasi <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Roadshow Kampus / Car Free Day"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] font-semibold text-[#231B14] outline-none focus:bg-white focus:border-[#4F5B2A] transition-all"
                />
              </div>

              {/* Deskripsi Kegiatan */}
              <div>
                <label className="font-bold text-[#231B14] block mb-1.5">
                  Deskripsi Panduan Aktivasi
                </label>
                <textarea
                  rows={2}
                  placeholder="Jelaskan karakteristik kegiatan, kriteria lokasi, dan tujuan aktivasi ini..."
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] outline-none focus:bg-white focus:border-[#4F5B2A] transition-all"
                />
              </div>

              {/* Pilihan Ikon */}
              <div>
                <label className="font-bold text-[#231B14] block mb-2">
                  Pilih Ikon Representatif
                </label>
                <div className="grid grid-cols-6 sm:grid-cols-7 gap-2">
                  {Object.keys(ICON_COMPONENTS).map(iconKey => {
                    const isSelected = formData.icon === iconKey;
                    return (
                      <button
                        type="button"
                        key={iconKey}
                        onClick={() => setFormData({ ...formData, icon: iconKey })}
                        className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#F4ECDF] border-[#4F5B2A] text-[#4F5B2A] shadow-xs ring-2 ring-[#4F5B2A]/20'
                            : 'bg-[#FAF6EE] border-[#D8C9A8] text-[#625547] hover:bg-[#EDE4D3] hover:text-[#231B14]'
                        }`}
                        title={iconKey}
                      >
                        {renderIcon(iconKey, 20)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pilihan Warna Tema */}
              <div>
                <label className="font-bold text-[#231B14] block mb-2">
                  Warna Aksen Kategori
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {COLOR_PRESETS.map(preset => {
                    const isSelected = formData.color.toLowerCase() === preset.value.toLowerCase();
                    return (
                      <button
                        type="button"
                        key={preset.value}
                        onClick={() => setFormData({ ...formData, color: preset.value })}
                        className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-offset-2 ring-[#4F5B2A] shadow-xs'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.bg, borderColor: preset.border }}
                        title={preset.label}
                      >
                        <div 
                          className="w-5 h-5 rounded-full shadow-xs flex items-center justify-center"
                          style={{ backgroundColor: preset.value }}
                        >
                          {isSelected && <Check size={12} className="text-white" />}
                        </div>
                        <span className="text-[9.5px] font-bold truncate max-w-full" style={{ color: preset.value }}>
                          {preset.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Status Aktif Switch */}
              <div className="p-3 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8] flex items-center justify-between">
                <div>
                  <div className="font-bold text-[#231B14]">Status Aktif</div>
                  <div className="text-[11px] text-[#625547]">
                    Jika dinonaktifkan, kategori ini tidak akan muncul pada formulir pembuatan rencana cabang baru.
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-[#D8C9A8] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#4F5B2A]"></div>
                </label>
              </div>

              {/* Pratinjau Tampilan */}
              <div className="p-3 rounded-xl border border-[#D8C9A8] bg-[#FAF6EE]">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#625547] block mb-2">
                  Pratinjau Badge di Form Cabang:
                </span>
                <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-white border border-[#D8C9A8]">
                  <div 
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: formData.color }}
                  >
                    {renderIcon(formData.icon, 16)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-[#231B14] text-xs">
                      {formData.name || 'Nama Jenis Aktivasi'}
                    </div>
                    <div className="text-[10.5px] text-[#625547] truncate">
                      {formData.description || 'Kategori Program Aktivasi Sales Amanda'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#D8C9A8]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg border border-[#D8C9A8] bg-white font-semibold text-[#231B14] hover:bg-[#FAF6EE] transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#B8892D]/40 font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      <span>{isEditing ? 'Simpan Perubahan' : 'Tambahkan Kategori'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. MODAL DELETE CONFIRMATION */}
      {deleteModalItem && (
        <div className="fixed inset-0 z-50 bg-[#161C08]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-[#D8C9A8] p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#231B14] m-0">Hapus Jenis Aktivasi?</h3>
                <p className="text-xs text-[#625547] m-0 mt-0.5">
                  Konfirmasi penghapusan jenis aktivasi <b className="text-[#231B14]">{deleteModalItem.name}</b>
                </p>
              </div>
            </div>

            {(deleteModalItem.eventCount || 0) > 0 ? (
              <div className="p-3.5 bg-[#FFFBEB] rounded-xl border border-[#FDE68A] text-xs text-[#92400E] space-y-2">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle size={15} />
                  <span>Kategori Sedang Digunakan!</span>
                </div>
                <p className="m-0 leading-relaxed">
                  Jenis aktivasi ini telah digunakan pada <b>{deleteModalItem.eventCount} kegiatan cabang</b>. Demi integritas data laporan, kategori ini tidak dapat dihapus secara permanen.
                </p>
                <p className="m-0 font-medium">
                  Rekomendasi: Nonaktifkan statusnya agar tidak lagi muncul sebagai opsi pilihan saat cabang membuat event baru.
                </p>
              </div>
            ) : (
              <div className="p-3.5 bg-[#FAF6EE] rounded-xl border border-[#D8C9A8] text-xs text-[#625547]">
                Jenis aktivasi ini belum pernah digunakan oleh event cabang mana pun, sehingga aman untuk dihapus secara permanen.
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#D8C9A8]">
              <button
                type="button"
                onClick={() => setDeleteModalItem(null)}
                disabled={submitting}
                className="px-4 py-2 rounded-lg border border-[#D8C9A8] bg-white font-semibold text-[#231B14] hover:bg-[#FAF6EE] transition-all cursor-pointer text-xs"
              >
                Tutup
              </button>

              {(deleteModalItem.eventCount || 0) > 0 ? (
                <button
                  type="button"
                  onClick={async () => {
                    await handleQuickToggleActive({ ...deleteModalItem, isActive: false });
                    setDeleteModalItem(null);
                  }}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#B8892D] hover:bg-[#8C671D] font-bold text-white shadow-xs transition-all cursor-pointer text-xs"
                >
                  Nonaktifkan Saja
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] font-bold text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  {submitting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

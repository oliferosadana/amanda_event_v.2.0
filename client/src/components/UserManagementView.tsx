import React, { useState, useEffect, useMemo } from 'react';
import { User } from '../types';
import { fetchUsers, createUser, updateUser, deleteUser, formatRupiah, formatNominalInput } from '../api';
import { SemesterTargetModal } from './SemesterTargetModal';
import { 
  Users, 
  Store, 
  ShieldCheck, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  KeyRound, 
  Target, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  RefreshCw, 
  Lock,
  UserPlus
} from 'lucide-react';

interface UserManagementViewProps {
  currentUser: User;
  onToast: (msg: string) => void;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({ currentUser, onToast }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'pic' | 'admin'>('all');

  // Modal State
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [deleteModalUser, setDeleteModalUser] = useState<User | null>(null);

  // Semester Target Modal State
  const [targetModalOpen, setTargetModalOpen] = useState<boolean>(false);
  const [targetModalOutletUsername, setTargetModalOutletUsername] = useState<string>('');

  const handleOpenSemesterTargets = (user?: User) => {
    if (user) {
      setTargetModalOutletUsername(user.username);
    }
    setTargetModalOpen(true);
  };

  // Form Fields
  const [formData, setFormData] = useState<{
    username: string;
    password: string;
    name: string;
    role: 'pic' | 'admin' | 'viewer';
    outletId: string;
    outletName: string;
    targetMonthlyBox: number;
    targetMonthlyRevenue: string;
    sdmListStr: string;
  }>({
    username: '',
    password: '',
    name: '',
    role: 'pic',
    outletId: '',
    outletName: '',
    targetMonthlyBox: 200,
    targetMonthlyRevenue: '10.800.000',
    sdmListStr: ''
  });

  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadUsers = async () => {
    setLoading(true);
    const data = await fetchUsers();
    setUsers(data);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchUsername = u.username.toLowerCase().includes(q);
        const matchName = u.name.toLowerCase().includes(q);
        const matchOutletId = (u.outletId || '').toLowerCase().includes(q);
        const matchOutletName = (u.outletName || '').toLowerCase().includes(q);
        if (!matchUsername && !matchName && !matchOutletId && !matchOutletName) return false;
      }
      return true;
    });
  }, [users, roleFilter, searchQuery]);

  // Aggregate stats
  const stats = useMemo(() => {
    const totalUsers = users.length;
    const picUsers = users.filter(u => u.role === 'pic');
    const totalOutlets = picUsers.length;
    let totalTargetRev = 0;
    let totalTargetBox = 0;

    picUsers.forEach(u => {
      totalTargetBox += u.targetMonthlyBox || 0;
      totalTargetRev += u.targetMonthlyRevenue || 0;
    });

    return { totalUsers, totalOutlets, totalTargetBox, totalTargetRev };
  }, [users]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setIsEditing(false);
    setFormData({
      username: '',
      password: '',
      name: '',
      role: 'pic',
      outletId: '',
      outletName: 'Amanda Brownies ',
      targetMonthlyBox: 200,
      targetMonthlyRevenue: '10.800.000',
      sdmListStr: ''
    });
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (user: User) => {
    setIsEditing(true);
    setFormData({
      username: user.username,
      password: '', // Blank unless changed
      name: user.name,
      role: user.role,
      outletId: user.outletId || '',
      outletName: user.outletName,
      targetMonthlyBox: user.targetMonthlyBox || 200,
      targetMonthlyRevenue: (user.targetMonthlyRevenue || 10800000).toLocaleString('id-ID'),
      sdmListStr: (user.sdmList || [user.name]).join(', ')
    });
    setModalOpen(true);
  };

  // Handle Submit Create / Edit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const revNum = parseInt(formData.targetMonthlyRevenue.replace(/[^0-9]/g, ''), 10) || (formData.targetMonthlyBox * 54000);
    const sdmArray = formData.sdmListStr.split(',').map(s => s.trim()).filter(Boolean);

    const payload = {
      username: formData.username,
      password: formData.password || undefined,
      name: formData.name,
      role: formData.role,
      outletId: (formData.role === 'admin' || formData.role === 'viewer') ? null : formData.outletId.toUpperCase(),
      outletName: formData.role === 'admin' ? 'Kantor Area / Marketing' : formData.role === 'viewer' ? 'Kantor Area / View Only' : formData.outletName,
      targetMonthlyBox: Number(formData.targetMonthlyBox) || 200,
      targetMonthlyRevenue: revNum,
      sdmList: sdmArray.length > 0 ? sdmArray : [formData.name]
    };

    if (isEditing) {
      const res = await updateUser(currentUser.username, formData.username, payload);
      setSubmitting(false);
      if (res.success) {
        onToast(`User @${formData.username} berhasil diperbarui!`);
        setModalOpen(false);
        loadUsers();
      } else {
        onToast(res.message || 'Gagal memperbarui user');
      }
    } else {
      const res = await createUser(currentUser.username, payload);
      setSubmitting(false);
      if (res.success) {
        onToast(`User @${formData.username} berhasil ditambahkan!`);
        setModalOpen(false);
        loadUsers();
      } else {
        onToast(res.message || 'Gagal membuat user baru');
      }
    }
  };

  // Handle Delete
  const handleConfirmDelete = async () => {
    if (!deleteModalUser) return;
    setSubmitting(true);
    const res = await deleteUser(currentUser.username, deleteModalUser.username);
    setSubmitting(false);
    if (res.success) {
      onToast(`User @${deleteModalUser.username} berhasil dihapus.`);
      setDeleteModalUser(null);
      loadUsers();
    } else {
      onToast(res.message || 'Gagal menghapus user');
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* 1. HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-[#D8C9A8] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[#231B14] m-0">
              Manajemen User &amp; Outlet Cabang
            </h2>
            <span className="text-[11px] font-semibold bg-[#F4ECDF] text-[#4F5B2A] px-2 py-0.5 rounded-full border border-[#D8C9A8]">
              {users.length} Akun Terdaftar
            </span>
          </div>
          <p className="text-xs text-[#625547] m-0 mt-1">
            Kelola akun login PIC outlet, kredensial akses, kode cabang unik, target penjualan, dan tim SDM lapangan.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {currentUser.role === 'admin' && (
            <button
              onClick={() => handleOpenSemesterTargets()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#4F5B2A] border border-[#D8C9A8] text-xs font-bold shadow-xs transition-all"
              title="Atur Target 1 Tahun & 2 Semester Tiap Outlet"
            >
              <Target size={15} />
              <span>Target 2 Semester Outlet</span>
            </button>
          )}
          <button
            onClick={loadUsers}
            disabled={loading}
            className="p-2 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#625547] transition-all"
            title="Refresh Data"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          {currentUser.role === 'admin' && (
            <button
              onClick={handleOpenCreate}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#B8892D]/40 text-xs font-bold shadow-xs transition-all"
            >
              <UserPlus size={15} />
              <span>Tambah User Outlet</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. STATS OVERVIEW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="flex items-center justify-between text-[#625547] text-xs font-bold uppercase tracking-wider">
            <span>Total Akun</span>
            <Users size={16} className="text-[#4F5B2A]" />
          </div>
          <div className="text-2xl font-black text-[#231B14] mt-2">{stats.totalUsers}</div>
          <div className="text-xs text-[#625547] mt-0.5">Akun login terdaftar</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="flex items-center justify-between text-[#625547] text-xs font-bold uppercase tracking-wider">
            <span>Outlet Cabang</span>
            <Store size={16} className="text-[#4F5B2A]" />
          </div>
          <div className="text-2xl font-black text-[#4F5B2A] mt-2">{stats.totalOutlets}</div>
          <div className="text-xs text-[#625547] mt-0.5">Cabang aktif beroperasi</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="flex items-center justify-between text-[#625547] text-xs font-bold uppercase tracking-wider">
            <span>Target Box Bulanan</span>
            <Target size={16} className="text-[#B8892D]" />
          </div>
          <div className="text-2xl font-black text-[#B8892D] mt-2">{stats.totalTargetBox} Box</div>
          <div className="text-xs text-[#625547] mt-0.5">Konsolidasi seluruh outlet</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#D8C9A8] shadow-xs">
          <div className="flex items-center justify-between text-[#625547] text-xs font-bold uppercase tracking-wider">
            <span>Target Sales Bulanan</span>
            <Target size={16} className="text-[#4F5B2A]" />
          </div>
          <div className="text-xl font-black text-[#4F5B2A] mt-2">{formatRupiah(stats.totalTargetRev)}</div>
          <div className="text-xs text-[#625547] mt-0.5">Target sales aktivasi</div>
        </div>
      </div>

      {/* 3. TABLE FILTER & TOOLBAR */}
      <div className="bg-white rounded-xl border border-[#D8C9A8] shadow-xs flex flex-col overflow-hidden">
        {/* Search and Role Filter */}
        <div className="p-4 border-b border-[#D8C9A8] flex flex-col sm:flex-row items-center justify-between gap-3 bg-white">
          <div className="relative w-full sm:max-w-md">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7D6E]" />
            <input
              type="text"
              placeholder="Cari username, nama PIC, kode atau cabang outlet..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] text-[#231B14] placeholder:text-[#8C7D6E] outline-none transition-all"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C7D6E] hover:text-[#231B14]">
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={roleFilter}
              onChange={e => setRoleFilter(e.target.value as any)}
              className="text-xs py-2 px-3 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] font-semibold outline-none cursor-pointer w-full sm:w-auto focus:border-[#4F5B2A]"
            >
              <option value="all">Semua Role ({users.length})</option>
              <option value="pic">PIC Outlet ({stats.totalOutlets})</option>
              <option value="admin">Admin Area</option>
              <option value="viewer">Viewer Admin (View Only)</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#EDE4D3] text-[#231B14] font-bold uppercase tracking-wider text-[11px] border-b border-[#D8C9A8]">
                <th className="py-3 px-4">Akun &amp; Username</th>
                <th className="py-3 px-4">Nama PIC</th>
                <th className="py-3 px-4">Cabang Outlet</th>
                <th className="py-3 px-4">Target Bulanan</th>
                <th className="py-3 px-4">Tim SDM Lapangan</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8C9A8]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#625547]">
                    Tidak ada data user yang sesuai.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => {
                  const isAdmin = u.role === 'admin';
                  const isViewer = u.role === 'viewer';
                  const isCentral = isAdmin || isViewer;
                  return (
                    <tr key={u.username} className="hover:bg-[#FAF6EE] transition-colors">
                      {/* Akun Username */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono font-bold text-[#231B14]">@{u.username}</div>
                        <span className={`inline-block text-[10px] font-bold px-1.5 py-0.2 rounded mt-0.5 border ${
                          isViewer
                            ? 'bg-[#FFFBEB] text-[#B8892D] border-[#FDE68A]'
                            : isAdmin
                              ? 'bg-[#FAF6EE] text-[#4F5B2A] border-[#D8C9A8]'
                              : 'bg-[#F4ECDF] text-[#353E1B] border-[#D8C9A8]'
                        }`}>
                          {isViewer ? 'View Only' : isAdmin ? 'Admin Area' : 'PIC Outlet'}
                        </span>
                      </td>

                      {/* Nama PIC */}
                      <td className="py-3.5 px-4 font-bold text-[#231B14] whitespace-nowrap">
                        {u.name}
                      </td>

                      {/* Cabang Outlet */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {u.outletId && (
                            <span className="font-mono text-[10.5px] font-bold bg-[#FAF6EE] text-[#4F5B2A] px-1.5 py-0.5 rounded border border-[#D8C9A8]">
                              {u.outletId}
                            </span>
                          )}
                          <span className="font-medium text-[#231B14]">{u.outletName}</span>
                        </div>
                      </td>

                      {/* Target Bulanan */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isCentral ? (
                          <span className="text-[#8C7D6E] italic">—</span>
                        ) : (
                          <div>
                            <div className="font-semibold text-[#231B14]">{formatRupiah(u.targetMonthlyRevenue)}</div>
                            <div className="text-[11px] text-[#625547]">{u.targetMonthlyBox || 0} Box / Bulan</div>
                          </div>
                        )}
                      </td>

                      {/* Tim SDM Lapangan */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex flex-wrap gap-1">
                          {(u.sdmList && u.sdmList.length > 0 ? u.sdmList : [u.name]).map((s, i) => (
                            <span key={i} className="bg-[#FAF6EE] text-[#231B14] border border-[#D8C9A8] text-[10.5px] font-semibold px-2 py-0.5 rounded">
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Aksi */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {currentUser.role === 'viewer' ? (
                          <span className="text-[11px] text-[#8C7D6E] italic">View Only</span>
                        ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          {!isCentral && (
                            <button
                              onClick={() => handleOpenSemesterTargets(u)}
                              className="px-2.5 py-1 rounded-lg bg-[#FAF6EE] hover:bg-[#F4ECDF] text-[#4F5B2A] border border-[#D8C9A8] transition-all flex items-center gap-1 text-[11px] font-bold"
                              title="Atur Target 2 Semester & Bulanan"
                            >
                              <Target size={13} />
                              <span className="hidden xl:inline">Target Semester</span>
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#EDE4D3] text-[#231B14] border border-[#D8C9A8] transition-all"
                            title="Edit User"
                          >
                            <Edit2 size={13} />
                          </button>

                          {!isAdmin && (
                            <button
                              onClick={() => setDeleteModalUser(u)}
                              className="p-1.5 rounded-lg bg-[#FFF1F2] hover:bg-[#FEE2E2] text-[#BE123C] border border-[#FECDD3] transition-all"
                              title="Hapus User"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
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
      </div>

      {/* 4. MODAL: TAMBAH / EDIT USER */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#161C08]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-[#D8C9A8] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-[#161C08] text-white p-5 flex items-center justify-between border-b border-[#353E1B]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#4F5B2A] border border-[#B8892D]/40 flex items-center justify-center text-[#FAF6EE]">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#FAF6EE] m-0">
                    {isEditing ? `Edit User @${formData.username}` : 'Tambah User Outlet Baru'}
                  </h3>
                  <p className="text-[11px] text-[#D8C9A8] m-0">
                    {isEditing ? 'Perbarui informasi outlet dan target bulanan' : 'Daftarkan cabang outlet dan PIC lapangan baru'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-[#D8C9A8] hover:text-[#FAF6EE] flex items-center justify-center transition-all"
              >
                <X size={16} />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-[#231B14] bg-white">
              <div className="grid grid-cols-2 gap-3">
                {/* Username */}
                <div>
                  <label className="font-bold text-[#625547] block mb-1">
                    Username / ID Login <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isEditing}
                    placeholder="cth: pontianak"
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value.toLowerCase().replace(/\s+/g, '') })}
                    className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none font-mono disabled:opacity-60 text-[#231B14]"
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="font-bold text-[#625547] block mb-1">
                    Password {isEditing ? <span className="text-[#8C7D6E] font-normal">(opsional)</span> : <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="password"
                    required={!isEditing}
                    placeholder={isEditing ? 'Kosongkan jika tak diubah' : 'Minimal 4 karakter'}
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none text-[#231B14]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Nama PIC */}
                <div>
                  <label className="font-bold text-[#625547] block mb-1">
                    Nama Lengkap PIC <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="cth: Nabila atau Zhahra"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none font-semibold text-[#231B14]"
                  />
                </div>

                {/* Role */}
                <div>
                  <label className="font-bold text-[#625547] block mb-1">
                    Role Hak Akses <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] text-[#231B14] font-semibold outline-none cursor-pointer focus:border-[#4F5B2A]"
                  >
                    <option value="pic">PIC Outlet (Isolasi Cabang)</option>
                    <option value="admin">Admin Area (Akses Penuh)</option>
                    <option value="viewer">Viewer Admin (Hanya Lihat / View Only)</option>
                  </select>
                </div>
              </div>

              {formData.role === 'pic' && (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    {/* Kode Outlet */}
                    <div className="col-span-1">
                      <label className="font-bold text-[#625547] block mb-1">
                        Kode Outlet <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={4}
                        placeholder="BPP / TJG"
                        value={formData.outletId}
                        onChange={e => setFormData({ ...formData, outletId: e.target.value.toUpperCase().trim() })}
                        className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none font-mono font-bold text-[#4F5B2A]"
                      />
                    </div>

                    {/* Nama Cabang */}
                    <div className="col-span-2">
                      <label className="font-bold text-[#625547] block mb-1">
                        Nama Cabang Outlet <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="cth: Amanda Brownies Balikpapan"
                        value={formData.outletName}
                        onChange={e => setFormData({ ...formData, outletName: e.target.value })}
                        className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none text-[#231B14]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Target Monthly Box */}
                    <div>
                      <label className="font-bold text-[#625547] block mb-1">Target Box / Bulan</label>
                      <input
                        type="number"
                        min={10}
                        value={formData.targetMonthlyBox}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setFormData({
                            ...formData,
                            targetMonthlyBox: val,
                            targetMonthlyRevenue: (val * 54000).toLocaleString('id-ID')
                          });
                        }}
                        className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none font-bold text-[#231B14]"
                      />
                    </div>

                    {/* Target Monthly Revenue */}
                    <div>
                      <label className="font-bold text-[#625547] block mb-1">Target Sales (Rp)</label>
                      <input
                        type="text"
                        value={formData.targetMonthlyRevenue}
                        onChange={e => setFormData({ ...formData, targetMonthlyRevenue: formatNominalInput(e.target.value) })}
                        inputMode="numeric"
                        className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none font-bold text-[#4F5B2A]"
                      />
                    </div>
                  </div>

                  {/* SDM List */}
                  <div>
                    <label className="font-bold text-[#625547] block mb-1">
                      Daftar Tim SDM Bertugas <span className="text-[#8C7D6E] font-normal">(pisahkan dengan koma)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="cth: Nabila, Fikri, Ayu, Rudi"
                      value={formData.sdmListStr}
                      onChange={e => setFormData({ ...formData, sdmListStr: e.target.value })}
                      className="w-full p-2.5 rounded-lg border border-[#D8C9A8] bg-[#FAF6EE] focus:bg-white focus:border-[#4F5B2A] outline-none text-[#231B14]"
                    />
                  </div>
                </>
              )}

              {/* Submit / Cancel Buttons */}
              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#D8C9A8]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D8C9A8] text-[#231B14] font-semibold hover:bg-[#FAF6EE] transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#4F5B2A] hover:bg-[#353E1B] text-[#FAF6EE] border border-[#B8892D]/40 font-bold transition-all shadow-sm flex items-center gap-1.5"
                >
                  <CheckCircle2 size={15} />
                  <span>{submitting ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Buat User Outlet'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL: KONFIRMASI HAPUS USER */}
      {deleteModalUser && (
        <div className="fixed inset-0 z-50 bg-[#161C08]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-[#D8C9A8] p-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-10 h-10 rounded-full bg-[#FFF1F2] text-[#BE123C] flex items-center justify-center mb-3">
              <AlertTriangle size={20} />
            </div>
            <h3 className="text-sm font-bold text-[#231B14] m-0">
              Konfirmasi Hapus User Outlet
            </h3>
            <p className="text-xs text-[#625547] mt-1.5 leading-relaxed">
              Apakah Anda yakin ingin menghapus user <b>{deleteModalUser.name}</b> (@{deleteModalUser.username}) untuk outlet <b>{deleteModalUser.outletName}</b>?
            </p>

            <div className="flex items-center justify-end gap-2.5 mt-5">
              <button
                onClick={() => setDeleteModalUser(null)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#D8C9A8] text-[#231B14] hover:bg-[#FAF6EE]"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={submitting}
                className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#BE123C] hover:bg-[#9F1239] text-white transition-all shadow-sm"
              >
                {submitting ? 'Menghapus...' : 'Ya, Hapus User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL: SET TARGET 1 TAHUN & 2 SEMESTER */}
      <SemesterTargetModal
        isOpen={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        currentUser={currentUser}
        users={users}
        initialOutletUsername={targetModalOutletUsername}
        onToast={onToast}
        onSaved={() => loadUsers()}
      />
    </div>
  );
};

import { User, UserRole, EventItem, StatsData, ActivationType, OutletRanking, MonthTarget, SemesterTarget, YearTarget } from './types';
import { supabase, isSupabaseConfigured } from './supabase';

export function formatNominalInput(raw: string | number): string {
  const digits = String(raw).replace(/[^0-9]/g, '');
  if (!digits) return '';
  const num = parseInt(digits, 10);
  return isNaN(num) ? '' : num.toLocaleString('id-ID');
}

export function parseNominalInput(formatted: string | number): number {
  const digits = String(formatted).replace(/[^0-9]/g, '');
  const num = parseInt(digits, 10);
  return isNaN(num) ? 0 : num;
}

export const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export function generateDefaultYearlyTarget(year: number, defaultMonthlyRev = 10800000, defaultMonthlyBox = 200): YearTarget {
  const s1Months: MonthTarget[] = [1, 2, 3, 4, 5, 6].map(m => ({
    month: m,
    monthName: MONTH_NAMES[m - 1],
    targetRevenue: defaultMonthlyRev,
    targetBox: defaultMonthlyBox
  }));

  const s2Months: MonthTarget[] = [7, 8, 9, 10, 11, 12].map(m => ({
    month: m,
    monthName: MONTH_NAMES[m - 1],
    targetRevenue: defaultMonthlyRev,
    targetBox: defaultMonthlyBox
  }));

  return {
    year,
    s1: {
      semester: 1,
      name: 'Semester 1 (Jan – Jun)',
      targetRevenue: s1Months.reduce((sum, m) => sum + m.targetRevenue, 0),
      targetBox: s1Months.reduce((sum, m) => sum + m.targetBox, 0),
      months: s1Months
    },
    s2: {
      semester: 2,
      name: 'Semester 2 (Jul – Des)',
      targetRevenue: s2Months.reduce((sum, m) => sum + m.targetRevenue, 0),
      targetBox: s2Months.reduce((sum, m) => sum + m.targetBox, 0),
      months: s2Months
    }
  };
}

export function getOutletActiveMonthTarget(user: User, year: number, month: number): { targetRevenue: number; targetBox: number; semesterNum: 1 | 2; semesterTargetRevenue: number; semesterTargetBox: number } {
  const semesterNum: 1 | 2 = month <= 6 ? 1 : 2;
  const yearKey = String(year);
  const yt = user.yearlyTargets?.[yearKey];

  if (yt) {
    const sem = semesterNum === 1 ? yt.s1 : yt.s2;
    const mTarget = sem.months.find(m => m.month === month);
    if (mTarget) {
      return {
        targetRevenue: mTarget.targetRevenue,
        targetBox: mTarget.targetBox,
        semesterNum,
        semesterTargetRevenue: sem.targetRevenue,
        semesterTargetBox: sem.targetBox
      };
    }
  }

  const defaultRev = user.targetMonthlyRevenue ?? 0;
  const defaultBox = user.targetMonthlyBox ?? 0;
  return {
    targetRevenue: defaultRev,
    targetBox: defaultBox,
    semesterNum,
    semesterTargetRevenue: defaultRev * 6,
    semesterTargetBox: defaultBox * 6
  };
}

export function formatRupiah(num: number | undefined | null): string {
  if (num === undefined || num === null || isNaN(num)) return 'Rp 0';
  return 'Rp ' + Number(num).toLocaleString('id-ID');
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function getDateBox(dateStr: string): { day: string; month: string } {
  if (!dateStr) return { day: '15', month: 'NOV' };
  const d = new Date(dateStr);
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: months[d.getMonth()] || 'NOV'
  };
}

export function generateEventId(outletId: string, dateStr: string, events: EventItem[] = []): string {
  const code = (outletId || 'BPP').toUpperCase().trim();
  let year2 = '26';
  let month2 = '11';

  if (dateStr) {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      year2 = parts[0].slice(-2);
      month2 = String(parseInt(parts[1], 10)).padStart(2, '0');
    }
  } else {
    const now = new Date();
    year2 = String(now.getFullYear()).slice(-2);
    month2 = String(now.getMonth() + 1).padStart(2, '0');
  }

  const prefix = `${code}${year2}${month2}-`;

  const matchingEvents = events.filter(e => {
    if ((e.outletId || '').toUpperCase() !== code) return false;
    if (e.id && e.id.toUpperCase().startsWith(prefix)) return true;
    if (e.date) {
      const eParts = e.date.split('T')[0].split('-');
      if (eParts.length === 3) {
        const eYear2 = eParts[0].slice(-2);
        const eMonth2 = String(parseInt(eParts[1], 10)).padStart(2, '0');
        if (eYear2 === year2 && eMonth2 === month2) return true;
      }
    }
    return false;
  });

  let maxSeq = 0;
  matchingEvents.forEach(e => {
    if (e.id && e.id.toUpperCase().startsWith(prefix)) {
      const num = parseInt(e.id.slice(prefix.length), 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  });

  const nextSeq = Math.max(maxSeq, matchingEvents.length) + 1;
  return `${prefix}${String(nextSeq).padStart(3, '0')}`;
}

// ====================================================================
// AUTHENTICATION API
// ====================================================================

export async function loginUser(username: string, password: string): Promise<{ success: boolean; message?: string; user?: User }> {
  // 1. Supabase Self-Hosted Mode (Production)
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase.rpc('verify_login', {
        p_username: username.trim(),
        p_password: password
      });

      if (error) {
        console.error('Supabase verify_login error:', error);
        return { success: false, message: 'Terjadi kesalahan pada basis data Supabase' };
      }

      if (data && data.length > 0) {
        const row = data[0];
        const user: User = {
          username: row.username,
          name: row.name,
          role: row.role as UserRole,
          outletId: row.outlet_id,
          outletName: row.outlet_name,
          avatar: row.avatar || (row.role === 'admin' ? 'M' : 'O'),
          targetMonthlyBox: row.target_monthly_box,
          targetMonthlyRevenue: Number(row.target_monthly_revenue),
          yearlyTargets: row.yearly_targets && Object.keys(row.yearly_targets).length > 0 ? row.yearly_targets : undefined,
          sdmList: row.sdm_list || []
        };
        return { success: true, user };
      }
      return { success: false, message: 'Username atau password salah' };
    } catch (err) {
      console.error('Supabase login exception:', err);
      return { success: false, message: 'Gagal terhubung ke Supabase Self-Hosted' };
    }
  }

  // 2. Local Node Express API Fallback
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (data.success && data.user) {
      return { success: true, user: data.user };
    }
    return { success: false, message: data.message || 'Username atau password salah' };
  } catch (err) {
    console.error('fetch login error:', err);
    return { success: false, message: 'Gagal menghubungi server lokal' };
  }
}

// ====================================================================
// USERS MANAGEMENT API
// ====================================================================

export async function fetchUsers(): Promise<User[]> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('username, name, role, outlet_id, outlet_name, avatar, target_monthly_box, target_monthly_revenue, yearly_targets, sdm_list')
        .order('name');
      if (!error && data) {
        return data.map(u => ({
          username: u.username,
          name: u.name,
          role: u.role,
          outletId: u.outlet_id,
          outletName: u.outlet_name,
          avatar: u.avatar || (u.role === 'admin' ? 'M' : 'O'),
          targetMonthlyBox: u.target_monthly_box,
          targetMonthlyRevenue: Number(u.target_monthly_revenue),
          yearlyTargets: u.yearly_targets && Object.keys(u.yearly_targets).length > 0 ? u.yearly_targets : undefined,
          sdmList: u.sdm_list || []
        }));
      }
    } catch (err) {
      console.error('Supabase fetchUsers error:', err);
    }
  }

  try {
    const res = await fetch('/api/users');
    const data = await res.json();
    return data.users || [];
  } catch (err) {
    console.error('fetchUsers error:', err);
    return [];
  }
}

export async function createUser(adminUsername: string, payload: any): Promise<{ success: boolean; message?: string; user?: User }> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase.from('users').insert({
        username: payload.username.toLowerCase().trim(),
        password_hash: payload.password || '123456',
        name: payload.name,
        role: payload.role || 'pic',
        outlet_id: (payload.role === 'admin' || payload.role === 'viewer') ? null : (payload.outletId || 'OUT').toUpperCase().trim(),
        outlet_name: payload.role === 'admin' ? 'Kantor Area / Marketing' : payload.role === 'viewer' ? 'Kantor Area / View Only' : (payload.outletName || `Amanda Brownies ${payload.name}`).trim(),
        avatar: payload.name.charAt(0).toUpperCase() || 'O',
        target_monthly_box: Number(payload.targetMonthlyBox) || 0,
        target_monthly_revenue: Number(payload.targetMonthlyRevenue) || ((Number(payload.targetMonthlyBox) || 0) * 54000),
        yearly_targets: payload.yearlyTargets || {},
        sdm_list: Array.isArray(payload.sdmList) ? payload.sdmList : (typeof payload.sdmList === 'string' ? payload.sdmList.split(',').map((s: string) => s.trim()).filter(Boolean) : [payload.name])
      }).select().single();

      if (error) {
        return { success: false, message: error.message };
      }
      return {
        success: true,
        message: 'User berhasil ditambahkan',
        user: {
          username: data.username,
          name: data.name,
          role: data.role,
          outletId: data.outlet_id,
          outletName: data.outlet_name,
          avatar: data.avatar || 'O',
          targetMonthlyBox: data.target_monthly_box,
          targetMonthlyRevenue: Number(data.target_monthly_revenue),
          yearlyTargets: data.yearly_targets && Object.keys(data.yearly_targets).length > 0 ? data.yearly_targets : undefined,
          sdmList: data.sdm_list || []
        }
      };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal menyimpan user ke Supabase' };
    }
  }

  try {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user': adminUsername
      },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('createUser error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

export async function updateUser(adminUsername: string, targetUsername: string, payload: any): Promise<{ success: boolean; message?: string; user?: User }> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const updates: any = { updated_at: new Date().toISOString() };
      if (payload.name) updates.name = payload.name;
      if (payload.password) updates.password_hash = payload.password;
      if (payload.outletId !== undefined) updates.outlet_id = payload.outletId;
      if (payload.outletName) updates.outlet_name = payload.outletName;
      if (payload.targetMonthlyBox !== undefined) updates.target_monthly_box = Number(payload.targetMonthlyBox);
      if (payload.targetMonthlyRevenue !== undefined) updates.target_monthly_revenue = Number(payload.targetMonthlyRevenue);
      if (payload.yearlyTargets !== undefined) updates.yearly_targets = payload.yearlyTargets;
      if (payload.sdmList !== undefined) updates.sdm_list = payload.sdmList;
      if (payload.avatar) updates.avatar = payload.avatar;

      const { data, error } = await supabase
        .from('users')
        .update(updates)
        .eq('username', targetUsername.toLowerCase())
        .select()
        .single();

      if (error) return { success: false, message: error.message };
      return {
        success: true,
        message: 'User berhasil diperbarui',
        user: {
          username: data.username,
          name: data.name,
          role: data.role,
          outletId: data.outlet_id,
          outletName: data.outlet_name,
          avatar: data.avatar || 'O',
          targetMonthlyBox: data.target_monthly_box,
          targetMonthlyRevenue: Number(data.target_monthly_revenue),
          yearlyTargets: data.yearly_targets && Object.keys(data.yearly_targets).length > 0 ? data.yearly_targets : undefined,
          sdmList: data.sdm_list || []
        }
      };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal mengupdate user di Supabase' };
    }
  }

  try {
    const res = await fetch(`/api/users/${targetUsername}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user': adminUsername
      },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('updateUser error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

export async function deleteUser(adminUsername: string, targetUsername: string): Promise<{ success: boolean; message?: string }> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { error } = await supabase.from('users').delete().eq('username', targetUsername.toLowerCase());
      if (error) return { success: false, message: error.message };
      return { success: true, message: `User '${targetUsername}' berhasil dihapus` };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal menghapus user dari Supabase' };
    }
  }

  try {
    const res = await fetch(`/api/users/${targetUsername}`, {
      method: 'DELETE',
      headers: {
        'x-user': adminUsername
      }
    });
    return await res.json();
  } catch (err) {
    console.error('deleteUser error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

// ====================================================================
// EVENTS & REPORTING API
// ====================================================================

export async function fetchEvents(username: string, outletId?: string, includeAllMonths = false): Promise<EventItem[]> {
  if (isSupabaseConfigured() && supabase) {
    try {
      let query = supabase
        .from('events')
        .select(`
          *,
          realizations (*),
          event_photos (*)
        `)
        .order('date', { ascending: false });

      if (outletId && outletId !== 'all') {
        query = query.eq('outlet_id', outletId.toUpperCase());
      }

      // For user outlet (non-admin), only query events in the current active month unless includeAllMonths is requested
      if (username && username.toLowerCase() !== 'admin' && !includeAllMonths) {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const curYearMonth = `${year}-${String(month).padStart(2, '0')}`;
        const lastDay = String(new Date(year, month, 0).getDate()).padStart(2, '0');
        query = query.gte('date', `${curYearMonth}-01`).lte('date', `${curYearMonth}-${lastDay}`);
      }

      const { data, error } = await query;
      if (!error && data) {
        return data.map(row => {
          const r = Array.isArray(row.realizations)
            ? (row.realizations[0] || null)
            : (row.realizations || null);
          const photos = Array.isArray(row.event_photos) ? row.event_photos : [];
          return {
            id: row.id,
            outletId: row.outlet_id,
            outletName: row.outlet_name,
            createdBy: row.created_by,
            type: row.type,
            title: row.title,
            location: row.location,
            date: row.date,
            time: row.time,
            sdm: row.sdm || [],
            targetQty: row.target_qty,
            targetRevenue: Number(row.target_revenue),
            notes: row.notes || '',
            status: row.status as 'planned' | 'completed' | 'verified',
            verifiedAt: row.verified_at || undefined,
            verifiedBy: row.verified_by || undefined,
            realization: r ? {
              completedAt: r.completed_at,
              actualQty: r.actual_qty,
              actualRevenue: Number(r.actual_revenue),
              sdm: r.sdm || [],
              evaluasi: r.evaluasi || '',
              hasConstraint: r.has_constraint || false,
              isVerified: r.is_verified || false,
              photos: photos.map((p: any) => ({
                caption: p.caption || '',
                url: p.url
              }))
            } : null,
            createdAt: row.created_at
          };
        });
      }
    } catch (err) {
      console.error('Supabase fetchEvents error:', err);
    }
  }

  try {
    const params = new URLSearchParams();
    if (outletId && outletId !== 'all') {
      params.set('outletId', outletId);
    }
    if (includeAllMonths) {
      params.set('scope', 'all');
    }
    const qs = params.toString();
    const url = qs ? `/api/events?${qs}` : '/api/events';
    const res = await fetch(url, {
      headers: { 'x-user': username }
    });
    const data = await res.json();
    return data.events || [];
  } catch (err) {
    console.error('fetchEvents error:', err);
    return [];
  }
}

export async function fetchStats(username: string): Promise<StatsData | null> {
  // If Supabase is active, compute stats on client from events & users
  if (isSupabaseConfigured() && supabase) {
    try {
      const [allEvents, allUsers] = await Promise.all([
        fetchEvents(username),
        fetchUsers()
      ]);

      const now = new Date();
      const curYear = now.getFullYear();
      const curMonth = now.getMonth() + 1;
      const curYearMonth = `${curYear}-${String(curMonth).padStart(2, '0')}`;
      const currentUserObj = allUsers.find(u => u.username.toLowerCase() === username.toLowerCase());
      const isPic = currentUserObj
        ? currentUserObj.role === 'pic'
        : (username.toLowerCase() !== 'admin' && username.toLowerCase() !== 'viewer');
      const currentPicUser = isPic ? currentUserObj : undefined;
      const relevantEvents = isPic
        ? allEvents.filter(e =>
            (e.date || '').startsWith(curYearMonth) &&
            (!currentPicUser?.outletId || (e.outletId || '').toUpperCase() === currentPicUser.outletId.toUpperCase())
          )
        : allEvents;

      const totalEvents = relevantEvents.length;
      const completedEvents = relevantEvents.filter(e => e.status === 'completed' || !!e.realization).length;
      const plannedEvents = relevantEvents.filter(e => e.status === 'planned').length;

      let actualRevenue = 0;
      let targetRevenue = 0;
      let actualBox = 0;
      let targetBox = 0;

      relevantEvents.forEach(e => {
        if (!isPic) {
          targetRevenue += e.targetRevenue || 0;
          targetBox += e.targetQty || 0;
        }
        if (e.realization) {
          actualRevenue += e.realization.actualRevenue || 0;
          actualBox += e.realization.actualQty || 0;
        }
      });

      if (isPic && currentPicUser) {
        const activeTarget = getOutletActiveMonthTarget(currentPicUser, curYear, curMonth);
        targetRevenue = activeTarget.targetRevenue;
        targetBox = activeTarget.targetBox;
      }

      const percentage = targetRevenue > 0 ? Math.round((actualRevenue / targetRevenue) * 100) : 0;
      const picUsers = allUsers.filter(u => u.role === 'pic');

      const rankings: OutletRanking[] = picUsers.map(u => {
        const oEvents = allEvents.filter(e => (e.outletId || '').toUpperCase() === (u.outletId || '').toUpperCase());
        const done = oEvents.filter(e => e.realization);
        const oActualRev = done.reduce((sum, e) => sum + (e.realization?.actualRevenue || 0), 0);
        const oTargetRev = u.targetMonthlyRevenue || 1;
        return {
          outletId: u.outletId || 'OUT',
          name: u.name,
          fullName: u.outletName,
          totalEvents: oEvents.length,
          completedEvents: done.length,
          plannedEvents: oEvents.length - done.length,
          targetRevenue: oTargetRev,
          actualRevenue: oActualRev,
          percentage: Math.round((oActualRev / oTargetRev) * 100)
        };
      });

      return {
        success: true,
        role: 'admin',
        totalEvents,
        completedEvents,
        plannedEvents,
        targetRevenue,
        actualRevenue,
        targetBox,
        actualBox,
        percentage,
        totalOutlets: picUsers.length,
        totalTarget: targetRevenue,
        rankings
      };
    } catch (err) {
      console.error('Supabase fetchStats error:', err);
    }
  }

  try {
    const res = await fetch('/api/stats', {
      headers: { 'x-user': username }
    });
    return await res.json();
  } catch (err) {
    console.error('fetchStats error:', err);
    return null;
  }
}

export async function createEvent(username: string, payload: any): Promise<EventItem | null> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { data, error } = await supabase.from('events').insert({
        id: payload.id,
        outlet_id: payload.outletId || 'BPP',
        outlet_name: payload.outletName || 'Amanda Brownies',
        created_by: username,
        type: payload.type,
        title: payload.title,
        location: payload.location,
        date: payload.date,
        time: payload.time,
        sdm: payload.sdm || [],
        target_qty: Number(payload.targetQty) || 30,
        target_revenue: Number(payload.targetRevenue) || 1620000,
        notes: payload.notes || '',
        status: 'planned'
      }).select().single();

      if (!error && data) {
        return {
          id: data.id,
          outletId: data.outlet_id,
          outletName: data.outlet_name,
          createdBy: data.created_by,
          type: data.type,
          title: data.title,
          location: data.location,
          date: data.date,
          time: data.time,
          sdm: data.sdm || [],
          targetQty: data.target_qty,
          targetRevenue: Number(data.target_revenue),
          notes: data.notes || '',
          status: 'planned',
          realization: null,
          createdAt: data.created_at
        };
      }
      return null;
    } catch (err) {
      console.error('Supabase createEvent error:', err);
      return null;
    }
  }

  try {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user': username
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) return data.event;
    return null;
  } catch (err) {
    console.error('createEvent error:', err);
    return null;
  }
}

export async function updateEvent(
  username: string,
  eventId: string,
  payload: any
): Promise<{ success: boolean; message?: string; event?: EventItem }> {
  const isAdmin = username.toLowerCase() === 'admin';
  const sdmArr = Array.isArray(payload.sdm)
    ? payload.sdm
    : typeof payload.sdm === 'string'
      ? payload.sdm.split(',').map((s: string) => s.trim()).filter(Boolean)
      : undefined;

  if (isSupabaseConfigured() && supabase) {
    try {
      // Check current status if non-admin
      if (!isAdmin) {
        const { data: existing, error: fetchErr } = await supabase
          .from('events')
          .select('status')
          .eq('id', eventId)
          .single();
        if (fetchErr || !existing) {
          return { success: false, message: 'Kegiatan tidak ditemukan' };
        }
        if (existing.status !== 'planned') {
          return {
            success: false,
            message: 'Aktivasi yang sudah diverifikasi tidak dapat diedit oleh outlet. Hubungi Admin Area.'
          };
        }
      }

      const updates: any = {
        updated_at: new Date().toISOString()
      };
      if (payload.type) updates.type = payload.type;
      if (payload.title) updates.title = payload.title;
      if (payload.location) updates.location = payload.location;
      if (payload.date) updates.date = payload.date;
      if (payload.time) updates.time = payload.time;
      if (sdmArr) updates.sdm = sdmArr;
      if (payload.targetQty !== undefined) updates.target_qty = Number(payload.targetQty);
      if (payload.targetRevenue !== undefined) updates.target_revenue = Number(payload.targetRevenue);
      if (payload.notes !== undefined) updates.notes = payload.notes;

      if (payload.realization && typeof payload.realization === 'object') {
        const { data: existingReal } = await supabase
          .from('realizations')
          .select('*')
          .eq('event_id', eventId)
          .maybeSingle();

        const realUpsert = {
          event_id: eventId,
          completed_at: existingReal?.completed_at || new Date().toISOString(),
          actual_qty: payload.realization.actualQty !== undefined ? Number(payload.realization.actualQty) : (existingReal?.actual_qty || 0),
          actual_revenue: payload.realization.actualRevenue !== undefined ? Number(payload.realization.actualRevenue) : (Number(existingReal?.actual_revenue) || 0),
          sdm: existingReal?.sdm || sdmArr || [],
          evaluasi: payload.realization.evaluasi !== undefined ? payload.realization.evaluasi : (existingReal?.evaluasi || ''),
          has_constraint: payload.realization.hasConstraint !== undefined ? !!payload.realization.hasConstraint : (existingReal?.has_constraint || false),
          is_verified: true
        };
        const { error: realErr } = await supabase.from('realizations').upsert(realUpsert, { onConflict: 'event_id' });
        if (realErr) {
          return { success: false, message: realErr.message || 'Gagal memperbarui realisasi di Supabase' };
        }
        updates.status = 'completed';
      }

      const { data, error } = await supabase
        .from('events')
        .update(updates)
        .eq('id', eventId)
        .select(`*, realizations (*), event_photos (*)`)
        .single();

      if (error || !data) {
        return { success: false, message: error?.message || 'Gagal memperbarui aktivasi' };
      }

      const r = Array.isArray(data.realizations)
        ? (data.realizations[0] || null)
        : (data.realizations || null);
      return {
        success: true,
        message: 'Aktivasi berhasil diperbarui',
        event: {
          id: data.id,
          outletId: data.outlet_id,
          outletName: data.outlet_name,
          createdBy: data.created_by,
          type: data.type,
          title: data.title,
          location: data.location,
          date: data.date,
          time: data.time,
          sdm: data.sdm || [],
          targetQty: data.target_qty,
          targetRevenue: Number(data.target_revenue),
          notes: data.notes || '',
          status: data.status as 'planned' | 'completed' | 'verified',
          verifiedAt: data.verified_at || undefined,
          verifiedBy: data.verified_by || undefined,
          realization: r
            ? {
                completedAt: r.completed_at,
                actualQty: r.actual_qty,
                actualRevenue: Number(r.actual_revenue),
                sdm: r.sdm || [],
                evaluasi: r.evaluasi || '',
                hasConstraint: r.has_constraint || false,
                isVerified: r.is_verified || false,
                photos: (data.event_photos || []).map((p: any) => ({
                  caption: p.caption || '',
                  url: p.url
                }))
              }
            : null,
          createdAt: data.created_at
        }
      };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal memperbarui aktivasi di Supabase' };
    }
  }

  try {
    const res = await fetch(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user': username
      },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('updateEvent error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

export async function deleteEvent(username: string, eventId: string): Promise<{ success: boolean; message?: string }> {
  if (isSupabaseConfigured() && supabase) {
    try {
      await supabase.from('event_photos').delete().eq('event_id', eventId);
      await supabase.from('realizations').delete().eq('event_id', eventId);
      const { error } = await supabase.from('events').delete().eq('id', eventId);
      if (error) {
        return { success: false, message: error.message || 'Gagal menghapus aktivasi di Supabase' };
      }
      return { success: true, message: `Kegiatan aktivasi ${eventId} berhasil dihapus` };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal menghapus aktivasi di Supabase' };
    }
  }

  try {
    const res = await fetch(`/api/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
      headers: {
        'x-user': username
      }
    });
    return await res.json();
  } catch (err) {
    console.error('deleteEvent error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

export async function submitRealization(username: string, eventId: string, payload: any): Promise<boolean> {
  if (isSupabaseConfigured() && supabase) {
    try {
      // 1. Insert / Upsert Realization (langsung valid, tidak perlu verifikasi ulang)
      const { error: realErr } = await supabase.from('realizations').upsert({
        event_id: eventId,
        completed_at: payload.completedAt || new Date().toISOString(),
        actual_qty: Number(payload.actualQty) || 0,
        actual_revenue: Number(payload.actualRevenue) || 0,
        sdm: payload.sdm || [],
        evaluasi: payload.evaluasi || '',
        has_constraint: !!payload.hasConstraint,
        is_verified: true
      }, { onConflict: 'event_id' });

      if (realErr) {
        console.error('Supabase realization upsert error:', realErr);
        return false;
      }

      // 2. Update status in events
      const { error: evErr } = await supabase.from('events').update({
        status: 'completed',
        updated_at: new Date().toISOString()
      }).eq('id', eventId);

      if (evErr) {
        console.error('Supabase event status update error:', evErr);
        return false;
      }

      // 3. Replace & save photos if provided
      if (Array.isArray(payload.photos)) {
        await supabase.from('event_photos').delete().eq('event_id', eventId);
        const validPhotos = payload.photos.filter((p: any) => p && p.url);
        if (validPhotos.length > 0) {
          const photoRecords = validPhotos.map((p: any) => ({
            event_id: eventId,
            caption: p.caption || '',
            url: p.url
          }));
          const { error: photoErr } = await supabase.from('event_photos').insert(photoRecords);
          if (photoErr) {
            console.error('Supabase event_photos insert error:', photoErr);
            return false;
          }
        }
      }

      return true;
    } catch (err) {
      console.error('Supabase submitRealization error:', err);
      return false;
    }
  }

  try {
    const res = await fetch(`/api/events/${eventId}/realization`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user': username
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    return !!data.success;
  } catch (err) {
    console.error('submitRealization error:', err);
    return false;
  }
}

export async function uploadPhoto(file: File, caption?: string): Promise<{ success: boolean; url: string; caption: string }> {
  // 1. Upload directly to Supabase Storage bucket 'event-photos' when Supabase is configured
  if (isSupabaseConfigured() && supabase) {
    try {
      const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '');
      const filePath = `photos/${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('event-photos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type || 'image/jpeg'
        });

      if (!uploadError) {
        const { data: publicData } = supabase.storage.from('event-photos').getPublicUrl(filePath);
        if (publicData?.publicUrl) {
          return {
            success: true,
            url: publicData.publicUrl,
            caption: caption || file.name || 'Foto Dokumentasi'
          };
        }
      } else {
        console.warn('Supabase Storage upload error, falling back:', uploadError.message);
      }
    } catch (err) {
      console.warn('Supabase Storage upload exception, falling back:', err);
    }
  } else {
    // 2. Local Express /api/upload
    try {
      const formData = new FormData();
      formData.append('photo', file);
      if (caption) {
        formData.append('caption', caption);
      }

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        if (data && data.url) {
          return {
            success: true,
            url: data.url,
            caption: data.caption || caption || ''
          };
        }
      }
    } catch (err) {
      console.warn('Backend /api/upload unavailable, falling back to DataURL:', err);
    }
  }

  // Fallback to base64 DataURL (for offline, static, or direct Supabase storage)
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        success: true,
        url: reader.result as string,
        caption: caption || file.name || 'Foto Dokumentasi'
      });
    };
    reader.onerror = () => {
      resolve({
        success: false,
        url: '',
        caption: caption || ''
      });
    };
    reader.readAsDataURL(file);
  });
}

export async function verifyEvent(eventId: string, adminName = 'Admin Marketing Area'): Promise<boolean> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { error } = await supabase
        .from('events')
        .update({
          status: 'verified',
          verified_at: new Date().toISOString(),
          verified_by: adminName,
          updated_at: new Date().toISOString()
        })
        .eq('id', eventId);
      return !error;
    } catch (err) {
      console.error('Supabase verifyEvent error:', err);
      return false;
    }
  }

  try {
    const res = await fetch(`/api/events/${eventId}/verify`, {
      method: 'POST',
      headers: { 'x-user': 'admin' }
    });
    const data = await res.json();
    return !!data.success;
  } catch (err) {
    console.error('verifyEvent error:', err);
    return false;
  }
}

// ====================================================================
// ACTIVATION TYPES API
// ====================================================================

export async function fetchActivationTypes(): Promise<ActivationType[]> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const [typesRes, eventsRes] = await Promise.all([
        supabase.from('activation_types').select('*').order('name'),
        supabase.from('events').select('type')
      ]);

      if (!typesRes.error && typesRes.data) {
        const eventsData = eventsRes.data || [];
        return typesRes.data.map(t => {
          const count = eventsData.filter((e: any) => (e.type || '').toLowerCase().trim() === (t.name || '').toLowerCase().trim()).length;
          return {
            id: t.id,
            name: t.name,
            description: t.description || '',
            icon: t.icon || 'Store',
            color: t.color || '#0066CC',
            isActive: t.is_active !== undefined ? t.is_active : true,
            eventCount: count,
            createdAt: t.created_at,
            updatedAt: t.updated_at
          };
        });
      }
    } catch (err) {
      console.error('Supabase fetchActivationTypes error:', err);
    }
  }

  try {
    const res = await fetch('/api/activation-types');
    const data = await res.json();
    return data.types || [];
  } catch (err) {
    console.error('fetchActivationTypes error:', err);
    return [];
  }
}

export async function createActivationType(adminUsername: string, payload: any): Promise<{ success: boolean; message?: string; item?: ActivationType }> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const slug = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `type-${Date.now()}`;
      const { data, error } = await supabase.from('activation_types').insert({
        id: slug,
        name: payload.name.trim(),
        description: payload.description || '',
        icon: payload.icon || 'Store',
        color: payload.color || '#0066CC',
        is_active: payload.isActive !== undefined ? !!payload.isActive : true
      }).select().single();

      if (error) return { success: false, message: error.message };
      return {
        success: true,
        message: 'Jenis Aktivasi berhasil ditambahkan',
        item: {
          id: data.id,
          name: data.name,
          description: data.description,
          icon: data.icon,
          color: data.color,
          isActive: data.is_active,
          eventCount: 0
        }
      };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal menyimpan jenis aktivasi ke Supabase' };
    }
  }

  try {
    const res = await fetch('/api/activation-types', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user': adminUsername
      },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('createActivationType error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

export async function updateActivationType(adminUsername: string, id: string, payload: any): Promise<{ success: boolean; message?: string; item?: ActivationType }> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const updates: any = { updated_at: new Date().toISOString() };
      if (payload.name) updates.name = payload.name.trim();
      if (payload.description !== undefined) updates.description = payload.description;
      if (payload.icon) updates.icon = payload.icon;
      if (payload.color) updates.color = payload.color;
      if (payload.isActive !== undefined) updates.is_active = !!payload.isActive;

      const { data, error } = await supabase
        .from('activation_types')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) return { success: false, message: error.message };
      return {
        success: true,
        message: 'Jenis Aktivasi berhasil diperbarui',
        item: {
          id: data.id,
          name: data.name,
          description: data.description,
          icon: data.icon,
          color: data.color,
          isActive: data.is_active
        }
      };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal mengupdate jenis aktivasi di Supabase' };
    }
  }

  try {
    const res = await fetch(`/api/activation-types/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user': adminUsername
      },
      body: JSON.stringify(payload)
    });
    return await res.json();
  } catch (err) {
    console.error('updateActivationType error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

export async function deleteActivationType(adminUsername: string, id: string): Promise<{ success: boolean; message?: string }> {
  if (isSupabaseConfigured() && supabase) {
    try {
      const { error } = await supabase.from('activation_types').delete().eq('id', id);
      if (error) return { success: false, message: error.message };
      return { success: true, message: 'Jenis Aktivasi berhasil dihapus' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal menghapus jenis aktivasi di Supabase' };
    }
  }

  try {
    const res = await fetch(`/api/activation-types/${id}`, {
      method: 'DELETE',
      headers: {
        'x-user': adminUsername
      }
    });
    return await res.json();
  } catch (err) {
    console.error('deleteActivationType error:', err);
    return { success: false, message: 'Gagal terhubung ke server' };
  }
}

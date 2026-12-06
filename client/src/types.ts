export type ScreenType = 
  | 's-login'
  | 's-home' 
  | 's-rencana' 
  | 's-detail-rencana' 
  | 's-buat' 
  | 's-edit-rencana'
  | 's-realisasi'  
  | 's-detail-realisasi' 
  | 's-form-realisasi' 
  | 's-history'
  | 's-admin' 
  | 's-profil';

export type UserRole = 'pic' | 'admin' | 'viewer';

export interface MonthTarget {
  month: number; // 1 to 12
  monthName: string; // "Januari", "Februari", etc.
  targetRevenue: number;
  targetBox: number;
}

export interface SemesterTarget {
  semester: 1 | 2;
  name: string; // "Semester 1 (Jan – Jun)" | "Semester 2 (Jul – Des)"
  targetRevenue: number;
  targetBox: number;
  months: MonthTarget[];
}

export interface YearTarget {
  year: number;
  s1: SemesterTarget;
  s2: SemesterTarget;
}

export interface User {
  username: string;
  name: string;
  role: UserRole;
  outletId: string | null;
  outletName: string;
  avatar: string;
  targetMonthlyRevenue?: number;
  targetMonthlyBox?: number;
  yearlyTargets?: Record<string, YearTarget>;
  sdmList?: string[];
  password?: string;
}

export interface PhotoDocumentation {
  caption: string;
  url: string;
}

export interface RealizationData {
  completedAt: string;
  actualQty: number;
  actualRevenue: number;
  sdm: string[];
  evaluasi: string;
  hasConstraint: boolean;
  photos: PhotoDocumentation[];
  isVerified: boolean;
}

export interface EventItem {
  id: string; // e.g. "BPP11", "TJG01"
  outletId: string;
  outletName: string;
  createdBy: string;
  type: string;
  title: string;
  location: string;
  date: string;
  time: string;
  sdm: string[];
  targetQty: number;
  targetRevenue: number;
  notes: string;
  status: 'planned' | 'completed' | 'verified';
  realization: RealizationData | null;
  createdAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
}

export interface OutletRanking {
  outletId: string;
  name: string;
  fullName: string;
  totalEvents: number;
  completedEvents: number;
  plannedEvents: number;
  targetRevenue: number;
  actualRevenue: number;
  percentage: number;
}

export interface StatsData {
  success: boolean;
  role: UserRole;
  outletName?: string;
  totalEvents: number;
  completedEvents: number;
  plannedEvents: number;
  targetRevenue?: number;
  actualRevenue?: number;
  targetBox?: number;
  actualBox?: number;
  percentage?: number;
  totalOutlets?: number;
  totalTarget?: number;
  rankings?: OutletRanking[];
}

export interface ActivationType {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  targetBoxRecommendation?: number;
  targetRevenueRecommendation?: number;
  isActive: boolean;
  eventCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

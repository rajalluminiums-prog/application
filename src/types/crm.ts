export interface Customer {
  _id: string;
  name: string;
  mobile: string;
  email?: string;
  address?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Populated stats (from API)
  activeWorksCount?: number;
  completedWorksCount?: number;
  totalRevenue?: number;
  latestWorkStatus?: string;
}

export interface SizeEntry {
  widthFeet: number;
  widthInches: number;
  heightFeet: number;
  heightInches: number;
  areaSqFt: number;
  ratePerSqFt: number;
  pricingType: 'Per SqFt' | 'Fixed';
  calculatedPrice: number;
  manualPrice?: number;
  effectivePrice: number;
  quantity: number;
  lineTotal: number;
}

export type ServiceCategory = 'Windows' | 'Doors' | 'Profiles' | 'Partitions' | 'Custom' | 'Tuffan' | 'Fix';

export interface ServiceItem {
  _id: string;
  workId: string;
  serviceCategory: ServiceCategory;
  configuration: Record<string, string>;
  sizeEntries: SizeEntry[];
  totalCalculatedPrice: number;
  manualTotalPrice?: number;
  effectiveTotalPrice: number;
  description?: string;
  notes?: string;
  sortOrder: number;
}

export type WorkStatus = 'draft' | 'quotation_sent' | 'waiting_advance' | 'in_progress' | 'completed' | 'invoiced' | 'archived' | 'cancelled';

export interface Work {
  _id: string;
  customerId: string;
  workNumber: string;
  title: string;
  status: WorkStatus;
  startDate?: string;
  expectedCompletionDate?: string;
  completedDate?: string;
  calculatedTotal: number;
  manualTotal?: number;
  discountType?: 'percentage' | 'fixed';
  discountValue: number;
  discountedTotal?: number;
  finalAmount: number;
  totalAdvance: number;
  remainingBalance: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  _id: string;
  workId: string;
  customerId: string;
  amount: number;
  paymentType: 'advance' | 'partial' | 'final';
  paymentMethod: 'cash' | 'upi' | 'bank_transfer' | 'other';
  notes?: string;
  receivedDate: string;
}

export interface DashboardStats {
  totalCustomers: number;
  totalWorks: number;
  worksByStatus: Record<WorkStatus, number>;
  totalRevenue: number;
  pendingPayments: number;
  totalAdvances: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  overdueWorks: number;
  upcomingDeadlines: number;
  upcomingDeadlinesList?: any[];
}

// Constants (SERVICE_CATEGORIES, WORK_STATUS_LABELS, WORK_STATUS_COLORS)
// have been moved to src/constants/ for centralised management.
// Import them from '../constants' instead.

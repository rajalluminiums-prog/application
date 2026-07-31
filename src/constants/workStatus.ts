import { WorkStatus } from '../types/crm';

/**
 * Human-readable labels for work statuses.
 */
export const WORK_STATUS_LABELS: Record<WorkStatus, string> = {
  draft: 'Draft',
  quotation_sent: 'Quotation Sent',
  waiting_advance: 'Waiting for Advance',
  in_progress: 'In Progress',
  completed: 'Completed',
  invoiced: 'Invoiced',
  archived: 'Archived',
  cancelled: 'Cancelled',
};

/**
 * Color codes for work status badges and indicators.
 */
export const WORK_STATUS_COLORS: Record<WorkStatus, string> = {
  draft: '#94A3B8',
  quotation_sent: '#F59E0B',
  waiting_advance: '#F97316',
  in_progress: '#3B82F6',
  completed: '#10B981',
  invoiced: '#8B5CF6',
  archived: '#6B7280',
  cancelled: '#EF4444',
};

/**
 * Filter options for work list screens.
 */
export const WORK_STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Draft', value: 'draft' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Completed', value: 'completed' },
  { label: 'Invoiced', value: 'invoiced' },
] as const;

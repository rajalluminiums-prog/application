// ─────────────────────────────────────────────────────────────────────────────
// useInventory — React Query hooks for inventory management
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

export function useInventorySummary() {
  return useQuery({
    queryKey: ['inventory', 'summary'],
    queryFn: async () => {
      const { data } = await api.get('/inventory/summary');
      return data;
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useLowStock() {
  return useQuery({
    queryKey: ['inventory', 'low-stock'],
    queryFn: async () => {
      const { data } = await api.get('/inventory/low-stock');
      return data;
    },
    staleTime: 60 * 1000,
  });
}

export function useInventoryTransactions(partId?: string) {
  return useQuery({
    queryKey: ['inventory', 'transactions', partId],
    queryFn: async () => {
      const url = partId
        ? `/inventory/transactions?partId=${partId}`
        : '/inventory/transactions';
      const { data } = await api.get(url);
      return data.data;
    },
    staleTime: 60 * 1000,
  });
}

export function useRecordTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      partId: string;
      action: string;
      quantity: number;
      unitCost?: number;
      reason?: string;
    }) => {
      const { data } = await api.post('/inventory/transaction', body);
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['parts'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

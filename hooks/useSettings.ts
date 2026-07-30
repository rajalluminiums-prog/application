// ─────────────────────────────────────────────────────────────────────────────
// useSettings — React Query hooks for global settings
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data } = await api.get('/settings');
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

/** Update one or more settings as key-value pairs */
export function useUpdateSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (updates: Record<string, unknown>) => {
      const { data } = await api.put('/settings', updates);
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  });
}

export function usePricingHistory() {
  return useQuery({
    queryKey: ['settings', 'pricing-history'],
    queryFn: async () => {
      const { data } = await api.get('/settings/pricing/history');
      return data.data;
    },
  });
}

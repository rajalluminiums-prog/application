// ─────────────────────────────────────────────────────────────────────────────
// useCalculator — React Query hooks for calculations
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

interface ComputeInput {
  productId: string;
  width: number;
  height: number;
  depth?: number;
  quantity: number;
}

interface SaveInput extends ComputeInput {
  customerName?: string;
  customerPhone?: string;
  siteAddress?: string;
  notes?: string;
}

/** Run live computation without saving */
export function useCompute() {
  return useMutation({
    mutationFn: async (input: ComputeInput) => {
      const { data } = await api.post('/calculate/compute', input);
      return data.data;
    },
  });
}

/** Compute + save to database */
export function useSaveCalculation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveInput) => {
      const { data } = await api.post('/calculate/save', input);
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['calculations'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

/** Deduct inventory for a saved calculation */
export function useDeductInventory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (calculationId: string) => {
      const { data } = await api.post(`/calculate/${calculationId}/deduct-inventory`);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['parts'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

/** List saved calculation history */
export function useCalculationHistory() {
  return useQuery({
    queryKey: ['calculations'],
    queryFn: async () => {
      const { data } = await api.get('/calculate/history');
      return data.data;
    },
    staleTime: 60 * 1000,
  });
}

/** Get single calculation detail */
export function useCalculation(id: string) {
  return useQuery({
    queryKey: ['calculations', id],
    queryFn: async () => {
      const { data } = await api.get(`/calculate/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

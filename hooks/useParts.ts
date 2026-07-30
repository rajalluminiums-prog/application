// ─────────────────────────────────────────────────────────────────────────────
// useParts — React Query hooks for parts CRUD
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';

interface PartsFilter {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
}

export function useParts(filter: PartsFilter = {}) {
  const { page = 1, limit = 50, category, search } = filter;

  return useQuery({
    queryKey: ['parts', { page, limit, category, search }],
    queryFn: async () => {
      const parts: string[] = [`page=${page}`, `limit=${limit}`];
      if (category) parts.push(`category=${encodeURIComponent(category)}`);
      if (search) parts.push(`search=${encodeURIComponent(search)}`);

      const { data } = await api.get(`/parts?${parts.join('&')}`);
      return data;
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function usePart(id: string) {
  return useQuery({
    queryKey: ['parts', id],
    queryFn: async () => {
      const { data } = await api.get(`/parts/${id}`);
      return data.data;
    },
    enabled: !!id,
  });
}

export function useCreatePart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const { data } = await api.post('/parts', body);
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parts'] }),
  });
}

export function useUpdatePart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string } & Record<string, unknown>) => {
      const { data } = await api.put(`/parts/${id}`, body);
      return data.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['parts'] });
      qc.invalidateQueries({ queryKey: ['parts', vars.id] });
    },
  });
}

export function useDeletePart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/parts/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parts'] }),
  });
}

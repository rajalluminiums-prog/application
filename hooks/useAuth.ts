// ─────────────────────────────────────────────────────────────────────────────
// useAuth — React Query hooks for authentication
// ─────────────────────────────────────────────────────────────────────────────

import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { useAuthStore } from '../stores/authStore';

export function useCurrentUser() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const { data } = await api.get('/auth/me');
      return data.data;
    },
    enabled: isAuthenticated,
    staleTime: 10 * 60 * 1000,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: ['auth', 'users'],
    queryFn: async () => {
      const { data } = await api.get('/auth/users');
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

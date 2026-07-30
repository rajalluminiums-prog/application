import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { Customer, DashboardStats } from '../types/crm';
import { useContext } from 'react';
import { AuthContext } from '../AuthContext';

const getHeaders = (token: string | null) => ({
  headers: { Authorization: `Bearer ${token}` }
});

export const useCustomers = (search: string = '', filter: string = 'All', sort: string = 'Recent', page: number = 1) => {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['customers', { search, filter, sort, page }],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Customer[] }>('/api/customers', {
        params: { search, filter, sort, page },
        ...getHeaders(token)
      });
      return data.data;
    },
    enabled: !!token,
  });
};

export const useCustomer = (id: string) => {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['customer', id],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Customer }>(`/api/customers/${id}`, getHeaders(token));
      return data.data;
    },
    enabled: !!token && !!id,
  });
};

export const useCreateCustomer = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async (newCustomer: Partial<Customer>) => {
      const { data } = await api.post<{ success: boolean; data: Customer }>('/api/customers', newCustomer, getHeaders(token));
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useUpdateCustomer = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string, data: Partial<Customer> }) => {
      const response = await api.put<{ success: boolean; data: Customer }>(`/api/customers/${id}`, data, getHeaders(token));
      return response.data.data;
    },
    onSuccess: (_data: Customer, variables: { id: string; data: Partial<Customer> }) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', variables.id] });
    },
  });
};

export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/customers/${id}`, getHeaders(token));
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useDashboardStats = () => {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: DashboardStats }>('/api/dashboard/stats', getHeaders(token));
      return data.data;
    },
    enabled: !!token,
  });
};


import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { Work, ServiceItem, WorkStatus, Payment } from '../types/crm';
import { useContext } from 'react';
import { AuthContext } from '../AuthContext';

const getHeaders = (token: string | null) => ({
  headers: { Authorization: `Bearer ${token}` }
});

export const useWorks = (search: string = '', status: string = 'All', customerId?: string, sort: string = 'Recent', page: number = 1) => {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['works', { search, status, customerId, sort, page }],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Work[] }>('/api/works', {
        params: { search, status: status === 'All' ? '' : status, customerId, sort, page },
        ...getHeaders(token)
      });
      return data.data;
    },
    enabled: !!token,
  });
};

export const useWork = (id: string) => {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['work', id],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Work & { serviceItems: ServiceItem[] } }>(`/api/works/${id}`, getHeaders(token));
      return data.data;
    },
    enabled: !!token && !!id,
  });
};

export const useCustomerWorks = (customerId: string) => {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['customerWorks', customerId],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Work[] }>(`/api/customers/${customerId}/works`, getHeaders(token));
      return data.data;
    },
    enabled: !!token && !!customerId,
  });
};

export const useCreateWork = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async (workData: Partial<Work> & { items: Partial<ServiceItem>[] }) => {
      const { data } = await api.post<{ success: boolean; data: Work }>('/api/works', workData, getHeaders(token));
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['works'] });
      queryClient.invalidateQueries({ queryKey: ['customerWorks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });
};

export const useUpdateWork = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Work> }) => {
      const response = await api.put<{ success: boolean; data: Work }>(`/api/works/${id}`, data, getHeaders(token));
      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['works'] });
      queryClient.invalidateQueries({ queryKey: ['work', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['customerWorks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useUpdateWorkStatus = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: WorkStatus }) => {
      const response = await api.put<{ success: boolean; data: Work }>(`/api/works/${id}/status`, { status }, getHeaders(token));
      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['works'] });
      queryClient.invalidateQueries({ queryKey: ['work', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['customerWorks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useDeleteWork = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/api/works/${id}`, getHeaders(token));
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['works'] });
      queryClient.invalidateQueries({ queryKey: ['customerWorks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useAddServiceItem = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ workId, data }: { workId: string; data: Partial<ServiceItem> }) => {
      const response = await api.post<{ success: boolean; data: ServiceItem }>(`/api/works/${workId}/items`, data, getHeaders(token));
      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['work', variables.workId] });
    },
  });
};

export const useUpdateServiceItem = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ workId, itemId, data }: { workId: string; itemId: string; data: Partial<ServiceItem> }) => {
      const response = await api.put<{ success: boolean; data: ServiceItem }>(`/api/works/${workId}/items/${itemId}`, data, getHeaders(token));
      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['work', variables.workId] });
    },
  });
};

export const useDeleteServiceItem = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ workId, itemId }: { workId: string; itemId: string }) => {
      await api.delete(`/api/works/${workId}/items/${itemId}`, getHeaders(token));
      return { workId, itemId };
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['work', variables.workId] });
    },
  });
};

export const useCalculatePrice = () => {
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async (payload: { category: string; attributes: Record<string, string>; dimensions: { widthFeet: number; widthInches: number; heightFeet: number; heightInches: number } }) => {
      const response = await api.post<{ success: boolean; data?: { areaSqFt: number; pricePerSqFt: number; estimatedTotal: number; pricingType: string } }>('/api/rates/calculate', payload, getHeaders(token));
      if (!response.data.success || !response.data.data) {
        return { estimatedTotal: 0, pricePerSqFt: 0, areaSqFt: 0, pricingType: 'Per SqFt' };
      }
      return response.data.data;
    },
  });
};

export const usePayments = (workId: string) => {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['payments', workId],
    queryFn: async () => {
      const { data } = await api.get<{ success: boolean; data: Payment[] }>(`/api/works/${workId}/payments`, getHeaders(token));
      return data.data;
    },
    enabled: !!token && !!workId,
  });
};

export const useAddPayment = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ workId, data }: { workId: string; data: Partial<Payment> }) => {
      const response = await api.post<{ success: boolean; data: Payment }>(`/api/works/${workId}/payments`, data, getHeaders(token));
      return response.data.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['payments', variables.workId] });
      queryClient.invalidateQueries({ queryKey: ['work', variables.workId] });
      queryClient.invalidateQueries({ queryKey: ['works'] });
      queryClient.invalidateQueries({ queryKey: ['customerWorks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

export const useDeletePayment = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  
  return useMutation({
    mutationFn: async ({ workId, paymentId }: { workId: string; paymentId: string }) => {
      await api.delete(`/api/works/${workId}/payments/${paymentId}`, getHeaders(token));
      return { workId, paymentId };
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['payments', variables.workId] });
      queryClient.invalidateQueries({ queryKey: ['work', variables.workId] });
      queryClient.invalidateQueries({ queryKey: ['works'] });
      queryClient.invalidateQueries({ queryKey: ['customerWorks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
    },
  });
};

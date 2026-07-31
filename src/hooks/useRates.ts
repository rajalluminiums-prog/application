import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { useContext } from 'react';
import { AuthContext } from '../AuthContext';

interface ProductRate {
  _id: string;
  category: string;
  attributes: Record<string, string>;
  pricePerSqFt: number;
  minStandardSqft: number;
  fixedPriceUnderStandard: number;
  isActive: boolean;
}

export const useRates = () => {
  return useQuery({
    queryKey: ['rates'],
    queryFn: async () => {
      const response = await api.get('/api/rates');
      return response.data?.data as ProductRate[] || [];
    },
  });
};

export const useCreateRate = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);

  return useMutation({
    mutationFn: async (newRule: Omit<ProductRate, '_id'>) => {
      const response = await api.post('/api/rates', newRule, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data?.data as ProductRate;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rates'] });
    },
  });
};

export const useUpdateRate = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<ProductRate> }) => {
      const response = await api.put(`/api/rates/${id}`, data, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data?.data as ProductRate;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rates'] });
    },
  });
};

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { useContext } from 'react';
import { AuthContext } from '../AuthContext';

const getHeaders = (token: string | null) => ({
  headers: { Authorization: `Bearer ${token}` }
});

export interface Document {
  id: string;
  workId: string;
  documentType: 'quotation' | 'invoice';
  documentNumber: string;
  generatedAt: string;
}

export function useDocuments(workId: string) {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['works', workId, 'documents'],
    queryFn: async () => {
      const response = await api.get(`/api/works/${workId}/documents`, getHeaders(token));
      return response.data;
    },
    enabled: !!workId,
  });
}

export function useGenerateDocument(workId: string) {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  return useMutation({
    mutationFn: async ({ documentType }: { documentType: 'quotation' | 'invoice' }) => {
      const response = await api.post(`/api/works/${workId}/documents`, { documentType }, getHeaders(token));
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['works', workId, 'documents'] });
    },
  });
}

export function useUploadDocument(workId: string) {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  return useMutation({
    mutationFn: async ({ documentId, uri }: { documentId: string; uri: string }) => {
      const formData = new FormData();
      formData.append('pdf', {
        uri,
        name: `${documentId}.pdf`,
        type: 'application/pdf'
      } as any);

      const response = await api.post(`/api/works/${workId}/documents/${documentId}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['works', workId, 'documents'] });
    },
  });
}

export function useDeleteDocument(workId: string) {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  return useMutation({
    mutationFn: async (documentId: string) => {
      const response = await api.delete(`/api/works/${workId}/documents/${documentId}`, getHeaders(token));
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['works', workId, 'documents'] });
    },
  });
}

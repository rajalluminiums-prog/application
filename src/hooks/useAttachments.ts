import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';

import { useContext } from 'react';
import { AuthContext } from '../AuthContext';

const getHeaders = (token: string | null) => ({
  headers: { Authorization: `Bearer ${token}` }
});

export function useAttachments(workId: string, itemId: string) {
  const { token } = useContext(AuthContext);
  return useQuery({
    queryKey: ['attachments', workId, itemId],
    queryFn: async () => {
      const { data } = await api.get(`/api/works/${workId}/items/${itemId}/attachments`, getHeaders(token));
      return data.data;
    },
    enabled: !!workId && !!itemId,
  });
}

export function useUploadAttachment(workId: string, itemId: string) {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const { data } = await api.post(`/api/works/${workId}/items/${itemId}/attachments`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attachments', workId, itemId] });
    },
  });
}

export function useDeleteAttachment(workId: string, itemId: string) {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);
  return useMutation({
    mutationFn: async (attachmentId: string) => {
      const { data } = await api.delete(`/api/works/${workId}/items/${itemId}/attachments/${attachmentId}`, getHeaders(token));
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attachments', workId, itemId] });
    },
  });
}

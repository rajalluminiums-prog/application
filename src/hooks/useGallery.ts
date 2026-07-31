import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import { useContext } from 'react';
import { AuthContext } from '../AuthContext';
import { Platform } from 'react-native';

export interface GalleryItem {
  _id: string;
  imageUrl: string;
  category: string;
  title?: string;
  altText?: string;
  isVisible: boolean;
}

export const useGallery = () => {
  const { token } = useContext(AuthContext);

  return useQuery({
    queryKey: ['gallery'],
    queryFn: async () => {
      const response = await api.get('/api/gallery', {
        params: { admin: 'true' },
        headers: { Authorization: `Bearer ${token}` },
      });
      return (response.data?.data || []) as GalleryItem[];
    },
    enabled: !!token,
  });
};

export const useServiceItemGallery = (serviceItemId?: string) => {
  const { token } = useContext(AuthContext);

  return useQuery({
    queryKey: ['gallery', 'serviceItem', serviceItemId],
    queryFn: async () => {
      if (!serviceItemId || serviceItemId === 'undefined') return [];
      const response = await api.get('/api/gallery', {
        params: { serviceItemId, admin: 'true' },
        headers: { Authorization: `Bearer ${token}` },
      });
      return (response.data?.data || []) as GalleryItem[];
    },
    enabled: !!token && !!serviceItemId && serviceItemId !== 'undefined',
  });
};

export const useUpdateGalleryVisibility = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);

  return useMutation({
    mutationFn: async ({ id, isVisible }: { id: string; isVisible: boolean }) => {
      const response = await api.put(
        `/api/gallery/${id}`,
        { isVisible },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    },
    onMutate: async ({ id, isVisible }) => {
      await queryClient.cancelQueries({ queryKey: ['gallery'] });
      const previousGallery = queryClient.getQueryData<GalleryItem[]>(['gallery']);
      if (previousGallery) {
        queryClient.setQueryData<GalleryItem[]>(
          ['gallery'],
          previousGallery.map((item) =>
            item._id === id ? { ...item, isVisible } : item
          )
        );
      }
      return { previousGallery };
    },
    onError: (err, variables, context) => {
      if (context?.previousGallery) {
        queryClient.setQueryData(['gallery'], context.previousGallery);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
    },
  });
};

export const useDeleteGalleryItem = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/api/gallery/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
    },
  });
};

export const useUpdateGalleryItem = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<GalleryItem> }) => {
      const response = await api.put(`/api/gallery/${id}`, data, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data?.data as GalleryItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
    },
  });
};

export const useAnalyzeImage = () => {
  const { token } = useContext(AuthContext);

  return useMutation({
    mutationFn: async (uri: string) => {
      const form = new FormData();
      const uriParts = uri.split('.');
      const fileType = uriParts[uriParts.length - 1];

      form.append('file', {
        uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
        name: `upload.${fileType}`,
        type: `image/${fileType}`,
      } as any);

      const response = await api.post('/api/gallery/analyze-image', form, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data?.data;
    },
  });
};

export const useUploadGalleryItem = () => {
  const queryClient = useQueryClient();
  const { token } = useContext(AuthContext);

  return useMutation({
    mutationFn: async (data: {
      uri: string;
      title: string;
      category: string;
      type: string;
      dims: string;
      altText: string;
      width: number;
      height: number;
      lat?: number;
      lng?: number;
      accuracy?: number;
      linkedWorkId?: string;
      linkedServiceItemId?: string;
    }) => {
      let calcGridSpan = 'standard';
      const w = data.width || 1;
      const h = data.height || 1;
      if (w > 1200 && h > 1200) calcGridSpan = 'large';
      else if (w / h > 1.25) calcGridSpan = 'wide';
      else if (h / w > 1.25) calcGridSpan = 'tall';

      const form = new FormData();
      form.append('title', data.title);
      form.append('category', data.category);
      form.append('type', data.type);
      form.append('dims', data.dims);
      form.append('altText', data.altText);
      form.append('gridSpan', calcGridSpan);
      
      if (data.lat !== undefined) form.append('lat', data.lat.toString());
      if (data.lng !== undefined) form.append('lng', data.lng.toString());
      if (data.accuracy !== undefined) form.append('accuracy', data.accuracy.toString());
      if (data.linkedWorkId) form.append('linkedWorkId', data.linkedWorkId);
      if (data.linkedServiceItemId) form.append('linkedServiceItemId', data.linkedServiceItemId);

      const uriParts = data.uri.split('.');
      const fileType = uriParts[uriParts.length - 1];

      form.append('file', {
        uri: Platform.OS === 'ios' ? data.uri.replace('file://', '') : data.uri,
        name: `upload.${fileType}`,
        type: `image/${fileType}`,
      } as any);

      const response = await api.post('/api/gallery/upload', form, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      return response.data?.data as GalleryItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['gallery'] });
    },
  });
};

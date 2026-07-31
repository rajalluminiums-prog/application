import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, Modal, SafeAreaView, TouchableWithoutFeedback } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import { useAttachments, useUploadAttachment } from '../hooks/useAttachments';
import { useServiceItemGallery, GalleryItem } from '../hooks/useGallery';

export default function ServiceItemCard({ item, workStatus, workId }: any) {
  const { data: attachments, isLoading } = useAttachments(workId, item._id);
  const uploadAttachment = useUploadAttachment(workId, item._id);
  const { data: galleryItems, isLoading: isGalleryLoading } = useServiceItemGallery(item._id);
  const [viewerVisible, setViewerVisible] = React.useState(false);
  const [viewerImageUrl, setViewerImageUrl] = React.useState('');

  const isEditableStatus = ['in_progress', 'completed', 'invoiced'].includes(workStatus);

  const handleAddPhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'] as any,
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const asset = result.assets[0];
      const formData = new FormData();
      
      const filename = asset.uri.split('/').pop() || 'image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image/jpeg`;

      // @ts-ignore
      formData.append('image', {
        uri: asset.uri,
        name: filename,
        type,
      });

      try {
        await uploadAttachment.mutateAsync(formData);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (e) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }
  };

  return (
    <View style={styles.itemCard}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemCategory}>{item.serviceCategory}</Text>
        <Text style={styles.itemPrice}>₹{item.effectiveTotalPrice}</Text>
      </View>
      <Text style={styles.itemConfig}>
        {Object.entries(item.configuration || {}).map(([k, v]) => `${v}`).join(' • ')}
      </Text>
      <Text style={styles.itemSizesCount}>{item.sizeEntries?.length || 0} size entries</Text>
      
      {isEditableStatus && (
        <View style={styles.attachmentsSection}>
          <View style={styles.attachmentsHeader}>
             <Text style={styles.attachmentsTitle}>Photos</Text>
             <TouchableOpacity style={styles.addPhotoBtn} onPress={handleAddPhoto} disabled={uploadAttachment.isPending}>
               {uploadAttachment.isPending ? (
                 <ActivityIndicator size="small" color={theme.colors.primary} />
               ) : (
                 <>
                   <Ionicons name="camera-outline" size={16} color={theme.colors.primary} />
                   <Text style={styles.addPhotoText}>Add Photo</Text>
                 </>
               )}
             </TouchableOpacity>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.attachmentsList}>
            {isLoading ? (
              <ActivityIndicator size="small" color={theme.colors.primary} style={{ margin: 10 }} />
            ) : attachments && attachments.length > 0 ? (
              attachments.map((att: any) => (
                <TouchableOpacity 
                  key={att._id} 
                  style={styles.thumbnailContainer}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setViewerImageUrl(att.imageUrl); setViewerVisible(true); }}
                >
                  <Image source={{ uri: att.imageUrl }} style={styles.thumbnail} />
                </TouchableOpacity>
              ))
            ) : null}
          </ScrollView>
        </View>
      )}

      {galleryItems && galleryItems.length > 0 && (
        <View style={styles.attachmentsSection}>
          <View style={styles.attachmentsHeader}>
             <Text style={styles.attachmentsTitle}>Linked Gallery Projects</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.attachmentsList}>
            {galleryItems.map((gItem: GalleryItem) => (
              <TouchableOpacity 
                key={gItem._id} 
                style={styles.thumbnailContainer}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setViewerImageUrl(gItem.imageUrl); setViewerVisible(true); }}
              >
                <Image source={{ uri: gItem.imageUrl }} style={styles.thumbnail} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
      
      <Modal visible={viewerVisible} transparent={true} animationType="fade" onRequestClose={() => setViewerVisible(false)}>
        <SafeAreaView style={styles.viewerContainer}>
          <View style={styles.viewerHeader}>
            <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setViewerVisible(false); }} style={styles.viewerCloseBtn}>
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
          </View>
          <TouchableWithoutFeedback onPress={() => setViewerVisible(false)}>
            <View style={styles.viewerImageWrapper}>
              {viewerImageUrl ? <Image source={{ uri: viewerImageUrl }} style={styles.viewerImage} resizeMode="contain" /> : null}
            </View>
          </TouchableWithoutFeedback>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  itemCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemCategory: {
    ...theme.typography.title,
    color: theme.colors.primary,
  },
  itemPrice: {
    ...theme.typography.title,
    color: theme.colors.text,
  },
  itemConfig: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
    marginBottom: 8,
  },
  itemSizesCount: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  attachmentsSection: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  attachmentsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  attachmentsTitle: {
    ...theme.typography.bodyLarge,
    color: theme.colors.text,
  },
  addPhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.primary + '10',
  },
  addPhotoText: {
    ...theme.typography.label,
    color: theme.colors.primary,
    marginLeft: 4,
  },
  attachmentsList: {
    flexDirection: 'row',
  },
  thumbnailContainer: {
    marginRight: 8,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  viewerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
  },
  viewerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    zIndex: 10,
  },
  viewerCloseBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
  },
  viewerImageWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerImage: {
    width: '100%',
    height: '100%',
  },
});

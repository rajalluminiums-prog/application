import React, { useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Image, Switch, TouchableOpacity, ActivityIndicator, RefreshControl, Alert, Modal, TextInput, ScrollView, Platform, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { AuthContext } from '../AuthContext';
import { theme } from '../theme';
import Header from '../components/Header';
import api from '../api';

interface GalleryItem {
  _id: string;
  imageUrl: string;
  category: string;
  title?: string;
  altText?: string;
  isVisible: boolean;
}

const CATEGORIES = ['All', 'Windows', 'Doors', 'Partitions', 'Sliders', 'Profiles', 'Custom'];

export default function GalleryScreen() {
  const { token, logout } = useContext(AuthContext);
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // Edit State
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({
    title: '',
    category: '',
    type: '',
    dims: '',
    altText: '',
  });

  // Upload Modal State
  const [isUploadModalVisible, setUploadModalVisible] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Windows',
    type: '',
    dims: '',
    altText: '',
  });

  const fetchGallery = useCallback(async () => {
    try {
      const response = await api.get('/api/gallery', {
        params: { admin: 'true' },
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data && response.data.data) {
        setItems(response.data.data);
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error('Failed to fetch gallery', error);
      Alert.alert('Error', 'Could not load gallery items');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchGallery();
  }, [fetchGallery]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchGallery();
  };

  const toggleVisibility = async (id: string, currentStatus: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setItems(items.map(item => item._id === id ? { ...item, isVisible: !currentStatus } : item));
    
    try {
      await api.put(`/api/gallery/${id}`, 
        { isVisible: !currentStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setItems(items.map(item => item._id === id ? { ...item, isVisible: currentStatus } : item));
      Alert.alert('Error', 'Failed to update visibility');
    }
  };

  const deleteItem = (id: string) => {
    Alert.alert('Delete Image', 'Are you sure you want to delete this image?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          try {
            await api.delete(`/api/gallery/${id}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            setItems(items.filter(item => item._id !== id));
          } catch (error) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            Alert.alert('Error', 'Failed to delete image');
          }
        }
      }
    ]);
  };

  const openEdit = (item: GalleryItem) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingItem(item);
    setEditData({
      title: item.title || '',
      category: item.category || 'Windows',
      type: (item as any).type || '',
      dims: (item as any).dims || '',
      altText: item.altText || '',
    });
  };

  const saveEdit = async () => {
    if (!editingItem) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);

    try {
      const response = await api.put(`/api/gallery/${editingItem._id}`, editData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data?.success) {
        setItems(items.map(i => i._id === editingItem._id ? { ...i, ...editData } : i));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setEditingItem(null);
      } else {
        throw new Error('Update failed');
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to update project details');
    } finally {
      setSaving(false);
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
    }
  };

  const analyzeImage = async () => {
    if (!selectedImage) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setAnalyzing(true);
    
    try {
      const form = new FormData();
      const uriParts = selectedImage.uri.split('.');
      const fileType = uriParts[uriParts.length - 1];

      form.append('file', {
        uri: Platform.OS === 'ios' ? selectedImage.uri.replace('file://', '') : selectedImage.uri,
        name: `upload.${fileType}`,
        type: `image/${fileType}`,
      } as any);

      const response = await api.post('/api/gallery/analyze-image', form, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        },
      });

      if (response.data?.success && response.data?.data) {
        const { title, category, type, dims, altText } = response.data.data;
        setFormData({
          title: title || formData.title,
          category: category || formData.category,
          type: type || formData.type,
          dims: dims || formData.dims,
          altText: altText || formData.altText,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        throw new Error('Analysis failed');
      }
    } catch (error: any) {
      console.error(error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('AI Error', 'Could not analyze the image.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUpload = async () => {
    if (!selectedImage || !formData.title || !formData.type || !formData.dims || !formData.altText) {
      Alert.alert('Missing Fields', 'Please fill in all fields and select an image.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setUploading(true);

    try {
      let calcGridSpan = 'standard';
      const w = selectedImage.width || 1;
      const h = selectedImage.height || 1;
      if (w > 1200 && h > 1200) calcGridSpan = 'large';
      else if (w / h > 1.25) calcGridSpan = 'wide';
      else if (h / w > 1.25) calcGridSpan = 'tall';

      const form = new FormData();
      form.append('title', formData.title);
      form.append('category', formData.category);
      form.append('type', formData.type);
      form.append('dims', formData.dims);
      form.append('altText', formData.altText);
      form.append('gridSpan', calcGridSpan);
      
      const uriParts = selectedImage.uri.split('.');
      const fileType = uriParts[uriParts.length - 1];

      form.append('file', {
        uri: Platform.OS === 'ios' ? selectedImage.uri.replace('file://', '') : selectedImage.uri,
        name: `upload.${fileType}`,
        type: `image/${fileType}`,
      } as any);

      const response = await api.post('/api/gallery/upload', form, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        },
      });

      if (response.data?.success) {
        setItems([response.data.data, ...items]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setUploadModalVisible(false);
        setSelectedImage(null);
        setFormData({ title: '', category: 'Windows', type: '', dims: '', altText: '' });
      } else {
        throw new Error('Upload failed');
      }
    } catch (error: any) {
      console.error(error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Upload Error', 'Could not upload the image.');
    } finally {
      setUploading(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesCategory = activeCategory === 'All' || (item.category || '').toLowerCase() === activeCategory.toLowerCase();
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = 
        (item.title || '').toLowerCase().includes(searchLower) ||
        (item.altText || '').toLowerCase().includes(searchLower) ||
        (item.category || '').toLowerCase().includes(searchLower);
      
      return matchesCategory && matchesSearch;
    });
  }, [items, activeCategory, searchQuery]);

  const renderItem = ({ item }: { item: GalleryItem }) => (
    <View style={[styles.card, !item.isVisible && styles.cardHidden]}>
      <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
      
      {/* Premium Overlay for details */}
      <View style={styles.cardOverlay}>
        <View style={styles.infoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.title || item.altText || 'Untitled Project'}</Text>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{item.category || 'Uncategorized'}</Text>
            </View>
          </View>
          
          <View style={styles.actions}>
            <View style={styles.switchContainer}>
              <Switch
                value={item.isVisible}
                onValueChange={() => toggleVisibility(item._id, item.isVisible)}
                trackColor={{ false: 'rgba(255,255,255,0.3)', true: theme.colors.success }}
                thumbColor={theme.colors.surface}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => openEdit(item)} style={styles.editButton}>
                <Ionicons name="pencil" size={20} color={theme.colors.surface} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteItem(item._id)} style={styles.deleteButton}>
                <Ionicons name="trash" size={20} color={theme.colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title="Gallery Admin" 
        showLogo={true}
        rightAction={
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="person-circle-outline" size={32} color={theme.colors.textMuted} />
          </TouchableOpacity>
        }
      />
      <View style={styles.searchAndFiltersContainer}>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={theme.colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search projects..."
            placeholderTextColor={theme.colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearSearchBtn}>
              <Ionicons name="close-circle" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Chips */}
        <View style={styles.filtersWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContainer}>
            {CATEGORIES.map(category => (
              <TouchableOpacity
                key={category}
                style={[styles.filterChip, activeCategory === category && styles.filterChipActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setActiveCategory(category);
                }}
              >
                <Text style={[styles.filterText, activeCategory === category && styles.filterTextActive]}>
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="images-outline" size={64} color={theme.colors.border} />
              <Text style={styles.emptyText}>No projects found</Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setUploadModalVisible(true);
        }}
      >
        <Ionicons name="add" size={30} color={theme.colors.surface} />
      </TouchableOpacity>

      {/* Upload Modal */}
      <Modal visible={isUploadModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Project</Text>
              <TouchableOpacity onPress={() => setUploadModalVisible(false)}>
                <Ionicons name="close" size={28} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <TouchableOpacity style={styles.imagePickerBtn} onPress={pickImage}>
                {selectedImage ? (
                  <Image source={{ uri: selectedImage.uri }} style={styles.imagePreview} />
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <Ionicons name="cloud-upload-outline" size={40} color={theme.colors.primary} />
                    <Text style={styles.imagePlaceholderText}>Tap to select image</Text>
                  </View>
                )}
              </TouchableOpacity>

              {selectedImage && (
                <TouchableOpacity 
                   style={styles.analyzeBtn} 
                   onPress={analyzeImage}
                   disabled={analyzing}
                >
                   {analyzing ? <ActivityIndicator color="#FFF" /> : <Text style={styles.analyzeBtnText}>✨ Analyze with AI</Text>}
                </TouchableOpacity>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Title</Text>
                <TextInput style={styles.input} value={formData.title} onChangeText={t => setFormData({...formData, title: t})} placeholder="e.g. Modern Balcony" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Category</Text>
                <TextInput style={styles.input} value={formData.category} onChangeText={t => setFormData({...formData, category: t})} placeholder="Windows, Doors, Partitions..." />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Type</Text>
                <TextInput style={styles.input} value={formData.type} onChangeText={t => setFormData({...formData, type: t})} placeholder="e.g. 3-Track Slider" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Dimensions/Feature</Text>
                <TextInput style={styles.input} value={formData.dims} onChangeText={t => setFormData({...formData, dims: t})} placeholder="e.g. Aluminium Frame" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Alt Text (SEO)</Text>
                <TextInput style={styles.input} value={formData.altText} onChangeText={t => setFormData({...formData, altText: t})} placeholder="Description for screen readers" />
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={handleUpload} disabled={uploading}>
                {uploading ? <ActivityIndicator color={theme.colors.surface} /> : <Text style={styles.saveBtnText}>Upload Project</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit Modal */}
      <Modal visible={!!editingItem} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Project</Text>
              <TouchableOpacity onPress={() => setEditingItem(null)}>
                <Ionicons name="close" size={28} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Title</Text>
                <TextInput style={styles.input} value={editData.title} onChangeText={t => setEditData({...editData, title: t})} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Category</Text>
                <TextInput style={styles.input} value={editData.category} onChangeText={t => setEditData({...editData, category: t})} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Type</Text>
                <TextInput style={styles.input} value={editData.type} onChangeText={t => setEditData({...editData, type: t})} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Dimensions/Feature</Text>
                <TextInput style={styles.input} value={editData.dims} onChangeText={t => setEditData({...editData, dims: t})} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Alt Text (SEO)</Text>
                <TextInput style={styles.input} value={editData.altText} onChangeText={t => setEditData({...editData, altText: t})} />
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={saveEdit} disabled={saving}>
                {saving ? <ActivityIndicator color={theme.colors.surface} /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  searchAndFiltersContainer: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingBottom: 10,
  },
  logoutBtn: {
    padding: 4,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    marginHorizontal: theme.spacing.md,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    height: '100%',
  },
  clearSearchBtn: {
    padding: 4,
  },
  filtersWrapper: {
    height: 40,
  },
  filtersContainer: {
    paddingHorizontal: theme.spacing.md,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  filterTextActive: {
    color: theme.colors.surface,
  },
  list: {
    padding: theme.spacing.md,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    marginBottom: theme.spacing.xl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 15,
    elevation: 6,
    position: 'relative',
  },
  cardHidden: {
    opacity: 0.6,
  },
  image: {
    width: '100%',
    height: 300,
    backgroundColor: theme.colors.border,
  },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: theme.spacing.md,
    paddingTop: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 6,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  categoryBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  categoryBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  deleteButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 60, 60, 0.2)',
    borderRadius: 20,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 80,
  },
  emptyText: {
    marginTop: theme.spacing.md,
    color: theme.colors.textMuted,
    fontSize: 16,
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    backgroundColor: theme.colors.primary,
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 15,
    elevation: 10,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: '92%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.xl,
    paddingBottom: theme.spacing.md,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.text,
  },
  modalScroll: {
    padding: theme.spacing.lg,
    paddingBottom: 80,
  },
  imagePickerBtn: {
    width: '100%',
    height: 220,
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderText: {
    marginTop: 12,
    color: theme.colors.primary,
    fontWeight: '600',
    fontSize: 16,
  },
  analyzeBtn: {
    backgroundColor: '#1A1C1A',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    shadowColor: '#1A1C1A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  analyzeBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
  },
  inputGroup: {
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: theme.colors.text,
  },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: theme.spacing.md,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  saveBtnText: {
    color: theme.colors.surface,
    fontWeight: '800',
    fontSize: 18,
  }
});

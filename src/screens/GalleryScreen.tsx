import React, { useContext, useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Image, Switch, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { AuthContext } from '../AuthContext';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '../theme';
import { SERVICE_CATEGORIES } from '../constants';
import BottomSheet from '../components/ui/BottomSheet';
import { AppButton, AppTextInput, AppCard, AppBadge, AppFAB, AppSearchBar, AppFilterChips, AppEmptyState, WorkSelectionModal } from '../components/ui';
import ScreenContainer from '../components/layout/ScreenContainer';
import FormModal from '../components/layout/FormModal';
import GallerySkeleton from '../components/ui/GallerySkeleton';
import { useGallery, useUpdateGalleryVisibility, useDeleteGalleryItem, useUpdateGalleryItem, useAnalyzeImage, useUploadGalleryItem, GalleryItem } from '../hooks/useGallery';
import Dialog from '../services/DialogService';

const CATEGORIES = ['All', ...SERVICE_CATEGORIES];

export default function GalleryScreen() {
  const { logout } = useContext(AuthContext);
  
  const { data: items = [], isLoading: loading, refetch, isFetching: refreshing } = useGallery();
  const updateVisibilityMutation = useUpdateGalleryVisibility();
  const deleteMutation = useDeleteGalleryItem();
  const updateMutation = useUpdateGalleryItem();
  const analyzeMutation = useAnalyzeImage();
  const uploadMutation = useUploadGalleryItem();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  // Edit State
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [isEditCategorySelectorVisible, setEditCategorySelectorVisible] = useState(false);
  const [editData, setEditData] = useState({
    title: '',
    category: '',
    type: '',
    dims: '',
    altText: '',
  });

  // Upload Modal State
  const [isUploadModalVisible, setUploadModalVisible] = useState(false);
  const [isUploadCategorySelectorVisible, setUploadCategorySelectorVisible] = useState(false);
  const [isImagePickerOptionsVisible, setImagePickerOptionsVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Windows',
    type: '',
    dims: '',
    altText: '',
  });
  const [saveLocation, setSaveLocation] = useState(false);
  const [locationData, setLocationData] = useState<{lat: number, lng: number, accuracy: number} | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [linkToWork, setLinkToWork] = useState(false);
  const [isWorkSelectionModalVisible, setWorkSelectionModalVisible] = useState(false);
  const [linkedData, setLinkedData] = useState<{workId: string, serviceItemId: string} | null>(null);

  const onRefresh = () => {
    refetch();
  };

  const toggleVisibility = (id: string, currentStatus: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateVisibilityMutation.mutate(
      { id, isVisible: !currentStatus },
      {
        onError: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          Dialog.alert('Error', 'Failed to update visibility');
        }
      }
    );
  };

  const deleteItem = (id: string) => {
    Dialog.alert('Delete Image', 'Are you sure you want to delete this image?', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          deleteMutation.mutate(id, {
            onError: () => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Dialog.alert('Error', 'Failed to delete image');
            }
          });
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

  const saveEdit = () => {
    if (!editingItem) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    updateMutation.mutate({ id: editingItem._id, data: editData }, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setEditingItem(null);
      },
      onError: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Dialog.alert('Error', 'Failed to update project details');
      }
    });
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
      setImagePickerOptionsVisible(false);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Dialog.alert('Permission Denied', 'Camera permission is required to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0]);
      setImagePickerOptionsVisible(false);
    }
  };

  const showImagePickerOptions = () => {
    setImagePickerOptionsVisible(true);
  };

  const analyzeImage = () => {
    if (!selectedImage) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    analyzeMutation.mutate(selectedImage.uri, {
      onSuccess: (data) => {
        const { title, category, type, dims, altText } = data;
        setFormData({
          title: title || formData.title,
          category: category || formData.category,
          type: type || formData.type,
          dims: dims || formData.dims,
          altText: altText || formData.altText,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      },
      onError: (error) => {
        console.error(error);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Dialog.alert('AI Error', 'Could not analyze the image.');
      }
    });
  };

  const handleLocationToggle = async (value: boolean) => {
    setSaveLocation(value);
    if (value) {
      setIsGettingLocation(true);
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Dialog.alert('Permission Denied', 'Location permission is required to save project coordinates.');
          setSaveLocation(false);
          setIsGettingLocation(false);
          return;
        }

        const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setLocationData({
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          accuracy: location.coords.accuracy || 0,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        Dialog.alert('Location Error', 'Failed to get current location. Please ensure GPS is enabled.');
        setSaveLocation(false);
        setLocationData(null);
      } finally {
        setIsGettingLocation(false);
      }
    } else {
      setLocationData(null);
    }
  };

  const handleLinkToggle = (value: boolean) => {
    if (value) {
      setWorkSelectionModalVisible(true);
    } else {
      setLinkToWork(false);
      setLinkedData(null);
    }
  };

  const handleWorkSelect = (workId: string, serviceItemId: string) => {
    setLinkedData({ workId, serviceItemId });
    setLinkToWork(true);
    setWorkSelectionModalVisible(false);
  };

  const handleUpload = () => {
    if (!selectedImage || !formData.title || !formData.type || !formData.dims || !formData.altText) {
      Dialog.alert('Missing Fields', 'Please fill in all fields and select an image.');
      return;
    }

    if (saveLocation && isGettingLocation) {
      Dialog.alert('Wait', 'Still acquiring location data. Please wait a moment.');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    uploadMutation.mutate({
      uri: selectedImage.uri,
      title: formData.title,
      category: formData.category,
      type: formData.type,
      dims: formData.dims,
      altText: formData.altText,
      width: selectedImage.width || 1,
      height: selectedImage.height || 1,
      lat: locationData?.lat,
      lng: locationData?.lng,
      accuracy: locationData?.accuracy,
      linkedWorkId: linkedData?.workId,
      linkedServiceItemId: linkedData?.serviceItemId,
    }, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setUploadModalVisible(false);
        setSelectedImage(null);
        setFormData({ title: '', category: 'Windows', type: '', dims: '', altText: '' });
        setSaveLocation(false);
        setLocationData(null);
        setLinkToWork(false);
        setLinkedData(null);
      },
      onError: (error) => {
        console.error(error);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Dialog.alert('Upload Error', 'Could not upload the image.');
      }
    });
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
    <AppCard padding="none" style={[styles.card, !item.isVisible && styles.cardHidden]}>
      <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
      
      {/* Premium Overlay for details */}
      <LinearGradient 
        colors={['transparent', 'rgba(0,0,0,0.85)']} 
        style={styles.cardOverlay}
      >
        <View style={styles.infoRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>{item.title || item.altText || 'Untitled Project'}</Text>
            <View style={{ alignSelf: 'flex-start' }}>
              <AppBadge label={item.category || 'Uncategorized'} variant="category" />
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
      </LinearGradient>
    </AppCard>
  );

  return (
    <ScreenContainer 
      title="Gallery Admin" 
      showLogo={true}
      rightAction={
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="person-circle-outline" size={32} color={theme.colors.textMuted} />
        </TouchableOpacity>
      }
      scrollable={false}
    >
      <View style={styles.searchAndFiltersContainer}>
        <View style={styles.searchWrapper}>
          <AppSearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search projects..."
          />
        </View>
        <AppFilterChips
          options={CATEGORIES}
          selected={activeCategory}
          onSelect={(cat) => {
            Haptics.selectionAsync();
            setActiveCategory(cat);
          }}
          horizontal
        />
      </View>
      
      {loading ? (
        <GallerySkeleton />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListEmptyComponent={
            <AppEmptyState
              icon="images-outline"
              message="No projects found"
            />
          }
        />
      )}

      {/* Floating Action Button */}
      <AppFAB 
        icon="add" 
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setUploadModalVisible(true);
        }}
      />

      {/* Upload Modal */}
      <FormModal
        visible={isUploadModalVisible}
        onClose={() => setUploadModalVisible(false)}
        title="New Project"
        onSave={handleUpload}
        saveLabel="Upload Project"
        saving={uploadMutation.isPending}
      >
        <TouchableOpacity style={styles.imagePickerBtn} onPress={showImagePickerOptions}>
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
          <AppButton 
            onPress={analyzeImage}
            disabled={analyzeMutation.isPending}
            loading={analyzeMutation.isPending}
            style={styles.analyzeBtn}
            variant="primary"
          >
            ✨ Analyze with AI
          </AppButton>
        )}

        <AppTextInput label="Title" value={formData.title} onChangeText={t => setFormData({...formData, title: t})} placeholder="e.g. Modern Balcony" />

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category</Text>
          <TouchableOpacity 
            style={[styles.input, { justifyContent: 'center' }]} 
            onPress={() => setUploadCategorySelectorVisible(true)}
          >
            <Text style={{ color: formData.category ? theme.colors.text : theme.colors.textMuted }}>
              {formData.category || "Select a Category"}
            </Text>
          </TouchableOpacity>
        </View>

        <AppTextInput label="Type" value={formData.type} onChangeText={t => setFormData({...formData, type: t})} placeholder="e.g. 3-Track Slider" />
        <AppTextInput label="Dimensions/Feature" value={formData.dims} onChangeText={t => setFormData({...formData, dims: t})} placeholder="e.g. Aluminium Frame" />
        <AppTextInput label="Alt Text (SEO)" value={formData.altText} onChangeText={t => setFormData({...formData, altText: t})} placeholder="Description for screen readers" />

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Save Project Location</Text>
            <Text style={styles.toggleSubtitle}>Record exact GPS coordinates for this project</Text>
          </View>
          <Switch
            value={saveLocation}
            onValueChange={handleLocationToggle}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            disabled={isGettingLocation}
          />
        </View>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.toggleTitle}>Link to CRM Work</Text>
            <Text style={styles.toggleSubtitle}>Attach this image to an existing work's service item</Text>
          </View>
          <Switch
            value={linkToWork || !!linkedData}
            onValueChange={handleLinkToggle}
            trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
          />
        </View>
        {linkedData && (
          <View style={[styles.linkedInfo, { justifyContent: 'space-between' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="link" size={16} color={theme.colors.primary} />
              <Text style={styles.linkedInfoText}>Linked to Work ID: ...{linkedData.workId.slice(-4)}</Text>
            </View>
            <TouchableOpacity onPress={() => { setLinkedData(null); setLinkToWork(false); }} style={{ padding: 4 }}>
              <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        )}
      </FormModal>

      <WorkSelectionModal
        visible={isWorkSelectionModalVisible}
        onClose={() => {
          setWorkSelectionModalVisible(false);
          if (!linkedData) setLinkToWork(false);
        }}
        onSelect={handleWorkSelect}
      />

      {/* Edit Modal */}
      <FormModal
        visible={!!editingItem}
        onClose={() => setEditingItem(null)}
        title="Edit Project"
        onSave={saveEdit}
        saveLabel="Save Changes"
        saving={updateMutation.isPending}
      >
        <AppTextInput label="Title" value={editData.title} onChangeText={t => setEditData({...editData, title: t})} />

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Category</Text>
          <TouchableOpacity 
            style={[styles.input, { justifyContent: 'center' }]} 
            onPress={() => setEditCategorySelectorVisible(true)}
          >
            <Text style={{ color: editData.category ? theme.colors.text : theme.colors.textMuted }}>
              {editData.category || "Select a Category"}
            </Text>
          </TouchableOpacity>
        </View>

        <AppTextInput label="Type" value={editData.type} onChangeText={t => setEditData({...editData, type: t})} />
        <AppTextInput label="Dimensions/Feature" value={editData.dims} onChangeText={t => setEditData({...editData, dims: t})} />
        <AppTextInput label="Alt Text (SEO)" value={editData.altText} onChangeText={t => setEditData({...editData, altText: t})} />
      </FormModal>

      {/* Upload Category Bottom Sheet */}
      <BottomSheet 
        visible={isUploadCategorySelectorVisible} 
        onClose={() => setUploadCategorySelectorVisible(false)}
        title="Select Category"
      >
        {SERVICE_CATEGORIES.map(category => (
          <TouchableOpacity 
            key={category} 
            style={[
              styles.bottomSheetItem, 
              formData.category === category && styles.bottomSheetItemActive
            ]}
            onPress={() => {
              setFormData({ ...formData, category });
              setUploadCategorySelectorVisible(false);
            }}
          >
            <Text style={[
              styles.bottomSheetItemText, 
              formData.category === category && styles.bottomSheetItemTextActive
            ]}>{category}</Text>
            {formData.category === category && (
              <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
            )}
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* Edit Category Bottom Sheet */}
      <BottomSheet 
        visible={isEditCategorySelectorVisible} 
        onClose={() => setEditCategorySelectorVisible(false)}
        title="Select Category"
      >
        {SERVICE_CATEGORIES.map(category => (
          <TouchableOpacity 
            key={category} 
            style={[
              styles.bottomSheetItem, 
              editData.category === category && styles.bottomSheetItemActive
            ]}
            onPress={() => {
              setEditData({ ...editData, category });
              setEditCategorySelectorVisible(false);
            }}
          >
            <Text style={[
              styles.bottomSheetItemText, 
              editData.category === category && styles.bottomSheetItemTextActive
            ]}>{category}</Text>
            {editData.category === category && (
              <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
            )}
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* Image Picker Options Bottom Sheet */}
      <BottomSheet 
        visible={isImagePickerOptionsVisible} 
        onClose={() => setImagePickerOptionsVisible(false)}
        title="Project Image"
      >
        <View style={styles.pickerOptionsContainer}>
          <TouchableOpacity style={styles.pickerOptionCard} onPress={takePhoto}>
            <View style={[styles.pickerIconWrapper, { backgroundColor: 'rgba(59, 130, 246, 0.1)' }]}>
              <Ionicons name="camera" size={32} color="#3b82f6" />
            </View>
            <Text style={styles.pickerOptionTitle}>Take Photo</Text>
            <Text style={styles.pickerOptionDesc}>Use your camera</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.pickerOptionCard} onPress={pickImage}>
            <View style={[styles.pickerIconWrapper, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
              <Ionicons name="images" size={32} color="#10b981" />
            </View>
            <Text style={styles.pickerOptionTitle}>Choose from Gallery</Text>
            <Text style={styles.pickerOptionDesc}>Select an existing image</Text>
          </TouchableOpacity>
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchAndFiltersContainer: {
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingTop: theme.spacing.md,
    paddingBottom: 10,
  },
  searchWrapper: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: 8,
  },
  logoutBtn: {
    padding: 4,
  },
  list: {
    padding: theme.spacing.md,
    paddingBottom: 20,
  },
  card: {
    marginBottom: theme.spacing.xl,
    position: 'relative',
    borderRadius: theme.borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 0,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  cardHidden: {
    opacity: 0.6,
  },
  image: {
    width: '100%',
    height: 320,
    backgroundColor: theme.colors.border,
  },
  cardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: theme.spacing.lg,
    paddingTop: 80,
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
    marginBottom: theme.spacing.xl,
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: theme.spacing.sm,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  toggleSubtitle: {
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  linkedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.md,
    marginTop: -theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  linkedInfoText: {
    marginLeft: 6,
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
  },
  bottomSheetItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingVertical: 16, 
    borderBottomWidth: 1, 
    borderBottomColor: theme.colors.border 
  },
  bottomSheetItemActive: { 
    backgroundColor: theme.colors.surfaceVariant, 
    marginHorizontal: -theme.spacing.lg, 
    paddingHorizontal: theme.spacing.lg 
  },
  bottomSheetItemText: { 
    fontSize: 16, 
    color: theme.colors.text 
  },
  bottomSheetItemTextActive: { 
    fontWeight: '700', 
    color: theme.colors.primary 
  },
  pickerOptionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.md,
    gap: theme.spacing.md,
  },
  pickerOptionCard: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  pickerIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  pickerOptionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  pickerOptionDesc: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textAlign: 'center',
  }
});

import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Linking, RefreshControl, Platform, SafeAreaView, Modal, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import { useCustomer, useUpdateCustomer, useDeleteCustomer } from '../hooks/useCustomers';
import { useCustomerWorks } from '../hooks/useWorks';
import Header from '../components/Header';
import { Customer, WORK_STATUS_COLORS, WORK_STATUS_LABELS } from '../types/crm';

export default function CustomerDetailsScreen({ route, navigation }: any) {
  const { customerId } = route.params;
  const { data: customer, isLoading, refetch, isRefetching } = useCustomer(customerId);
  const { data: works, isLoading: worksLoading, refetch: refetchWorks } = useCustomerWorks(customerId);
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const [refreshing, setRefreshing] = useState(false);
  const [isModalVisible, setModalVisible] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    address: '',
    notes: '',
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchWorks()]);
    setRefreshing(false);
  }, [refetch, refetchWorks]);

  const openEdit = () => {
    if (!customer) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFormData({
      name: customer.name,
      mobile: customer.mobile,
      email: customer.email || '',
      address: customer.address || '',
      notes: customer.notes || '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.mobile) {
      Alert.alert('Validation', 'Name and Mobile are required.');
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      await updateCustomer.mutateAsync({ id: customerId, data: formData });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to update customer');
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Customer', 'Are you sure you want to delete this customer? All their works will also be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: 'Delete', 
        style: 'destructive',
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          try {
            await deleteCustomer.mutateAsync(customerId);
            navigation.goBack();
          } catch (error) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            Alert.alert('Error', 'Failed to delete customer');
          }
        }
      }
    ]);
  };

  const handleCall = () => {
    if (customer?.mobile) {
      Linking.openURL(`tel:${customer.mobile}`);
    }
  };

  if (isLoading && !isRefetching) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (!customer) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Customer not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title={customer.name}
        showBack={true}
        rightAction={
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openEdit(); }} style={styles.editBtn}>
            <Ionicons name="pencil" size={24} color={theme.colors.primary} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Info Card */}
        <View style={styles.infoCard}>
          <TouchableOpacity style={styles.infoRow} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleCall(); }}>
            <View style={styles.iconBox}>
              <Ionicons name="call" size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoLabel}>Phone</Text>
              <Text style={styles.infoValue}>{customer.mobile}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
          </TouchableOpacity>

          {customer.email && (
            <View style={styles.infoRow}>
              <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                <Ionicons name="mail" size={20} color="#10B981" />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{customer.email}</Text>
              </View>
            </View>
          )}

          {customer.address && (
            <View style={styles.infoRow}>
              <View style={[styles.iconBox, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
                <Ionicons name="location" size={20} color="#F59E0B" />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoLabel}>Address</Text>
                <Text style={styles.infoValue}>{customer.address}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{(customer.activeWorksCount || 0) + (customer.completedWorksCount || 0)}</Text>
            <Text style={styles.statLabel}>Total Works</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{customer.activeWorksCount || 0}</Text>
            <Text style={styles.statLabel}>Active Works</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>₹{customer.totalRevenue || 0}</Text>
            <Text style={styles.statLabel}>Total Revenue</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>₹0</Text>
            <Text style={styles.statLabel}>Outstanding</Text>
          </View>
        </View>

        {/* Works Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Works</Text>
            <TouchableOpacity style={styles.addWorkBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkBuilder', { customerId }); }}>
              <Ionicons name="add" size={16} color={theme.colors.surface} />
              <Text style={styles.addWorkText}>Add Work</Text>
            </TouchableOpacity>
          </View>
          
          {worksLoading ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : works && works.length > 0 ? (
            works.map((work) => (
              <TouchableOpacity key={work._id} style={styles.workCard} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkDetails', { workId: work._id }); }}>
                <View style={styles.workCardHeader}>
                  <Text style={styles.workNumber}>{work.workNumber}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: WORK_STATUS_COLORS[work.status] + '20' }]}>
                    <Text style={[styles.statusBadgeText, { color: WORK_STATUS_COLORS[work.status] }]}>{WORK_STATUS_LABELS[work.status]}</Text>
                  </View>
                </View>
                <Text style={styles.workTitle}>{work.title}</Text>
                <View style={styles.workDetailsRow}>
                  <View style={styles.workDetailItem}>
                    <Text style={styles.workDetailLabel}>Expected Completion</Text>
                    <Text style={styles.workDetailValue}>{work.expectedCompletionDate ? new Date(work.expectedCompletionDate).toLocaleDateString() : 'N/A'}</Text>
                  </View>
                  <View style={styles.workDetailItem}>
                    <Text style={styles.workDetailLabel}>Final Amount</Text>
                    <Text style={styles.workDetailValue}>₹{work.finalAmount}</Text>
                  </View>
                </View>
                <View style={styles.workDetailsRow}>
                  <View style={styles.workDetailItem}>
                    <Text style={styles.workDetailLabel}>Total Advance</Text>
                    <Text style={styles.workDetailValue}>₹{work.totalAdvance}</Text>
                  </View>
                  <View style={styles.workDetailItem}>
                    <Text style={styles.workDetailLabel}>Remaining</Text>
                    <Text style={styles.workDetailValue}>₹{work.remainingBalance}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Ionicons name="document-text-outline" size={48} color={theme.colors.border} />
              <Text style={styles.emptyText}>No works yet. Works will appear here.</Text>
            </View>
          )}
        </View>

        <TouchableOpacity style={styles.deleteBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleDelete(); }}>
          <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
          <Text style={styles.deleteBtnText}>Delete Customer</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={isModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Customer</Text>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  setModalVisible(false) }}>
                <Ionicons name="close" size={28} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Name *</Text>
                <TextInput style={styles.input} value={formData.name} onChangeText={t => setFormData({...formData, name: t})} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Mobile *</Text>
                <TextInput style={styles.input} value={formData.mobile} onChangeText={t => setFormData({...formData, mobile: t})} keyboardType="numeric" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email (Optional)</Text>
                <TextInput style={styles.input} value={formData.email} onChangeText={t => setFormData({...formData, email: t})} keyboardType="email-address" autoCapitalize="none" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Address (Optional)</Text>
                <TextInput style={[styles.input, styles.textArea]} value={formData.address} onChangeText={t => setFormData({...formData, address: t})} multiline numberOfLines={3} />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Notes (Optional)</Text>
                <TextInput style={[styles.input, styles.textArea]} value={formData.notes} onChangeText={t => setFormData({...formData, notes: t})} multiline numberOfLines={3} />
              </View>

              <TouchableOpacity 
                style={styles.saveBtn} 
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleSave(); }} 
                disabled={updateCustomer.isPending}
              >
                {updateCustomer.isPending ? <ActivityIndicator color={theme.colors.surface} /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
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
  editBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  infoCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 40, 142, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  statCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level1,
  },
  statValue: {
    ...theme.typography.headline,
    color: theme.colors.text,
    marginBottom: 8,
  },
  statLabel: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
  },
  addWorkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  addWorkText: {
    color: theme.colors.surface,
    fontWeight: '600',
    fontSize: 14,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 14,
    marginTop: 12,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 16,
    gap: 8,
  },
  deleteBtnText: {
    color: theme.colors.error,
    fontWeight: '700',
    fontSize: 16,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level1,
  },
  workCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  workNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  workTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 12,
  },
  workDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  workDetailItem: {
    flex: 1,
  },
  workDetailLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: 2,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  workDetailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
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
  inputGroup: {
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: 14,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600',
    marginBottom: 8,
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
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: theme.spacing.lg,
  },
  saveBtnText: {
    color: theme.colors.surface,
    fontWeight: '800',
    fontSize: 18,
  },
});

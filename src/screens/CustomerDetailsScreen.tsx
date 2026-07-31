import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import { useCustomer, useUpdateCustomer, useDeleteCustomer } from '../hooks/useCustomers';
import { useCustomerWorks } from '../hooks/useWorks';
import { AppCard, AppButton, AppTextInput, AppBadge, AppEmptyState, AppErrorState } from '../components/ui';
import ScreenContainer from '../components/layout/ScreenContainer';
import FormModal from '../components/layout/FormModal';
import ListSkeleton from '../components/ui/ListSkeleton';
import { WORK_STATUS_LABELS, WORK_STATUS_COLORS } from '../constants';
import { formatCurrency, formatDateShort } from '../utils/formatters';
import Dialog from '../services/DialogService';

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
      Dialog.alert('Validation', 'Name and Mobile are required.');
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      await updateCustomer.mutateAsync({ id: customerId, data: formData });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Dialog.alert('Error', 'Failed to update customer');
    }
  };

  const handleDelete = () => {
    Dialog.alert('Delete Customer', 'Are you sure you want to delete this customer? All their works will also be deleted.', [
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
            Dialog.alert('Error', 'Failed to delete customer');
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

  if (!isLoading && !customer) {
    return (
      <ScreenContainer showBack title="Not Found">
        <AppErrorState message="Customer not found." onRetry={refetch} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      title={customer?.name || 'Customer Details'}
      showBack
      loading={isLoading && !isRefetching}
      skeleton="detail"
      refreshing={refreshing}
      onRefresh={onRefresh}
      scrollable
      rightAction={
        customer ? (
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openEdit(); }} style={styles.editBtn}>
            <Ionicons name="pencil" size={24} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : undefined
      }
    >
      {customer && (
        <>
          {/* Info Card */}
          <AppCard elevation={2} padding="none" style={styles.infoCard}>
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

            {customer.email ? (
              <View style={styles.infoRow}>
                <View style={[styles.iconBox, { backgroundColor: 'rgba(16, 185, 129, 0.1)' }]}>
                  <Ionicons name="mail" size={20} color="#10B981" />
                </View>
                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoValue}>{customer.email}</Text>
                </View>
              </View>
            ) : null}

            {customer.address ? (
              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={[styles.iconBox, { backgroundColor: 'rgba(245, 158, 11, 0.1)' }]}>
                  <Ionicons name="location" size={20} color="#F59E0B" />
                </View>
                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>Address</Text>
                  <Text style={styles.infoValue}>{customer.address}</Text>
                </View>
              </View>
            ) : null}
          </AppCard>

          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            <AppCard style={styles.statCard} padding="lg" elevation={1}>
              <Text style={styles.statValue}>{(customer.activeWorksCount || 0) + (customer.completedWorksCount || 0)}</Text>
              <Text style={styles.statLabel}>Total Works</Text>
            </AppCard>
            <AppCard style={styles.statCard} padding="lg" elevation={1}>
              <Text style={styles.statValue}>{customer.activeWorksCount || 0}</Text>
              <Text style={styles.statLabel}>Active Works</Text>
            </AppCard>
            <AppCard style={styles.statCard} padding="lg" elevation={1}>
              <Text style={styles.statValue}>{formatCurrency(customer.totalRevenue || 0)}</Text>
              <Text style={styles.statLabel}>Total Revenue</Text>
            </AppCard>
            <AppCard style={styles.statCard} padding="lg" elevation={1}>
              <Text style={styles.statValue}>{formatCurrency(0)}</Text>
              <Text style={styles.statLabel}>Outstanding</Text>
            </AppCard>
          </View>

          {/* Works Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Works</Text>
              <AppButton 
                size="sm" 
                icon="add" 
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('WorkBuilder', { customerId }); }}
              >
                Add Work
              </AppButton>
            </View>
            
            {worksLoading ? (
              <ListSkeleton count={3} />
            ) : works && works.length > 0 ? (
              works.map((work) => (
                <AppCard 
                  key={work._id} 
                  style={styles.workCard} 
                  padding="md"
                  elevation={1}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('WorkDetails', { workId: work._id }); }}
                >
                  <View style={styles.workCardHeader}>
                    <Text style={styles.workNumber}>{work.workNumber}</Text>
                    <AppBadge label={WORK_STATUS_LABELS[work.status]} color={WORK_STATUS_COLORS[work.status]} variant="status" />
                  </View>
                  <Text style={styles.workTitle}>{work.title}</Text>
                  <View style={styles.workDetailsRow}>
                    <View style={styles.workDetailItem}>
                      <Text style={styles.workDetailLabel}>Expected Completion</Text>
                      <Text style={styles.workDetailValue}>{work.expectedCompletionDate ? formatDateShort(work.expectedCompletionDate) : 'N/A'}</Text>
                    </View>
                    <View style={styles.workDetailItem}>
                      <Text style={styles.workDetailLabel}>Final Amount</Text>
                      <Text style={styles.workDetailValue}>{formatCurrency(work.finalAmount)}</Text>
                    </View>
                  </View>
                  <View style={styles.workDetailsRow}>
                    <View style={styles.workDetailItem}>
                      <Text style={styles.workDetailLabel}>Total Advance</Text>
                      <Text style={styles.workDetailValue}>{formatCurrency(work.totalAdvance)}</Text>
                    </View>
                    <View style={styles.workDetailItem}>
                      <Text style={styles.workDetailLabel}>Remaining</Text>
                      <Text style={styles.workDetailValue}>{formatCurrency(work.remainingBalance)}</Text>
                    </View>
                  </View>
                </AppCard>
              ))
            ) : (
              <AppEmptyState 
                icon="document-text-outline" 
                message="No works yet. Works will appear here." 
              />
            )}
          </View>

          <AppButton 
            variant="danger" 
            icon="trash-outline" 
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleDelete(); }}
          >
            Delete Customer
          </AppButton>
        </>
      )}

      {/* Edit Modal */}
      <FormModal
        visible={isModalVisible}
        onClose={() => setModalVisible(false)}
        title="Edit Customer"
        onSave={handleSave}
        saveLabel="Save Changes"
        saving={updateCustomer.isPending}
      >
        <AppTextInput
          label="Name *"
          value={formData.name}
          onChangeText={t => setFormData({...formData, name: t})}
        />
        <AppTextInput
          label="Mobile *"
          value={formData.mobile}
          onChangeText={t => setFormData({...formData, mobile: t})}
          keyboardType="numeric"
        />
        <AppTextInput
          label="Email (Optional)"
          value={formData.email}
          onChangeText={t => setFormData({...formData, email: t})}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <AppTextInput
          label="Address (Optional)"
          value={formData.address}
          onChangeText={t => setFormData({...formData, address: t})}
          multiline
        />
        <AppTextInput
          label="Notes (Optional)"
          value={formData.notes}
          onChangeText={t => setFormData({...formData, notes: t})}
          multiline
        />
      </FormModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  editBtn: {
    padding: 4,
  },
  infoCard: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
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
  workCard: {
    marginBottom: theme.spacing.md,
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
});

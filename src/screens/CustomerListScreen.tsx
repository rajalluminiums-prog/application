import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert, LayoutAnimation } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import ListSkeleton from '../components/ui/ListSkeleton';
import { useCustomers, useCreateCustomer, useUpdateCustomer } from '../hooks/useCustomers';
import { Customer } from '../types/crm';
import { AppCard, AppBadge, AppAvatar, AppFAB, AppSearchBar, AppFilterChips, AppEmptyState, AppErrorState, AppTextInput } from '../components/ui';
import ScreenContainer from '../components/layout/ScreenContainer';
import FormModal from '../components/layout/FormModal';
import { formatCurrency } from '../utils/formatters';
import Dialog from '../services/DialogService';

const FILTERS = ['All', 'Active', 'In Progress', 'Completed', 'Recent'];
const SORTS = ['Recent', 'Name', 'Revenue'];

export default function CustomerListScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [activeSort, setActiveSort] = useState('Recent');
  
  const { data: customers, isLoading, isError, refetch, isRefetching } = useCustomers(searchQuery, activeFilter, activeSort, 1);
  const createCustomer = useCreateCustomer();
  const updateCustomer = useUpdateCustomer();

  const [refreshing, setRefreshing] = useState(false);
  const [isModalVisible, setModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    address: '',
    notes: '',
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleSortChange = () => {
    Haptics.selectionAsync();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const currentIndex = SORTS.indexOf(activeSort);
    const nextIndex = (currentIndex + 1) % SORTS.length;
    setActiveSort(SORTS[nextIndex]);
  };

  const openModal = (customer?: Customer) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (customer) {
      setEditingCustomer(customer);
      setFormData({
        name: customer.name,
        mobile: customer.mobile,
        email: customer.email || '',
        address: customer.address || '',
        notes: customer.notes || '',
      });
    } else {
      setEditingCustomer(null);
      setFormData({ name: '', mobile: '', email: '', address: '', notes: '' });
    }
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.mobile) {
      Dialog.alert('Validation', 'Name and Mobile are required.');
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      if (editingCustomer) {
        await updateCustomer.mutateAsync({ id: editingCustomer._id, data: formData });
      } else {
        await createCustomer.mutateAsync(formData);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setModalVisible(false);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Dialog.alert('Error', 'Failed to save customer');
    }
  };

  const renderItem = ({ item }: { item: Customer }) => (
    <AppCard
      style={styles.card}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('CustomerDetails', { customerId: item._id }); }}
    >
      <View style={styles.cardContent}>
        <View style={styles.avatarContainer}>
          <AppAvatar name={item.name} size={56} />
          <View style={[styles.statusDot, { backgroundColor: (item.activeWorksCount && item.activeWorksCount > 0) ? theme.colors.success : theme.colors.textMuted }]} />
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.mobile}>{item.mobile}</Text>
          
          <View style={styles.statsRow}>
            {(item.activeWorksCount ?? 0) > 0 && (
              <AppBadge label={`${item.activeWorksCount} Active`} color="#3B82F6" variant="status" />
            )}
            {(item.completedWorksCount ?? 0) > 0 && (
              <AppBadge label={`${item.completedWorksCount} Completed`} color="#10B981" variant="status" />
            )}
            {(item.totalRevenue ?? 0) > 0 && (
              <AppBadge label={formatCurrency(item.totalRevenue!)} color="#8B5CF6" variant="status" />
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={24} color={theme.colors.border} />
      </View>
    </AppCard>
  );

  return (
    <ScreenContainer
      title="Customers"
      showBack={true}
      titleRight={
        customers ? (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{customers.length}</Text>
          </View>
        ) : null
      }
      loading={isLoading && !isRefetching}
      skeleton={<ListSkeleton count={4} />}
      error={isError}
      errorContent={
        <AppErrorState 
          message="Failed to load customers." 
          onRetry={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} 
        />
      }
      scrollable={false}
    >
      <View style={styles.searchSection}>
        <AppSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search customers..."
        />
      </View>

      <View style={styles.filtersWrapper}>
        <View style={styles.filtersContainer}>
          <TouchableOpacity style={styles.sortBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleSortChange(); }}>
            <Ionicons name="swap-vertical" size={16} color={theme.colors.textMuted} />
            <Text style={styles.sortText}>{activeSort}</Text>
          </TouchableOpacity>
          
          <View style={{ flex: 1 }}>
            <AppFilterChips
              options={FILTERS}
              selected={activeFilter}
              onSelect={(filter) => {
                Haptics.selectionAsync();
                setActiveFilter(filter);
              }}
              horizontal
            />
          </View>
        </View>
      </View>

      {/* List */}
      {!(isLoading && !isRefetching) && !isError && (
        <FlatList
          data={customers}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <AppEmptyState
                icon="people-outline"
                message="No customers found"
              />
            </View>
          }
        />
      )}

      <AppFAB
        icon="add"
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); openModal(); }}
        style={styles.fab}
      />

      <FormModal
        visible={isModalVisible}
        onClose={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setModalVisible(false); }}
        title={editingCustomer ? 'Edit Customer' : 'New Customer'}
        onSave={handleSave}
        saveLabel="Save Customer"
        saving={createCustomer.isPending || updateCustomer.isPending}
      >
        <AppTextInput
          label="Name *"
          value={formData.name}
          onChangeText={t => setFormData({...formData, name: t})}
          placeholder="Customer Name"
        />
        <AppTextInput
          label="Mobile *"
          value={formData.mobile}
          onChangeText={t => setFormData({...formData, mobile: t})}
          placeholder="10-digit number"
          keyboardType="numeric"
        />
        <AppTextInput
          label="Email (Optional)"
          value={formData.email}
          onChangeText={t => setFormData({...formData, email: t})}
          placeholder="email@example.com"
          keyboardType="email-address"
        />
        <AppTextInput
          label="Address (Optional)"
          value={formData.address}
          onChangeText={t => setFormData({...formData, address: t})}
          placeholder="Full address"
          multiline
        />
        <AppTextInput
          label="Notes (Optional)"
          value={formData.notes}
          onChangeText={t => setFormData({...formData, notes: t})}
          placeholder="Any additional details"
          multiline
        />
      </FormModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  countBadge: {
    backgroundColor: theme.colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  countText: {
    color: theme.colors.surface,
    fontSize: 12,
    fontWeight: '700',
  },
  searchSection: {
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
    marginBottom: 12,
  },
  filtersWrapper: {
    height: 40,
    marginBottom: 8,
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingLeft: theme.spacing.md,
    alignItems: 'center',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 4,
  },
  sortText: {
    ...theme.typography.body,
    fontWeight: '600',
    color: theme.colors.textMuted,
    marginLeft: 4,
  },
  list: {
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  card: {
    marginBottom: theme.spacing.md,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  avatarContainer: {
    marginRight: 16,
    position: 'relative',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: theme.colors.surface,
  },
  info: {
    flex: 1,
  },
  name: {
    ...theme.typography.title,
    color: theme.colors.text,
    marginBottom: 4,
  },
  mobile: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
    marginBottom: 8,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  emptyContainer: {
    marginTop: 80,
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
  },
});


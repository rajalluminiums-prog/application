import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ActivityIndicator, RefreshControl, Platform, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import Header from '../components/Header';
import { useWorks } from '../hooks/useWorks';
import { Work, WORK_STATUS_COLORS, WORK_STATUS_LABELS } from '../types/crm';
import { useCustomers } from '../hooks/useCustomers';

const FILTERS = ['All', 'Draft', 'In Progress', 'Completed'];

export default function WorkListScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  
  // Mapping standard UI filter labels to backend status if needed, or backend can handle it
  const getBackendStatus = (f: string) => {
    if (f === 'Draft') return 'draft';
    if (f === 'In Progress') return 'in_progress';
    if (f === 'Completed') return 'completed';
    return '';
  };

  const { data: works, isLoading, isError, refetch, isRefetching } = useWorks(searchQuery, getBackendStatus(activeFilter), undefined, 'Recent', 1);

  // We could fetch customers here just for the FAB customer picker if we wanted, 
  // but let's just make it a simple list of works.

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = ({ item }: { item: Work }) => {
    // We expect the backend to return populated customer details, if not we just show ID. 
    // Assuming backend populates customer or we show basic info.
    const customerName = (item as any).customer?.name || 'Customer';

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkDetails', { workId: item._id }); }}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.workNumber}>{item.workNumber}</Text>
          <View style={[styles.statusBadge, { backgroundColor: WORK_STATUS_COLORS[item.status] + '20' }]}>
            <Text style={[styles.statusBadgeText, { color: WORK_STATUS_COLORS[item.status] }]}>{WORK_STATUS_LABELS[item.status]}</Text>
          </View>
        </View>
        
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.customerName}><Ionicons name="person-outline" size={14} /> {customerName}</Text>
        
        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.footerLabel}>Date</Text>
            <Text style={styles.footerValue}>{new Date(item.createdAt).toLocaleDateString()}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.footerLabel}>Final Amount</Text>
            <Text style={[styles.footerValue, { color: theme.colors.primary, fontWeight: '800' }]}>₹{item.finalAmount}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title="All Works" 
        showBack={true}
        titleRight={
          works ? (
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{works.length}</Text>
            </View>
          ) : null
        }
      />

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={theme.colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search works..."
            placeholderTextColor={theme.colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  setSearchQuery('') }} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filtersWrapper}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={FILTERS}
            keyExtractor={(item) => item}
            contentContainerStyle={styles.filtersContainer}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.filterChip, activeFilter === item && styles.filterChipActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setActiveFilter(item);
                }}
              >
                <Text style={[styles.filterText, activeFilter === item && styles.filterTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>

      {isLoading && !isRefetching ? (
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      ) : isError ? (
        <View style={{ alignItems: 'center', justifyContent: 'center', marginTop: 40 }}>
          <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
          <Text style={{ color: theme.colors.error, marginTop: 8, fontSize: 16 }}>Failed to load works.</Text>
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} style={{ marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: theme.colors.primary, borderRadius: 12 }}>
            <Text style={{ color: theme.colors.surface, fontWeight: '700' }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={works}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={64} color={theme.colors.border} />
              <Text style={styles.emptyText}>No works found</Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          navigation.navigate('WorkBuilder');
        }}
      >
        <Ionicons name="add" size={32} color={theme.colors.surface} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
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
  clearBtn: {
    padding: 4,
  },
  filtersWrapper: {
    height: 40,
  },
  filtersContainer: {
    paddingHorizontal: theme.spacing.md,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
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
    paddingBottom: 100,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  cardHeader: {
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
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 4,
  },
  customerName: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 12,
  },
  footerLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginBottom: 2,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  footerValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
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
    bottom: 24,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  }
});

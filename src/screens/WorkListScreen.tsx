import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import ListSkeleton from '../components/ui/ListSkeleton';
import { useWorks } from '../hooks/useWorks';
import { Work } from '../types/crm';
import { WORK_STATUS_COLORS, WORK_STATUS_LABELS } from '../constants';
import { ScreenContainer } from '../components/layout';
import { AppCard, AppBadge, AppSearchBar, AppFilterChips, AppEmptyState, AppErrorState, AppFAB } from '../components/ui';
import { formatCurrency, formatDate } from '../utils/formatters';

const FILTERS = ['All', 'Draft', 'In Progress', 'Completed'];

export default function WorkListScreen({ navigation }: any) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  
  const getBackendStatus = (f: string) => {
    if (f === 'Draft') return 'draft';
    if (f === 'In Progress') return 'in_progress';
    if (f === 'Completed') return 'completed';
    return '';
  };

  const { data: works, isLoading, isError, refetch, isRefetching } = useWorks(searchQuery, getBackendStatus(activeFilter), undefined, 'Recent', 1);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const renderItem = ({ item }: { item: Work }) => {
    const customerName = (item as any).customer?.name || 'Customer';

    return (
      <AppCard
        elevation={2}
        onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkDetails', { workId: item._id }); }}
        style={styles.cardItem}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.workNumber}>{item.workNumber}</Text>
          <AppBadge 
            label={WORK_STATUS_LABELS[item.status]} 
            color={WORK_STATUS_COLORS[item.status]} 
            variant="status" 
          />
        </View>
        
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.customerName}><Ionicons name="person-outline" size={14} /> {customerName}</Text>
        
        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.footerLabel}>Date</Text>
            <Text style={styles.footerValue}>{formatDate(item.createdAt)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.footerLabel}>Final Amount</Text>
            <Text style={[styles.footerValue, { color: theme.colors.primary, fontWeight: '800' }]}>{formatCurrency(item.finalAmount || 0)}</Text>
          </View>
        </View>
      </AppCard>
    );
  };

  return (
    <ScreenContainer
      title="All Works"
      showBack
      scrollable={false}
      titleRight={
        works ? (
          <AppBadge variant="count" label={works.length.toString()} />
        ) : null
      }
      loading={isLoading && !isRefetching}
      skeleton={<ListSkeleton count={4} />}
      error={isError}
      errorContent={
        <AppErrorState message="Failed to load works." onRetry={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} />
      }
      overlay={
        <AppFAB
          icon="add"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.navigate('WorkBuilder');
          }}
        />
      }
    >
      <View style={styles.searchWrapper}>
        <AppSearchBar
          placeholder="Search works..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filtersWrapper}>
        <AppFilterChips
          options={FILTERS}
          selected={activeFilter}
          onSelect={(item) => {
            Haptics.selectionAsync();
            setActiveFilter(item);
          }}
          horizontal={true}
        />
      </View>

      {!isLoading && !isError && (
        <FlatList
          data={works}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <AppEmptyState
              icon="document-text-outline"
              message="No works found"
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchWrapper: {
    paddingHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
    marginBottom: 12,
  },
  filtersWrapper: {
    marginBottom: 12,
  },
  list: {
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  cardItem: {
    marginBottom: theme.spacing.md,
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
});

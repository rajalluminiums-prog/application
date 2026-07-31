import React, { useContext, useCallback, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AuthContext } from '../AuthContext';
import { theme } from '../theme';
import DashboardSkeleton from '../components/ui/DashboardSkeleton';
import { useDashboardStats, useCustomers } from '../hooks/useCustomers';
import { Customer } from '../types/crm';
import { AppCard, AppAvatar, AppEmptyState, AppErrorState } from '../components/ui';
import { ScreenContainer } from '../components/layout';
import { formatCurrency, formatDateShort } from '../utils/formatters';

export default function CRMDashboardScreen({ navigation }: any) {
  const { logout } = useContext(AuthContext);
  const { data: stats, isLoading, isError, refetch, isRefetching } = useDashboardStats();
  const { data: recentCustomers, refetch: refetchCustomers } = useCustomers('', 'All', 'Recent', 1);

  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchCustomers()]);
    setRefreshing(false);
  }, [refetch, refetchCustomers]);

  const handleActionPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('CustomerList');
  };

  const renderKPI = (title: string, value: string | number, icon: any, highlight: boolean = false) => (
    <AppCard style={styles.kpiCard} padding="lg">
      <View style={styles.kpiHeader}>
        <Ionicons name={icon} size={20} color={highlight ? theme.colors.primary : theme.colors.textMuted} />
      </View>
      <Text style={[styles.kpiValue, highlight && { color: theme.colors.primary }]}>{value}</Text>
      <Text style={styles.kpiTitle}>{title}</Text>
    </AppCard>
  );

  return (
    <ScreenContainer
      title="Dashboard"
      showLogo={true}
      rightAction={
        <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); logout(); }} style={styles.logoutBtn}>
          <Ionicons name="person-circle-outline" size={32} color={theme.colors.textMuted} />
        </TouchableOpacity>
      }
      scrollable={true}
      refreshing={refreshing}
      onRefresh={onRefresh}
      loading={isLoading && !isRefetching}
      skeleton={<DashboardSkeleton />}
      error={isError}
      errorContent={
        <AppErrorState 
          message="Failed to load dashboard data." 
          onRetry={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} 
        />
      }
    >
      <View style={styles.kpiGrid}>
        {renderKPI('Total Customers', stats?.totalCustomers || 0, 'people', true)}
        {renderKPI('Active Works', stats?.totalWorks || 0, 'construct', true)}
        {renderKPI('Monthly Revenue', formatCurrency(stats?.monthlyRevenue || 0), 'cash')}
        {renderKPI('Pending Payments', formatCurrency(stats?.pendingPayments || 0), 'time')}
        {renderKPI('Draft Works', stats?.worksByStatus?.draft || 0, 'document-text')}
        {renderKPI('Overdue', stats?.overdueWorks || 0, 'alert-circle')}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionCard} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleActionPress(); }}>
            <Ionicons name="person-add" size={20} color={theme.colors.surface} />
            <Text style={styles.actionText}>Customer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionCard} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkList') }}>
            <Ionicons name="briefcase" size={20} color={theme.colors.surface} />
            <Text style={styles.actionText}>Work</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkList') }}>
            <Text style={styles.viewAllText}>View All &rarr;</Text>
          </TouchableOpacity>
        </View>
        {(!stats?.upcomingDeadlinesList || stats.upcomingDeadlinesList.length === 0) ? (
          <AppEmptyState icon="calendar-outline" message="No upcoming deadlines." />
        ) : (
          stats.upcomingDeadlinesList.map((work: any) => (
            <AppCard
              key={work._id}
              style={styles.customerCard}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkDetails', { workId: work._id }); }}
            >
              <View style={[styles.avatar, { backgroundColor: theme.colors.primary + '20' }]}>
                <Ionicons name="time" size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.customerInfo}>
                <Text style={styles.customerName} numberOfLines={1}>{work.title || work.workNumber}</Text>
                <Text style={styles.customerPhone}>Due: {formatDateShort(work.expectedCompletionDate)} • {work.customer?.name || 'Unknown'}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
            </AppCard>
          ))
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Recent Customers</Text>
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('CustomerList') }}>
            <Text style={styles.viewAllText}>View All &rarr;</Text>
          </TouchableOpacity>
        </View>
        {recentCustomers && recentCustomers.length > 0 ? (
          recentCustomers.slice(0, 5).map((customer: Customer) => (
            <AppCard
              key={customer._id}
              style={styles.customerCard}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('CustomerDetails', { customerId: customer._id }); }}
            >
              <AppAvatar name={customer.name} size={48} />
              <View style={[styles.customerInfo, { marginLeft: 12 }]}>
                <Text style={styles.customerName}>{customer.name}</Text>
                <Text style={styles.customerPhone}>{customer.mobile}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
            </AppCard>
          ))
        ) : (
          <AppEmptyState icon="people-outline" message="No customers found." />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  logoutBtn: {
    padding: 4,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
  kpiCard: {
    width: '48%',
    marginBottom: theme.spacing.md,
  },
  kpiHeader: {
    marginBottom: 8,
  },
  kpiValue: {
    ...theme.typography.headline,
    color: theme.colors.text,
    marginBottom: 4,
  },
  kpiTitle: {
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
    marginBottom: theme.spacing.md,
  },
  viewAllText: {
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '600',
    marginBottom: theme.spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  actionText: {
    color: theme.colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 4,
  },
  customerPhone: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
});

import React, { useContext, useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Platform, SafeAreaView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { AuthContext } from '../AuthContext';
import { theme } from '../theme';
import Header from '../components/Header';
import { useDashboardStats, useCustomers } from '../hooks/useCustomers';
import { Customer } from '../types/crm';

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
    <View style={styles.kpiCard}>
      <View style={styles.kpiHeader}>
        <Ionicons name={icon} size={20} color={highlight ? theme.colors.primary : theme.colors.textMuted} />
      </View>
      <Text style={[styles.kpiValue, highlight && { color: theme.colors.primary }]}>{value}</Text>
      <Text style={styles.kpiTitle}>{title}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title="Dashboard" 
        showLogo={true}
        rightAction={
          <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); logout(); }} style={styles.logoutBtn}>
            <Ionicons name="person-circle-outline" size={32} color={theme.colors.textMuted} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {isLoading && !isRefetching ? (
          <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
        ) : isError ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', marginTop: 40 }}>
            <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
            <Text style={{ color: theme.colors.error, marginTop: 8, fontSize: 16 }}>Failed to load dashboard data.</Text>
            <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); refetch(); }} style={{ marginTop: 16, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: theme.colors.primary, borderRadius: 12 }}>
              <Text style={{ color: theme.colors.surface, fontWeight: '700' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.kpiGrid}>
              {renderKPI('Total Customers', stats?.totalCustomers || 0, 'people', true)}
              {renderKPI('Active Works', stats?.totalWorks || 0, 'construct', true)}
              {renderKPI('Monthly Revenue', `₹${stats?.monthlyRevenue || 0}`, 'cash')}
              {renderKPI('Pending Payments', `₹${stats?.pendingPayments || 0}`, 'time')}
              {renderKPI('Draft Works', stats?.worksByStatus?.draft || 0, 'document-text')}
              {renderKPI('Overdue', stats?.overdueWorks || 0, 'alert-circle')}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <View style={styles.actionRow}>
                <TouchableOpacity style={styles.actionCard} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleActionPress(); }}>
                  <Ionicons name="person-add" size={24} color={theme.colors.surface} />
                  <Text style={styles.actionText}>+ New Customer</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionCard} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkList') }}>
                  <Ionicons name="briefcase" size={24} color={theme.colors.surface} />
                  <Text style={styles.actionText}>+ New Work</Text>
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
                <View style={styles.emptyCard}>
                  <Ionicons name="calendar-outline" size={48} color={theme.colors.border} style={{ marginBottom: 12 }} />
                  <Text style={styles.emptyText}>No upcoming deadlines.</Text>
                </View>
              ) : (
                stats.upcomingDeadlinesList.map((work: any) => (
                  <TouchableOpacity
                    key={work._id}
                    style={styles.customerCard}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('WorkDetails', { workId: work._id }); }}
                  >
                    <View style={[styles.avatar, { backgroundColor: theme.colors.primary + '20' }]}>
                      <Ionicons name="time" size={20} color={theme.colors.primary} />
                    </View>
                    <View style={styles.customerInfo}>
                      <Text style={styles.customerName} numberOfLines={1}>{work.title || work.workNumber}</Text>
                      <Text style={styles.customerPhone}>Due: {new Date(work.expectedCompletionDate).toLocaleDateString()} • {work.customer?.name || 'Unknown'}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
                  </TouchableOpacity>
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
                  <TouchableOpacity
                    key={customer._id}
                    style={styles.customerCard}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('CustomerDetails', { customerId: customer._id }); }}
                  >
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{customer.name.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={styles.customerInfo}>
                      <Text style={styles.customerName}>{customer.name}</Text>
                      <Text style={styles.customerPhone}>{customer.mobile}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={theme.colors.border} />
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyCard}>
                  <Ionicons name="people-outline" size={48} color={theme.colors.border} style={{ marginBottom: 12 }} />
                  <Text style={styles.emptyText}>No customers found.</Text>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  logoutBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  kpiCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level1,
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
    gap: theme.spacing.sm,
  },
  actionCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  actionCardDisabled: {
    backgroundColor: theme.colors.border,
  },
  actionText: {
    color: theme.colors.surface,
    ...theme.typography.bodyLarge,
    fontWeight: '700',
  },
  actionTextDisabled: {
    color: theme.colors.textMuted,
    fontWeight: '700',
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
  },
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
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
  avatarText: {
    color: theme.colors.surface,
    fontSize: 20,
    fontWeight: 'bold',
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

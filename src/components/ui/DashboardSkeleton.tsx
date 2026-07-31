import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import Skeleton from './Skeleton';
import { theme } from '../../theme';
import ListSkeleton from './ListSkeleton';

export default function DashboardSkeleton() {
  return (
    <View style={styles.container}>
      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={styles.kpiCard}>
            <Skeleton width={24} height={24} borderRadius={12} style={styles.kpiHeader} delay={i * 100} />
            <Skeleton width="80%" height={28} borderRadius={6} style={styles.kpiValue} delay={i * 100 + 50} />
            <Skeleton width="60%" height={16} borderRadius={4} delay={i * 100 + 100} />
          </View>
        ))}
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Skeleton width={120} height={20} borderRadius={6} style={styles.sectionTitle} />
        <View style={styles.actionRow}>
          <Skeleton width="48%" height={60} borderRadius={16} delay={300} />
          <Skeleton width="48%" height={60} borderRadius={16} delay={400} />
        </View>
      </View>

      {/* Upcoming Deadlines / Recent Customers */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Skeleton width={150} height={20} borderRadius={6} />
          <Skeleton width={60} height={16} borderRadius={4} />
        </View>
        <View style={styles.customerCard}>
          <View style={styles.cardContent}>
            <Skeleton width={48} height={48} borderRadius={24} style={styles.avatar} delay={500} />
            <View style={styles.info}>
              <Skeleton width="70%" height={20} borderRadius={4} style={{ marginBottom: 6 }} delay={600} />
              <Skeleton width="40%" height={14} borderRadius={4} delay={700} />
            </View>
            <Skeleton width={24} height={24} borderRadius={12} delay={800} />
          </View>
        </View>
        <View style={styles.customerCard}>
          <View style={styles.cardContent}>
            <Skeleton width={48} height={48} borderRadius={24} style={styles.avatar} delay={600} />
            <View style={styles.info}>
              <Skeleton width="60%" height={20} borderRadius={4} style={{ marginBottom: 6 }} delay={700} />
              <Skeleton width="50%" height={14} borderRadius={4} delay={800} />
            </View>
            <Skeleton width={24} height={24} borderRadius={12} delay={900} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.md,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  kpiHeader: {
    marginBottom: 8,
  },
  kpiValue: {
    marginBottom: 8,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionTitle: {
    marginBottom: theme.spacing.md,
  },
  actionRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    justifyContent: 'space-between',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  customerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  avatar: {
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
});

import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from './Skeleton';
import { theme } from '../../theme';

export default function PricingSkeleton() {
  return (
    <View style={styles.container}>
      {/* Category Tabs Skeleton */}
      <View style={styles.tabsContainer}>
        <Skeleton width={100} height={36} borderRadius={18} />
        <Skeleton width={80} height={36} borderRadius={18} delay={100} />
        <Skeleton width={120} height={36} borderRadius={18} delay={200} />
      </View>

      {/* Pricing Cards Skeleton */}
      {Array.from({ length: 5 }).map((_, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.cardHeader}>
            <Skeleton width="60%" height={20} borderRadius={4} delay={i * 100 + 300} />
            <Skeleton width={40} height={20} borderRadius={10} delay={i * 100 + 400} />
          </View>
          <View style={styles.cardBody}>
            <Skeleton width="40%" height={14} borderRadius={4} style={{ marginBottom: 6 }} delay={i * 100 + 500} />
            <Skeleton width="30%" height={24} borderRadius={4} delay={i * 100 + 600} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.md,
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.lg,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  cardBody: {
    marginTop: 4,
  },
});

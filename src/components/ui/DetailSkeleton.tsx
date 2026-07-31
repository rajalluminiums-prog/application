import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import Skeleton from './Skeleton';
import { theme } from '../../theme';

export default function DetailSkeleton() {
  return (
    <View style={styles.container}>
      {/* Info Card Skeleton */}
      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Skeleton width={40} height={40} borderRadius={20} style={styles.iconBox} />
          <View style={styles.infoTextContainer}>
            <Skeleton width={60} height={14} borderRadius={4} style={{ marginBottom: 4 }} />
            <Skeleton width={120} height={16} borderRadius={4} />
          </View>
        </View>
        <View style={styles.infoRow}>
          <Skeleton width={40} height={40} borderRadius={20} style={styles.iconBox} delay={100} />
          <View style={styles.infoTextContainer}>
            <Skeleton width={80} height={14} borderRadius={4} style={{ marginBottom: 4 }} delay={100} />
            <Skeleton width={160} height={16} borderRadius={4} delay={100} />
          </View>
        </View>
        <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
          <Skeleton width={40} height={40} borderRadius={20} style={styles.iconBox} delay={200} />
          <View style={styles.infoTextContainer}>
            <Skeleton width={50} height={14} borderRadius={4} style={{ marginBottom: 4 }} delay={200} />
            <Skeleton width="90%" height={32} borderRadius={4} delay={200} />
          </View>
        </View>
      </View>

      {/* Tabs Skeleton */}
      <View style={styles.tabsContainer}>
        <Skeleton width="48%" height={40} borderRadius={20} delay={300} />
        <Skeleton width="48%" height={40} borderRadius={20} delay={400} />
      </View>

      {/* Content List Skeleton */}
      {Array.from({ length: 3 }).map((_, i) => (
        <View key={i} style={styles.card}>
          <Skeleton width="40%" height={20} borderRadius={4} style={{ marginBottom: 12 }} delay={500 + i * 100} />
          <Skeleton width="80%" height={16} borderRadius={4} style={{ marginBottom: 8 }} delay={600 + i * 100} />
          <View style={styles.statsRow}>
            <Skeleton width={80} height={24} borderRadius={12} delay={700 + i * 100} />
            <Skeleton width={100} height={24} borderRadius={12} delay={800 + i * 100} />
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
  infoCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  iconBox: {
    marginRight: 16,
  },
  infoTextContainer: {
    flex: 1,
  },
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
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
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
});

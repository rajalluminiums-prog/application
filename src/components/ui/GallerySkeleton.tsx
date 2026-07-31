import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from './Skeleton';
import { theme } from '../../theme';

export default function GallerySkeleton() {
  return (
    <View style={styles.container}>
      {/* Search Bar Skeleton */}
      <View style={styles.searchContainer}>
        <Skeleton width="100%" height={46} borderRadius={12} />
      </View>
      
      {/* Filters Skeleton */}
      <View style={styles.filtersContainer}>
        <Skeleton width={80} height={36} borderRadius={18} />
        <Skeleton width={100} height={36} borderRadius={18} delay={100} />
        <Skeleton width={90} height={36} borderRadius={18} delay={200} />
        <Skeleton width={120} height={36} borderRadius={18} delay={300} />
      </View>

      {/* Grid Skeleton */}
      <View style={styles.grid}>
        <View style={styles.column}>
          <Skeleton width="100%" height={180} borderRadius={12} style={{ marginBottom: 12 }} delay={400} />
          <Skeleton width="100%" height={240} borderRadius={12} style={{ marginBottom: 12 }} delay={600} />
          <Skeleton width="100%" height={160} borderRadius={12} style={{ marginBottom: 12 }} delay={800} />
        </View>
        <View style={styles.column}>
          <Skeleton width="100%" height={220} borderRadius={12} style={{ marginBottom: 12 }} delay={500} />
          <Skeleton width="100%" height={160} borderRadius={12} style={{ marginBottom: 12 }} delay={700} />
          <Skeleton width="100%" height={200} borderRadius={12} style={{ marginBottom: 12 }} delay={900} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: 12,
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: 8,
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.md,
    gap: 12,
  },
  column: {
    flex: 1,
  },
});

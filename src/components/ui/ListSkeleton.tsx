import React from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from './Skeleton';
import { theme } from '../../theme';

export default function ListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.card}>
          <View style={styles.cardContent}>
            <Skeleton width={56} height={56} borderRadius={28} style={styles.avatar} delay={i * 100} />
            <View style={styles.info}>
              <Skeleton width="60%" height={24} borderRadius={4} style={{ marginBottom: 8 }} delay={i * 100 + 100} />
              <Skeleton width="40%" height={16} borderRadius={4} style={{ marginBottom: 12 }} delay={i * 100 + 200} />
              <View style={styles.statsRow}>
                <Skeleton width={70} height={24} borderRadius={6} delay={i * 100 + 300} />
                <Skeleton width={90} height={24} borderRadius={6} delay={i * 100 + 400} />
              </View>
            </View>
            <Skeleton width={24} height={24} borderRadius={12} delay={i * 100 + 500} />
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
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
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
    padding: theme.spacing.lg,
  },
  avatar: {
    marginRight: 16,
  },
  info: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});

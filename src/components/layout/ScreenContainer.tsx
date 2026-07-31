import React from 'react';
import { SafeAreaView, ScrollView, RefreshControl, StyleSheet, View } from 'react-native';
import { theme } from '../../theme';
import Header from '../Header';

interface ScreenContainerProps {
  /** Screen title displayed in the header */
  title: string;
  /** Show back navigation arrow */
  showBack?: boolean;
  /** Show brand logo in the header */
  showLogo?: boolean;
  /** Custom right action slot in the header */
  rightAction?: React.ReactNode;
  /** Custom element next to the title */
  titleRight?: React.ReactNode;
  /** Whether the screen is loading (shows skeleton instead of children) */
  loading?: boolean;
  /** Skeleton component to show while loading */
  skeleton?: React.ReactNode;
  /** Whether the screen has an error */
  error?: boolean;
  /** Error component to show when error is true */
  errorContent?: React.ReactNode;
  /** Enable pull-to-refresh */
  onRefresh?: () => void;
  /** Whether currently refreshing */
  refreshing?: boolean;
  /** Whether to wrap children in a ScrollView (default: true) */
  scrollable?: boolean;
  /** Content to render */
  children?: React.ReactNode;
  /** Overlay content rendered above the ScrollView (e.g., FAB, modals) */
  overlay?: React.ReactNode;
}

/**
 * Standard screen wrapper that provides consistent layout:
 * SafeAreaView → Header → Loading/Error/Content → Overlay
 *
 * Eliminates the need for each screen to independently manage
 * SafeAreaView, Header, loading states, and error states.
 */
export default function ScreenContainer({
  title,
  showBack = false,
  showLogo = false,
  rightAction,
  titleRight,
  loading = false,
  skeleton,
  error = false,
  errorContent,
  onRefresh,
  refreshing = false,
  scrollable = true,
  children,
  overlay,
}: ScreenContainerProps) {
  const renderContent = () => {
    // Loading state (first load, not refresh)
    if (loading && !refreshing && skeleton) {
      return skeleton;
    }

    // Error state
    if (error && errorContent) {
      return errorContent;
    }

    // Normal content
    if (scrollable) {
      return (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      );
    }

    return <View style={styles.nonScrollContent}>{children}</View>;
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title={title}
        showBack={showBack}
        showLogo={showLogo}
        rightAction={rightAction}
        titleRight={titleRight}
      />
      {renderContent()}
      {overlay}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.md,
  },
  nonScrollContent: {
    flex: 1,
  },
});

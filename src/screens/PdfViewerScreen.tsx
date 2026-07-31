import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ActivityIndicator, Platform, Share } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { theme } from '../theme';
import Dialog from '../services/DialogService';

type PdfViewerRouteProp = RouteProp<{ PdfViewer: { url: string; title?: string } }, 'PdfViewer'>;

export default function PdfViewerScreen() {
  const navigation = useNavigation();
  const route = useRoute<PdfViewerRouteProp>();
  const { url, title = 'Document Viewer' } = route.params;

  const [isLoading, setIsLoading] = useState(true);

  // Android requires Google Docs Viewer to render PDFs inside WebView. iOS can render natively.
  const sourceUrl = Platform.OS === 'android'
    ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`
    : url;

  const handleShare = async () => {
    try {
      await Share.share({
        url: url,
        title: title,
        message: `Check out this document: ${url}`,
      });
    } catch (error) {
      Dialog.alert('Error', 'Could not share the document.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Custom Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={28} color={theme.colors.text} />
        </TouchableOpacity>
        
        <Text style={styles.title} numberOfLines={1} ellipsizeMode="tail">
          {title}
        </Text>
        
        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <Ionicons name="share-outline" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {/* WebView Container */}
      <View style={styles.webviewContainer}>
        <WebView
          source={{ uri: sourceUrl }}
          style={styles.webview}
          onLoadEnd={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            Dialog.alert('Loading Error', 'Failed to load the document preview.');
          }}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loaderContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading Document...</Text>
            </View>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    paddingTop: Platform.OS === 'ios' ? 50 : 20, // Manual safe area offset for modal
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  closeBtn: {
    padding: 4,
    width: 40,
  },
  shareBtn: {
    padding: 4,
    width: 40,
    alignItems: 'flex-end',
  },
  webviewContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loaderContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textMuted,
    fontWeight: '500',
  },
});

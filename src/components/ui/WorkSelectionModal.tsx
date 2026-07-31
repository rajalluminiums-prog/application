import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Modal, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../../theme';
import AppSearchBar from './AppSearchBar';
import AppBadge from './AppBadge';
import AppEmptyState from './AppEmptyState';
import { useWorks, useWork } from '../../hooks/useWorks';
import { Work, ServiceItem } from '../../types/crm';
import * as Haptics from 'expo-haptics';

interface WorkSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (workId: string, serviceItemId: string) => void;
}

export default function WorkSelectionModal({ visible, onClose, onSelect }: WorkSelectionModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);

  // Fetch all works
  const { data: works = [], isLoading: loadingWorks } = useWorks(searchQuery, 'All');
  
  // Fetch details of selected work to get service items
  const { data: selectedWork, isLoading: loadingServiceItems } = useWork(selectedWorkId || '');

  const sortedWorks = useMemo(() => {
    return [...works].sort((a, b) => {
      const getPriority = (status: string) => {
        if (['in_progress', 'waiting_advance', 'quotation_sent'].includes(status)) return 1;
        if (status === 'draft') return 2;
        if (['completed', 'invoiced'].includes(status)) return 3;
        return 4; // archived, cancelled
      };
      
      const priorityDiff = getPriority(a.status) - getPriority(b.status);
      if (priorityDiff !== 0) return priorityDiff;
      
      return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
    });
  }, [works]);

  const handleWorkPress = (workId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWorkId(workId);
  };

  const handleServiceSelect = (serviceItemId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (selectedWorkId) {
      onSelect(selectedWorkId, serviceItemId);
      handleClose();
    }
  };

  const handleClose = () => {
    setSelectedWorkId(null);
    setSearchQuery('');
    onClose();
  };

  const renderWorkItem = ({ item }: { item: Work }) => {
    const isCompleted = ['completed', 'invoiced'].includes(item.status);
    return (
      <TouchableOpacity 
        style={styles.card}
        onPress={() => handleWorkPress(item._id)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <AppBadge 
            label={item.status.replace('_', ' ')} 
            variant="status"
          />
        </View>
        <Text style={styles.cardSubtitle}>Work #{item.workNumber}</Text>
        <Text style={styles.cardAmount}>₹{item.finalAmount?.toLocaleString('en-IN') || 0}</Text>
      </TouchableOpacity>
    );
  };

  const renderServiceItem = ({ item }: { item: ServiceItem }) => {
    return (
      <TouchableOpacity 
        style={styles.card}
        onPress={() => handleServiceSelect(item._id)}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.serviceCategory}</Text>
          <Text style={styles.cardAmount}>₹{item.effectiveTotalPrice?.toLocaleString('en-IN') || 0}</Text>
        </View>
        <View style={styles.serviceDetails}>
          {Object.entries(item.configuration || {}).map(([key, val]) => (
            <Text key={key} style={styles.configText}>• {key}: {val}</Text>
          ))}
          <Text style={styles.configText}>• Items: {item.sizeEntries?.length || 0}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={selectedWorkId ? () => setSelectedWorkId(null) : handleClose} style={styles.closeBtn}>
            <Ionicons name={selectedWorkId ? "arrow-back" : "close"} size={28} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.title}>
            {selectedWorkId ? "Select Service Item" : "Link to Work"}
          </Text>
          <View style={{ width: 28 }} />
        </View>

        {!selectedWorkId ? (
          <View style={styles.content}>
            <View style={styles.searchWrapper}>
              <AppSearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search works..." />
            </View>
            
            {loadingWorks ? (
              <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
            ) : (
              <FlatList
                data={sortedWorks}
                keyExtractor={w => w._id}
                renderItem={renderWorkItem}
                contentContainerStyle={styles.list}
                ListEmptyComponent={<AppEmptyState icon="briefcase-outline" message="No works found." />}
                initialNumToRender={10}
              />
            )}
          </View>
        ) : (
          <View style={styles.content}>
            {loadingServiceItems ? (
              <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
            ) : (
              <FlatList
                data={selectedWork?.serviceItems || []}
                keyExtractor={s => s._id}
                renderItem={renderServiceItem}
                contentContainerStyle={styles.list}
                ListEmptyComponent={<AppEmptyState icon="cube-outline" message="No service items in this work." />}
              />
            )}
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.xl,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  closeBtn: {
    padding: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
  },
  content: {
    flex: 1,
  },
  searchWrapper: {
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  list: {
    padding: theme.spacing.md,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
    flex: 1,
    marginRight: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 8,
  },
  cardAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
  },
  serviceDetails: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  configText: {
    fontSize: 13,
    color: theme.colors.textMuted,
    marginBottom: 2,
  },
});

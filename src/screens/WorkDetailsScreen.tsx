import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Platform, SafeAreaView, TextInput, Modal, KeyboardAvoidingView, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as FileSystem from 'expo-file-system';
// Support for legacy downloadAsync
import * as LegacyFileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { theme } from '../theme';
import { useWork, useUpdateWorkStatus, usePayments, useAddPayment, useDeletePayment, useDeleteWork } from '../hooks/useWorks';
import { useDocuments, useGenerateDocument, useUploadDocument, useDeleteDocument } from '../hooks/useDocuments';
import { generateAndSharePDF } from '../utils/pdfGenerator';
import { Work, WORK_STATUS_COLORS, WORK_STATUS_LABELS } from '../types/crm';
import { useCustomer } from '../hooks/useCustomers';
import ServiceItemCard from '../components/ServiceItemCard';
import Header from '../components/Header';

export default function WorkDetailsScreen({ route, navigation }: any) {
  const { workId } = route.params;
  const { data: work, isLoading, refetch, isRefetching } = useWork(workId);
  const { data: customer } = useCustomer(work?.customerId || '');
  const { data: documentsResponse, isLoading: isDocumentsLoading } = useDocuments(workId);
  const documents = documentsResponse?.data || [];
  const generateDocument = useGenerateDocument(workId);
  const uploadDocument = useUploadDocument(workId);
  const deleteDocument = useDeleteDocument(workId);
  const updateStatus = useUpdateWorkStatus();

  const [isGeneratingDoc, setIsGeneratingDoc] = useState(false);
  const [generateType, setGenerateType] = useState<'quotation' | 'invoice' | null>(null);

  const handleStatusChange = async (newStatus: any) => {
    Alert.alert(
      'Confirm Status Change',
      `Are you sure you want to change the status to ${WORK_STATUS_LABELS[newStatus as keyof typeof WORK_STATUS_LABELS]}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            try {
              await updateStatus.mutateAsync({ id: workId, status: newStatus });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', 'Failed to update status');
            }
          }
        }
      ]
    );
  };

  const deleteWork = useDeleteWork();
  const handleDeleteWork = () => {
    Alert.alert(
      'Delete Work',
      'Are you sure you want to delete this work? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            try {
              await deleteWork.mutateAsync(workId);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              navigation.goBack();
            } catch (error) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert('Error', 'Failed to delete work');
            }
          }
        }
      ]
    );
  };

  const { data: payments, isLoading: isPaymentsLoading } = usePayments(workId);
  const addPayment = useAddPayment();
  const deletePayment = useDeletePayment();

  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'bank_transfer' | 'other'>('cash');
  const [paymentType, setPaymentType] = useState<'advance' | 'partial' | 'final'>('advance');
  const [paymentNotes, setPaymentNotes] = useState('');

  const handleRecordPayment = () => {
    setPaymentAmount(work?.remainingBalance?.toString() || '');
    setPaymentType(work?.totalAdvance === 0 ? 'advance' : work?.remainingBalance === 0 ? 'final' : 'partial');
    setPaymentMethod('cash');
    setPaymentNotes('');
    setPaymentModalVisible(true);
  };

  const submitPayment = async () => {
    if (!paymentAmount || isNaN(Number(paymentAmount)) || Number(paymentAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid positive amount');
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await addPayment.mutateAsync({
        workId,
        data: {
          amount: Number(paymentAmount),
          paymentMethod,
          paymentType,
          notes: paymentNotes,
          receivedDate: new Date().toISOString(),
          customerId: work?.customerId || ''
        }
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPaymentModalVisible(false);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to record payment');
    }
  };

  const handleGenerateDoc = async (type: 'quotation' | 'invoice') => {
    if (!work) return;

    const existingDoc = documents?.find((d: any) => d.documentType === type);

    const executeGeneration = async () => {
      setIsGeneratingDoc(true);
      setGenerateType(type);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      try {
        if (existingDoc) {
          await deleteDocument.mutateAsync(existingDoc._id);
        }
        const docData = await generateDocument.mutateAsync({ documentType: type });
        const localUri = await generateAndSharePDF(work, customer, work.serviceItems || [], docData.data);
        await uploadDocument.mutateAsync({ documentId: docData.data._id, uri: localUri });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error) {
        console.error(error);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        Alert.alert('Error', `Failed to generate ${type}`);
      } finally {
        setIsGeneratingDoc(false);
        setGenerateType(null);
      }
    };

    if (existingDoc) {
      Alert.alert(
        'Document Exists',
        `A ${type} already exists. Do you want to delete the old one and generate a new one?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Yes, Delete & Generate', style: 'destructive', onPress: executeGeneration }
        ]
      );
    } else {
      executeGeneration();
    }
  };

  if (isLoading && !isRefetching) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (!work) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Work not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title={work.workNumber}
        showBack={true}
        rightAction={
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); navigation.navigate('WorkBuilder', { workId: work._id, customerId: work.customerId }); }}>
              <Ionicons name="create-outline" size={24} color={theme.colors.text} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDeleteWork}>
              <Ionicons name="trash-outline" size={24} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView style={{ backgroundColor: theme.colors.background }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.infoCard}>
          <View style={styles.titleRow}>
            <Text style={styles.workTitle}>{work.title}</Text>
            <View style={[styles.statusBadge, { backgroundColor: WORK_STATUS_COLORS[work.status] + '20' }]}>
              <Text style={[styles.statusBadgeText, { color: WORK_STATUS_COLORS[work.status] }]}>{WORK_STATUS_LABELS[work.status]}</Text>
            </View>
          </View>

          {customer && (
            <TouchableOpacity 
              style={styles.customerLink} 
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  navigation.navigate('CustomerDetails', { customerId: customer._id }); }}
            >
              <Ionicons name="person-circle-outline" size={20} color={theme.colors.primary} style={{ marginRight: 8 }} />
              <Text style={styles.customerLinkText}>{customer.name}</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.primary} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
          )}

          <View style={styles.datesRow}>
            <View style={styles.dateCol}>
              <Text style={styles.dateLabel}>Start Date</Text>
              <Text style={styles.dateValue}>{work.startDate ? new Date(work.startDate).toLocaleDateString() : 'Not Set'}</Text>
            </View>
            <View style={styles.dateCol}>
              <Text style={styles.dateLabel}>Expected Completion</Text>
              <Text style={styles.dateValue}>{work.expectedCompletionDate ? new Date(work.expectedCompletionDate).toLocaleDateString() : 'Not Set'}</Text>
            </View>
          </View>
          
          {work.notes && (
            <View style={styles.notesSection}>
              <Text style={styles.dateLabel}>Notes</Text>
              <Text style={styles.notesText}>{work.notes}</Text>
            </View>
          )}
        </View>

        <Text style={styles.sectionTitle}>Service Items ({work.serviceItems?.length || 0})</Text>
        {work.serviceItems && work.serviceItems.length > 0 ? (
          work.serviceItems.map((item: any, index: number) => (
            <ServiceItemCard key={item._id || index} item={item} workStatus={work.status} workId={workId} />
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No service items added.</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Financial Summary</Text>
        <View style={styles.financeCard}>
          <View style={styles.financeRow}>
            <Text style={styles.financeLabel}>Calculated Total</Text>
            <Text style={styles.financeValue}>₹{work.calculatedTotal}</Text>
          </View>
          {work.manualTotal !== undefined && (
            <View style={styles.financeRow}>
              <Text style={styles.financeLabel}>Manual Override</Text>
              <Text style={styles.financeValue}>₹{work.manualTotal}</Text>
            </View>
          )}
          {work.discountValue > 0 && (
            <View style={styles.financeRow}>
              <Text style={styles.financeLabel}>Discount ({work.discountType === 'percentage' ? '%' : '₹'})</Text>
              <Text style={[styles.financeValue, { color: theme.colors.success }]}>- {work.discountValue}{work.discountType === 'percentage' ? '%' : ''}</Text>
            </View>
          )}
          <View style={[styles.financeRow, styles.financeTotalRow]}>
            <Text style={styles.financeTotalLabel}>Final Amount</Text>
            <Text style={styles.financeTotalValue}>₹{work.finalAmount}</Text>
          </View>
          <View style={styles.financeRow}>
            <Text style={styles.financeLabel}>Total Advance</Text>
            <Text style={styles.financeValue}>₹{work.totalAdvance}</Text>
          </View>
          <View style={[styles.financeRow, styles.financeBalanceRow]}>
            <Text style={styles.financeBalanceLabel}>Remaining Balance</Text>
            <Text style={styles.financeBalanceValue}>₹{work.remainingBalance}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Actions</Text>
        <View style={styles.actionsContainer}>
          {work.status === 'draft' && (
            <>
              <TouchableOpacity style={styles.actionBtnSuccess} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleStatusChange('in_progress') }}>
                <Text style={styles.actionBtnSuccessText}>Start Work</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtnPrimary} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleGenerateDoc('quotation') }} disabled={isGeneratingDoc}>
                <Text style={styles.actionBtnPrimaryText}>
                  {isGeneratingDoc && generateType === 'quotation' ? 'Generating...' : 'Generate Quotation'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtnOutline} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('cancelled') }}>
                <Text style={styles.actionBtnOutlineText}>Cancel Work</Text>
              </TouchableOpacity>
            </>
          )}
          
          {work.status === 'quotation_sent' && (
            <>
              <TouchableOpacity style={styles.actionBtnSuccess} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleStatusChange('in_progress') }}>
                <Text style={styles.actionBtnSuccessText}>Start Work</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionBtnOutline} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('waiting_advance') }}>
                <Text style={styles.actionBtnOutlineText}>Request Advance</Text>
              </TouchableOpacity>
            </>
          )}

          {work.status === 'waiting_advance' && (
             <TouchableOpacity style={styles.actionBtnOutline} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('in_progress') }}>
               <Text style={styles.actionBtnOutlineText}>Start Work</Text>
             </TouchableOpacity>
          )}

          {(work.status === 'waiting_advance' || work.status === 'in_progress' || work.status === 'completed') && work.remainingBalance > 0 && (
             <TouchableOpacity style={styles.actionBtnPrimary} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleRecordPayment(); }}>
               <Text style={styles.actionBtnPrimaryText}>Record Payment →</Text>
             </TouchableOpacity>
          )}

          {work.status === 'in_progress' && (
            <TouchableOpacity style={styles.actionBtnSuccess} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('completed') }}>
              <Text style={styles.actionBtnSuccessText}>Mark as Completed</Text>
            </TouchableOpacity>
          )}

          {(work.status === 'completed' || work.status === 'invoiced') && (
            <TouchableOpacity style={styles.actionBtnPrimary} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleGenerateDoc('invoice') }} disabled={isGeneratingDoc}>
              <Text style={styles.actionBtnPrimaryText}>
                {isGeneratingDoc && generateType === 'invoice' ? 'Generating...' : 'Generate Invoice'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.sectionTitle}>Documents</Text>
        {isDocumentsLoading ? (
          <ActivityIndicator color={theme.colors.primary} />
        ) : documents && documents.length > 0 ? (
          documents.map((doc: any) => (
            <TouchableOpacity 
              key={doc._id} 
              style={styles.itemCard}
              onPress={async () => {
                if (doc.pdfUrl) {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  await WebBrowser.openBrowserAsync(doc.pdfUrl, {
                    presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
                  });
                }
              }}
            >
              <View style={styles.itemHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="document-text-outline" size={24} color={theme.colors.primary} style={{ marginRight: 8 }} />
                  <Text style={styles.itemCategory}>
                    {doc.documentType.charAt(0).toUpperCase() + doc.documentType.slice(1)}
                  </Text>
                </View>
                {doc.pdfUrl && (
                  <TouchableOpacity
                    style={{ padding: 8, backgroundColor: theme.colors.primary, borderRadius: 8 }}
                    onPress={async () => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      try {
                        const fileUri = LegacyFileSystem.documentDirectory + `${doc.documentNumber}.pdf`;
                        await LegacyFileSystem.downloadAsync(doc.pdfUrl, fileUri);
                        await Sharing.shareAsync(fileUri, { UTI: '.pdf', mimeType: 'application/pdf' });
                      } catch (error) {
                        console.error('Error sharing document:', error);
                        Alert.alert('Error', 'Failed to share document');
                      }
                    }}
                  >
                    <Ionicons name="share-social" size={20} color="#fff" />
                  </TouchableOpacity>
                )}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.itemPrice}>{doc.documentNumber}</Text>
                <Text style={styles.itemConfig}>
                  Generated: {new Date(doc.generatedAt).toLocaleString()}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No documents generated.</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Payment History</Text>
        {isPaymentsLoading ? (
          <ActivityIndicator color={theme.colors.primary} />
        ) : payments && payments.length > 0 ? (
          payments.map((payment) => (
            <View key={payment._id} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="cash-outline" size={24} color={theme.colors.success} style={{ marginRight: 8 }} />
                  <Text style={styles.itemCategory}>
                    {payment.paymentType.charAt(0).toUpperCase() + payment.paymentType.slice(1)} Payment
                  </Text>
                </View>
                <Text style={styles.itemPrice}>₹{payment.amount}</Text>
              </View>
              <Text style={styles.itemConfig}>
                Method: {payment.paymentMethod.replace('_', ' ').toUpperCase()} • Date: {new Date(payment.receivedDate).toLocaleDateString()}
              </Text>
              {payment.notes && (
                <Text style={styles.itemSizesCount}>Notes: {payment.notes}</Text>
              )}
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No payments recorded.</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={paymentModalVisible} animationType="slide" transparent={true}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Record Payment</Text>
              <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  setPaymentModalVisible(false) }} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Amount (₹)</Text>
                <TextInput
                  style={styles.input}
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                  keyboardType="numeric"
                  placeholder="Enter amount"
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Payment Method</Text>
                <View style={styles.segmentContainer}>
                  {['cash', 'upi', 'bank_transfer'].map((method) => (
                    <TouchableOpacity 
                      key={method}
                      style={[styles.segmentBtn, paymentMethod === method && styles.segmentBtnActive]}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  setPaymentMethod(method as any) }}
                    >
                      <Text style={[styles.segmentBtnText, paymentMethod === method && styles.segmentBtnTextActive]}>
                        {method === 'bank_transfer' ? 'Bank' : method.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Payment Type</Text>
                <View style={styles.segmentContainer}>
                  {['advance', 'partial', 'final'].map((type) => (
                    <TouchableOpacity 
                      key={type}
                      style={[styles.segmentBtn, paymentType === type && styles.segmentBtnActive]}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  setPaymentType(type as any) }}
                    >
                      <Text style={[styles.segmentBtnText, paymentType === type && styles.segmentBtnTextActive]}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
                  value={paymentNotes}
                  onChangeText={setPaymentNotes}
                  placeholder="Any reference number or details"
                  placeholderTextColor={theme.colors.textMuted}
                  multiline
                />
              </View>
              
              <TouchableOpacity style={styles.saveBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); submitPayment(); }}>
                <Text style={styles.saveBtnText}>Save Payment</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  scrollContent: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    paddingBottom: 100,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: 16,
  },
  infoCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.xl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  workTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.text,
    flex: 1,
    marginRight: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  customerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 16,
  },
  customerLinkText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  datesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateCol: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: 4,
  },
  dateValue: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  notesSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  notesText: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 12,
    marginTop: 8,
  },
  itemCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemCategory: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.text,
  },
  itemConfig: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 8,
  },
  itemSizesCount: {
    fontSize: 12,
    color: theme.colors.textMuted,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level1,
  },
  financeCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.02)',
    ...theme.elevation.level2,
  },
  financeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  financeLabel: {
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  financeValue: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  financeTotalRow: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 12,
    marginTop: 8,
    marginBottom: 8,
  },
  financeTotalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
  },
  financeTotalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.text,
  },
  financeBalanceRow: {
    backgroundColor: 'rgba(0, 40, 142, 0.05)',
    marginHorizontal: -theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 12,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: -theme.spacing.lg,
    marginTop: 8,
  },
  financeBalanceLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  financeBalanceValue: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  actionsContainer: {
    marginBottom: theme.spacing.xl,
  },
  actionBtnPrimary: {
    backgroundColor: theme.colors.primary,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionBtnPrimaryText: {
    color: theme.colors.surface,
    fontWeight: '800',
    fontSize: 16,
  },
  actionBtnOutline: {
    backgroundColor: 'transparent',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.error,
  },
  actionBtnOutlineText: {
    color: theme.colors.error,
    fontWeight: '800',
    fontSize: 16,
  },
  actionBtnSuccess: {
    backgroundColor: theme.colors.success,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  actionBtnSuccessText: {
    color: theme.colors.surface,
    fontWeight: '800',
    fontSize: 16,
  },
  helperText: {
    textAlign: 'center',
    fontSize: 12,
    color: theme.colors.textMuted,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: theme.spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.text,
  },
  closeBtn: {
    padding: 4,
    backgroundColor: theme.colors.background,
    borderRadius: 20,
  },
  inputGroup: {
    marginBottom: theme.spacing.md,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
    marginBottom: 8,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    ...theme.typography.bodyLarge,
    color: theme.colors.text,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentBtnActive: {
    backgroundColor: theme.colors.primary,
  },
  segmentBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  segmentBtnTextActive: {
    color: theme.colors.surface,
  },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 40,
  },
  saveBtnText: {
    color: theme.colors.surface,
    fontWeight: '800',
    fontSize: 18,
  }
});

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as LegacyFileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { theme } from '../theme';
import ListSkeleton from '../components/ui/ListSkeleton';
import { useWork, useUpdateWorkStatus, usePayments, useAddPayment, useDeletePayment, useDeleteWork } from '../hooks/useWorks';
import { useDocuments, useGenerateDocument, useUploadDocument, useDeleteDocument } from '../hooks/useDocuments';
import { generateAndSharePDF } from '../utils/pdfGenerator';
import { WORK_STATUS_COLORS, WORK_STATUS_LABELS } from '../constants';
import { useCustomer } from '../hooks/useCustomers';
import ServiceItemCard from '../components/ServiceItemCard';

import { AppButton, AppTextInput, AppCard, AppBadge, AppEmptyState, AppSegmentedControl } from '../components/ui';
import { ScreenContainer, FormModal } from '../components/layout';
import { formatCurrency, formatDate } from '../utils/formatters';
import Dialog from '../services/DialogService';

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
    Dialog.alert(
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
              Dialog.alert('Error', 'Failed to update status');
            }
          }
        }
      ]
    );
  };

  const deleteWork = useDeleteWork();
  const handleDeleteWork = () => {
    Dialog.alert(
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
              Dialog.alert('Error', 'Failed to delete work');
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
      Dialog.alert('Error', 'Please enter a valid positive amount');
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
      Dialog.alert('Error', 'Failed to record payment');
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
        Dialog.alert('Error', `Failed to generate ${type}`);
      } finally {
        setIsGeneratingDoc(false);
        setGenerateType(null);
      }
    };

    if (existingDoc) {
      Dialog.alert(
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
      <ScreenContainer title="Loading..." showBack loading skeleton="detail" />
    );
  }

  if (!work) {
    return (
      <ScreenContainer title="Work Details" showBack>
        <AppEmptyState icon="alert-circle-outline" message="Work not found." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      title={work.workNumber}
      showBack
      scrollable
      onRefresh={refetch}
      refreshing={isRefetching}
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
    >
      <AppCard padding="lg" style={[styles.marginBottom, { marginTop: theme.spacing.md }]}>
        <View style={styles.titleRow}>
          <Text style={styles.workTitle}>{work.title}</Text>
          <AppBadge 
            label={WORK_STATUS_LABELS[work.status]} 
            color={WORK_STATUS_COLORS[work.status]} 
          />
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
            <Text style={styles.dateValue}>{work.startDate ? formatDate(work.startDate) : 'Not Set'}</Text>
          </View>
          <View style={styles.dateCol}>
            <Text style={styles.dateLabel}>Expected Completion</Text>
            <Text style={styles.dateValue}>{work.expectedCompletionDate ? formatDate(work.expectedCompletionDate) : 'Not Set'}</Text>
          </View>
        </View>
        
        {work.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.dateLabel}>Notes</Text>
            <Text style={styles.notesText}>{work.notes}</Text>
          </View>
        )}
      </AppCard>

      <Text style={styles.sectionTitle}>Service Items ({work.serviceItems?.length || 0})</Text>
      {work.serviceItems && work.serviceItems.length > 0 ? (
        work.serviceItems.map((item: any, index: number) => (
          <ServiceItemCard key={item._id || index} item={item} workStatus={work.status} workId={workId} />
        ))
      ) : (
        <AppEmptyState icon="construct-outline" message="No service items added." />
      )}

      <Text style={styles.sectionTitle}>Financial Summary</Text>
      <AppCard padding="lg" style={styles.marginBottom}>
        <View style={styles.financeRow}>
          <Text style={styles.financeLabel}>Calculated Total</Text>
          <Text style={styles.financeValue}>{formatCurrency(work.calculatedTotal)}</Text>
        </View>
        {work.manualTotal !== undefined && (
          <View style={styles.financeRow}>
            <Text style={styles.financeLabel}>Manual Override</Text>
            <Text style={styles.financeValue}>{formatCurrency(work.manualTotal)}</Text>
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
          <Text style={styles.financeTotalValue}>{formatCurrency(work.finalAmount)}</Text>
        </View>
        <View style={styles.financeRow}>
          <Text style={styles.financeLabel}>Total Advance</Text>
          <Text style={styles.financeValue}>{formatCurrency(work.totalAdvance)}</Text>
        </View>
        <View style={[styles.financeRow, styles.financeBalanceRow]}>
          <Text style={styles.financeBalanceLabel}>Remaining Balance</Text>
          <Text style={styles.financeBalanceValue}>{formatCurrency(work.remainingBalance)}</Text>
        </View>
      </AppCard>

      <Text style={styles.sectionTitle}>Actions</Text>
      <View style={styles.actionsContainer}>
        {work.status === 'draft' && (
          <>
            <AppButton variant="success" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleStatusChange('in_progress') }} style={styles.actionBtn}>
              Start Work
            </AppButton>
            <AppButton variant="primary" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleGenerateDoc('quotation') }} disabled={isGeneratingDoc} style={styles.actionBtn}>
              {isGeneratingDoc && generateType === 'quotation' ? 'Generating...' : 'Generate Quotation'}
            </AppButton>
            <AppButton variant="outline" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('cancelled') }} style={styles.actionBtn}>
              Cancel Work
            </AppButton>
          </>
        )}
        
        {work.status === 'quotation_sent' && (
          <>
            <AppButton variant="success" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleStatusChange('in_progress') }} style={styles.actionBtn}>
              Start Work
            </AppButton>
            <AppButton variant="outline" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('waiting_advance') }} style={styles.actionBtn}>
              Request Advance
            </AppButton>
          </>
        )}

        {work.status === 'waiting_advance' && (
           <AppButton variant="outline" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('in_progress') }} style={styles.actionBtn}>
             Start Work
           </AppButton>
        )}

        {(work.status === 'waiting_advance' || work.status === 'in_progress' || work.status === 'completed') && work.remainingBalance > 0 && (
           <AppButton variant="primary" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); handleRecordPayment(); }} style={styles.actionBtn}>
             Record Payment →
           </AppButton>
        )}

        {work.status === 'in_progress' && (
          <AppButton variant="success" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleStatusChange('completed') }} style={styles.actionBtn}>
            Mark as Completed
          </AppButton>
        )}

        {(work.status === 'completed' || work.status === 'invoiced') && (
          <AppButton variant="primary" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleGenerateDoc('invoice') }} disabled={isGeneratingDoc} style={styles.actionBtn}>
            {isGeneratingDoc && generateType === 'invoice' ? 'Generating...' : 'Generate Invoice'}
          </AppButton>
        )}
      </View>

      <Text style={styles.sectionTitle}>Documents</Text>
      {isDocumentsLoading ? (
        <ListSkeleton count={1} />
      ) : documents && documents.length > 0 ? (
        documents.map((doc: any) => (
          <AppCard 
            key={doc._id} 
            padding="lg"
            style={styles.marginBottom}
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
                      Dialog.alert('Error', 'Failed to share document');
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
          </AppCard>
        ))
      ) : (
        <AppEmptyState icon="document-text-outline" message="No documents generated." />
      )}

      <Text style={styles.sectionTitle}>Payment History</Text>
      {isPaymentsLoading ? (
        <ListSkeleton count={2} />
      ) : payments && payments.length > 0 ? (
        payments.map((payment) => (
          <AppCard key={payment._id} padding="lg" style={styles.marginBottom}>
            <View style={styles.itemHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="cash-outline" size={24} color={theme.colors.success} style={{ marginRight: 8 }} />
                <Text style={styles.itemCategory}>
                  {payment.paymentType.charAt(0).toUpperCase() + payment.paymentType.slice(1)} Payment
                </Text>
              </View>
              <Text style={styles.itemPrice}>{formatCurrency(payment.amount)}</Text>
            </View>
            <Text style={styles.itemConfig}>
              Method: {payment.paymentMethod.replace('_', ' ').toUpperCase()} • Date: {formatDate(payment.receivedDate)}
            </Text>
            {payment.notes && (
              <Text style={styles.itemSizesCount}>Notes: {payment.notes}</Text>
            )}
          </AppCard>
        ))
      ) : (
        <AppEmptyState icon="cash-outline" message="No payments recorded." />
      )}

      <FormModal 
        visible={paymentModalVisible} 
        onClose={() => setPaymentModalVisible(false)}
        title="Record Payment"
        onSave={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); submitPayment(); }}
        saveLabel="Save Payment"
      >
        <AppTextInput
          label="Amount (₹)"
          value={paymentAmount}
          onChangeText={setPaymentAmount}
          keyboardType="numeric"
          placeholder="Enter amount"
        />
        
        <Text style={styles.label}>Payment Method</Text>
        <AppSegmentedControl
          options={[
            { label: 'CASH', value: 'cash' },
            { label: 'UPI', value: 'upi' },
            { label: 'BANK', value: 'bank_transfer' }
          ]}
          selected={paymentMethod}
          onSelect={(val) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setPaymentMethod(val as any); }}
        />
        <View style={styles.spacer} />
        
        <Text style={styles.label}>Payment Type</Text>
        <AppSegmentedControl
          options={[
            { label: 'Advance', value: 'advance' },
            { label: 'Partial', value: 'partial' },
            { label: 'Final', value: 'final' }
          ]}
          selected={paymentType}
          onSelect={(val) => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setPaymentType(val as any); }}
        />
        <View style={styles.spacer} />

        <AppTextInput
          label="Notes (Optional)"
          value={paymentNotes}
          onChangeText={setPaymentNotes}
          placeholder="Any reference number or details"
          multiline
        />
      </FormModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  marginBottom: {
    marginBottom: theme.spacing.md,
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
  actionBtn: {
    marginBottom: 12,
  },
  label: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
    marginBottom: 8,
  },
  spacer: {
    height: theme.spacing.md,
  },
});

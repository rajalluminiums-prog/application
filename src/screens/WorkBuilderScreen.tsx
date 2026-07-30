import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert, Platform, SafeAreaView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import Header from '../components/Header';
import { useCreateWork, useCalculatePrice, useWork, useUpdateWork } from '../hooks/useWorks';
import { useCustomers } from '../hooks/useCustomers';
import { ServiceCategory, SERVICE_CATEGORIES, SizeEntry } from '../types/crm';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

import SelectField from '../components/SelectField';

export default function WorkBuilderScreen({ route, navigation }: any) {
  const { customerId: initialCustomerId, workId } = route.params || {};

  const [selectedCustomerId, setSelectedCustomerId] = useState(initialCustomerId || '');

  const createWork = useCreateWork();
  const updateWork = useUpdateWork();
  const calculatePriceMutation = useCalculatePrice();
  const { data: customers } = useCustomers();
  const { data: existingWork } = useWork(workId);

  // --- Main Form State ---
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expectedCompletionDate, setExpectedCompletionDate] = useState('');
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [notes, setNotes] = useState('');

  const onStartDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowStartDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setStartDate(selectedDate.toLocaleDateString('en-GB'));
    }
  };

  const onEndDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowEndDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setExpectedCompletionDate(selectedDate.toLocaleDateString('en-GB'));
    }
  };

  // --- Financial State ---
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('0');
  const [manualTotal, setManualTotal] = useState('');
  const [advance, setAdvance] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  // --- Items State ---
  const [draftItems, setDraftItems] = useState<any[]>([]);

  useEffect(() => {
    if (existingWork && workId) {
      setTitle(existingWork.title || '');
      if (existingWork.startDate) {
        const d = new Date(existingWork.startDate);
        setStartDate(`${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`);
      }
      if (existingWork.expectedCompletionDate) {
         const d = new Date(existingWork.expectedCompletionDate);
         setExpectedCompletionDate(`${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`);
      }
      setNotes(existingWork.notes || '');
      setDiscountType(existingWork.discountType || 'percentage');
      setDiscountValue(existingWork.discountValue?.toString() || '0');
      setManualTotal(existingWork.manualTotal?.toString() || '');
      setAdvance(existingWork.totalAdvance?.toString() || '0');
      if (existingWork.serviceItems) {
        setDraftItems(existingWork.serviceItems);
      }
    }
  }, [existingWork, workId]);

  // --- Active Item Builder State ---
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('Windows');
  const [activeConfig, setActiveConfig] = useState<Record<string, string>>({
    track: '2T',
    gauge: '16G'
  });
  const [activeSizes, setActiveSizes] = useState<any[]>([{ 
    id: Date.now().toString(),
    widthFeet: '', widthInches: '', heightFeet: '', heightInches: '', qty: 1, 
    calculatedPrice: 0, manualPrice: '', lineTotal: 0
  }]);

  // Handle category change -> reset config
  const handleCategoryChange = (cat: ServiceCategory) => {
    setActiveCategory(cat);
    if (cat === 'Windows') setActiveConfig({ track: '2T', gauge: '16G' });
    else if (cat === 'Doors') setActiveConfig({ doorType: 'Sliding', material: 'Medium', sheetType: 'Plain' });
    else if (cat === 'Partitions') setActiveConfig({ material: 'Novapan', doorType: 'Sliding' });
    else if (cat === 'Profiles' || cat === 'Tuffan') setActiveConfig({ type: '10mm' });
    else setActiveConfig({});
  };

  const handleConfigChange = (key: string, value: string) => {
    setActiveConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleSizeChange = (id: string, field: string, value: string) => {
    setActiveSizes(prev => prev.map(s => {
      if (s.id === id) {
        const updated = { ...s, [field]: value };
        return updated;
      }
      return s;
    }));
  };

  // Debounced calculate pricing
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (!['Windows', 'Doors', 'Partitions'].includes(activeCategory)) return;

      const updatedSizes = await Promise.all(activeSizes.map(async (size) => {
        const wF = parseInt(size.widthFeet) || 0;
        const wI = parseInt(size.widthInches) || 0;
        const hF = parseInt(size.heightFeet) || 0;
        const hI = parseInt(size.heightInches) || 0;

        if (wF > 0 && hF > 0) {
          try {
            const price = await calculatePriceMutation.mutateAsync({
              category: activeCategory,
              attributes: activeConfig,
              dimensions: { widthFeet: wF, widthInches: wI, heightFeet: hF, heightInches: hI }
            });
            const effectivePrice = size.manualPrice ? parseFloat(size.manualPrice) : price;
            return { ...size, calculatedPrice: price, lineTotal: effectivePrice * size.qty };
          } catch (e) {
            return size; // silently fail pricing
          }
        }
        return size;
      }));
      
      // Check if actually changed to avoid infinite loop
      const changed = updatedSizes.some((s, i) => s.calculatedPrice !== activeSizes[i].calculatedPrice || s.lineTotal !== activeSizes[i].lineTotal);
      if (changed) {
        setActiveSizes(updatedSizes);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [activeSizes, activeConfig, activeCategory]);

  const addSizeRow = () => {
    setActiveSizes([...activeSizes, { 
      id: Date.now().toString(),
      widthFeet: '', widthInches: '', heightFeet: '', heightInches: '', qty: 1, 
      calculatedPrice: 0, manualPrice: '', lineTotal: 0
    }]);
  };

  const removeSizeRow = (id: string) => {
    if (activeSizes.length > 1) {
      setActiveSizes(activeSizes.filter(s => s.id !== id));
    }
  };

  const activeItemTotal = activeSizes.reduce((sum, s) => sum + (s.lineTotal || 0), 0);

  const addItemToDraft = () => {
    if (activeSizes.some(s => !s.widthFeet || !s.heightFeet)) {
      Alert.alert('Validation', 'Please fill width and height for all sizes');
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newItem = {
      _id: Date.now().toString(), // temporary ID
      serviceCategory: activeCategory,
      configuration: activeConfig,
      sizeEntries: activeSizes.map(s => ({
        widthFeet: parseInt(s.widthFeet) || 0,
        widthInches: parseInt(s.widthInches) || 0,
        heightFeet: parseInt(s.heightFeet) || 0,
        heightInches: parseInt(s.heightInches) || 0,
        calculatedPrice: s.calculatedPrice,
        manualPrice: s.manualPrice ? parseFloat(s.manualPrice) : undefined,
        effectivePrice: s.manualPrice ? parseFloat(s.manualPrice) : s.calculatedPrice,
        quantity: s.qty,
        lineTotal: s.lineTotal
      })),
      totalCalculatedPrice: activeItemTotal,
      effectiveTotalPrice: activeItemTotal
    };

    setDraftItems([...draftItems, newItem]);
    // Reset builder
    setActiveSizes([{ 
      id: Date.now().toString(),
      widthFeet: '', widthInches: '', heightFeet: '', heightInches: '', qty: 1, 
      calculatedPrice: 0, manualPrice: '', lineTotal: 0
    }]);
  };

  const removeDraftItem = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDraftItems(draftItems.filter(item => item._id !== id));
  };

  // --- Financial Calculations ---
  const calculatedTotal = draftItems.reduce((sum, item) => sum + item.effectiveTotalPrice, 0);
  const baseTotal = manualTotal ? parseFloat(manualTotal) : calculatedTotal;
  const dVal = parseFloat(discountValue) || 0;
  const discountAmount = discountType === 'percentage' ? (baseTotal * dVal / 100) : dVal;
  const finalAmount = Math.max(0, baseTotal - discountAmount);
  const adv = parseFloat(advance) || 0;
  const remainingBalance = Math.max(0, finalAmount - adv);

  const handleSave = async (status: 'draft' | 'in_progress') => {
    if (!selectedCustomerId) {
      Alert.alert('Validation', 'Please select a customer');
      return;
    }
    if (!title) {
      Alert.alert('Validation', 'Work title is required');
      return;
    }
    if (draftItems.length === 0) {
      Alert.alert('Validation', 'Add at least one service item');
      return;
    }
    if (status === 'in_progress' && adv <= 0) {
      Alert.alert('Validation', 'Advance payment required to Start work');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const parseDate = (dString: string) => {
      if (!dString) return undefined;
      const parts = dString.split('/');
      if (parts.length === 3) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`; // YYYY-MM-DD
      }
      return undefined;
    };

    const payload = {
      customerId: selectedCustomerId,
      title,
      startDate: parseDate(startDate),
      expectedCompletionDate: parseDate(expectedCompletionDate),
      notes,
      status,
      discountType,
      discountValue: dVal,
      manualTotal: manualTotal ? parseFloat(manualTotal) : undefined,
      advanceAmount: adv,
      serviceItems: draftItems.map(({ _id, ...rest }) => rest) // remove temp ID
    };

    try {
      if (workId) {
        await updateWork.mutateAsync({ id: workId, ...payload } as any);
      } else {
        await createWork.mutateAsync(payload as any);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.goBack();
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Error', 'Failed to save work');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title={workId ? 'Edit Work' : 'New Work'} 
        showBack={true} 
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Work Info</Text>
          
          {!initialCustomerId && customers && !workId && (
            <SelectField 
              label="Select Customer *" 
              options={customers.map(c => ({ label: `${c.name} - ${c.mobile}`, value: c._id }))} 
              value={selectedCustomerId} 
              onSelect={setSelectedCustomerId} 
              placeholder="Select a customer"
            />
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Work Title *</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="e.g. Living Room Windows" />
          </View>
          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Start Date</Text>
              <TouchableOpacity onPress={() => setShowStartDatePicker(true)} style={styles.input}>
                <Text style={{ color: startDate ? theme.colors.text : theme.colors.textMuted, fontSize: 16 }}>
                  {startDate || 'DD/MM/YYYY'}
                </Text>
              </TouchableOpacity>
              {showStartDatePicker && (
                <DateTimePicker
                  value={startDate ? new Date(startDate.split('/').reverse().join('-')) : new Date()}
                  mode="date"
                  display="default"
                  onChange={onStartDateChange}
                />
              )}
            </View>
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Expected End</Text>
              <TouchableOpacity onPress={() => setShowEndDatePicker(true)} style={styles.input}>
                <Text style={{ color: expectedCompletionDate ? theme.colors.text : theme.colors.textMuted, fontSize: 16 }}>
                  {expectedCompletionDate || 'DD/MM/YYYY'}
                </Text>
              </TouchableOpacity>
              {showEndDatePicker && (
                <DateTimePicker
                  value={expectedCompletionDate ? new Date(expectedCompletionDate.split('/').reverse().join('-')) : new Date()}
                  mode="date"
                  display="default"
                  onChange={onEndDateChange}
                />
              )}
            </View>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes</Text>
            <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} value={notes} onChangeText={setNotes} multiline placeholder="Additional details..." />
          </View>
        </View>

        {/* Section 2: Service Items Builder */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Build Service Items</Text>
          
          <View style={styles.builderCard}>
            <View style={{ marginBottom: 16 }}>
              <SelectField 
                label="Service Category" 
                options={SERVICE_CATEGORIES.map(c => ({ label: c, value: c }))} 
                value={activeCategory} 
                onSelect={v => handleCategoryChange(v as ServiceCategory)} 
              />
            </View>

            <View style={styles.configArea}>
              {activeCategory === 'Windows' && (
                <>
                  <SelectField label="Track Type" options={[{label: '2T', value: '2T'}, {label: '3T', value: '3T'}]} value={activeConfig.track} onSelect={v => handleConfigChange('track', v)} />
                  <SelectField label="Material / Gauge" options={[{label: '16G', value: '16G'}, {label: '18G', value: '18G'}, {label: '20G', value: '20G'}, {label: '60mm', value: '60mm'}, {label: 'Domal', value: 'Domal'}]} value={activeConfig.gauge} onSelect={v => handleConfigChange('gauge', v)} />
                </>
              )}
              {activeCategory === 'Doors' && (
                <>
                  <SelectField label="Door Type" options={[{label: 'Sliding', value: 'Sliding'}, {label: 'Openable', value: 'Openable'}]} value={activeConfig.doorType} onSelect={v => handleConfigChange('doorType', v)} />
                  <SelectField label="Material" options={[{label: 'Heavy', value: 'Heavy'}, {label: 'Medium', value: 'Medium'}]} value={activeConfig.material} onSelect={v => handleConfigChange('material', v)} />
                  <SelectField label="Sheet" options={[{label: 'Plain', value: 'Plain'}, {label: 'Wooden', value: 'Wooden'}]} value={activeConfig.sheetType} onSelect={v => handleConfigChange('sheetType', v)} />
                </>
              )}
              {activeCategory === 'Partitions' && (
                <>
                  <SelectField label="Material" options={[{label: 'Novapan', value: 'Novapan'}, {label: 'Glass', value: 'Glass'}]} value={activeConfig.material} onSelect={v => handleConfigChange('material', v)} />
                  <SelectField label="Door Type" options={[{label: 'Sliding', value: 'Sliding'}, {label: 'Openable', value: 'Openable'}]} value={activeConfig.doorType} onSelect={v => handleConfigChange('doorType', v)} />
                </>
              )}
              {['Profiles', 'Tuffan'].includes(activeCategory) && (
                <Text style={styles.helperText}>Live pricing not supported for {activeCategory}. Please enter manual prices below.</Text>
              )}
            </View>

            <View style={styles.sizesArea}>
              <Text style={styles.sizesHeader}>Dimensions & Qty</Text>
              {activeSizes.map((size, index) => (
                <View key={size.id} style={styles.sizeRow}>
                  <View style={styles.dimInputs}>
                    <View style={styles.dimBox}>
                      <Text style={styles.dimLabel}>W (ft in)</Text>
                      <View style={{flexDirection:'row'}}>
                        <TextInput style={styles.dimInput} keyboardType="numeric" value={size.widthFeet} onChangeText={v => handleSizeChange(size.id, 'widthFeet', v)} />
                        <TextInput style={styles.dimInput} keyboardType="numeric" value={size.widthInches} onChangeText={v => handleSizeChange(size.id, 'widthInches', v)} />
                      </View>
                    </View>
                    <Text style={styles.dimX}>×</Text>
                    <View style={styles.dimBox}>
                      <Text style={styles.dimLabel}>H (ft in)</Text>
                      <View style={{flexDirection:'row'}}>
                        <TextInput style={styles.dimInput} keyboardType="numeric" value={size.heightFeet} onChangeText={v => handleSizeChange(size.id, 'heightFeet', v)} />
                        <TextInput style={styles.dimInput} keyboardType="numeric" value={size.heightInches} onChangeText={v => handleSizeChange(size.id, 'heightInches', v)} />
                      </View>
                    </View>
                  </View>

                  <View style={styles.priceQtyCol}>
                    <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 4}}>
                      <Text style={styles.priceLabel}>₹</Text>
                      <TextInput 
                        style={[styles.priceOverrideInput, !size.manualPrice && size.calculatedPrice > 0 && { color: theme.colors.primary, fontWeight: '700' }]} 
                        keyboardType="numeric" 
                        placeholder="0" 
                        value={size.manualPrice !== undefined && size.manualPrice !== '' ? size.manualPrice : (size.calculatedPrice > 0 ? String(size.calculatedPrice) : '')} 
                        onChangeText={v => handleSizeChange(size.id, 'manualPrice', v)} 
                      />
                    </View>
                    <View style={styles.qtyStepper}>
                      <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSizeChange(size.id, 'qty', String(Math.max(1, Number(size.qty) - 1))) }} style={styles.qtyBtn}><Text>-</Text></TouchableOpacity>
                      <Text style={styles.qtyText}>{size.qty}</Text>
                      <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSizeChange(size.id, 'qty', String(Number(size.qty) + 1)) }} style={styles.qtyBtn}><Text>+</Text></TouchableOpacity>
                    </View>
                  </View>

                  {activeSizes.length > 1 && (
                    <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  removeSizeRow(size.id) }} style={styles.removeSizeBtn}>
                      <Ionicons name="close" size={20} color={theme.colors.error} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
              <TouchableOpacity style={styles.addSizeBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); addSizeRow(); }}>
                <Ionicons name="add" size={16} color={theme.colors.primary} />
                <Text style={styles.addSizeText}>Add Size</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.itemTotalRow}>
              <Text style={styles.itemTotalLabel}>Item Total</Text>
              <Text style={styles.itemTotalValue}>₹{activeItemTotal}</Text>
            </View>

            <TouchableOpacity style={styles.addBtn} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); addItemToDraft(); }}>
              <Text style={styles.addBtnText}>Add to Work</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Draft Items List */}
        {draftItems.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Added Items ({draftItems.length})</Text>
            {draftItems.map(item => (
              <View key={item._id} style={styles.draftCard}>
                <View style={{flex: 1}}>
                  <Text style={styles.draftCat}>{item.serviceCategory}</Text>
                  <Text style={styles.draftConfig}>{Object.values(item.configuration).join(' • ')}</Text>
                  <Text style={styles.draftSizes}>{item.sizeEntries.length} sizes</Text>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                  <Text style={styles.draftPrice}>₹{item.effectiveTotalPrice}</Text>
                  <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  removeDraftItem(item._id) }} style={{marginTop: 8}}>
                    <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Section 3: Financials */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary & Payment</Text>
          <View style={styles.financeCard}>
            
            <View style={styles.finRow}>
              <Text style={styles.finLabel}>Calculated Total</Text>
              <Text style={styles.finValue}>₹{calculatedTotal}</Text>
            </View>
            
            <View style={styles.finInputRow}>
              <Text style={styles.finLabel}>Manual Override</Text>
              <TextInput style={styles.finInput} keyboardType="numeric" value={manualTotal} onChangeText={setManualTotal} placeholder="Optional" />
            </View>

            <View style={styles.finInputRow}>
              <Text style={styles.finLabel}>Discount</Text>
              <View style={{flexDirection: 'row', alignItems: 'center'}}>
                <View style={{ width: 100 }}>
                  <SelectField 
                    label="" 
                    options={[{label: 'Percentage (%)', value: 'percentage'}, {label: 'Fixed (₹)', value: 'fixed'}]} 
                    value={discountType} 
                    onSelect={v => setDiscountType(v as any)}
                    displayFormatter={(label, value) => value === 'percentage' ? '%' : '₹'}
                  />
                </View>
                <TextInput style={[styles.finInput, {width: 80, marginLeft: 8}]} keyboardType="numeric" value={discountValue} onChangeText={setDiscountValue} />
              </View>
            </View>

            <View style={styles.finTotalRow}>
              <Text style={styles.finTotalLabel}>Final Amount</Text>
              <Text style={styles.finTotalValue}>₹{finalAmount}</Text>
            </View>

            {!workId && (
              <View style={styles.finInputRow}>
                <Text style={styles.finLabel}>Advance Received</Text>
                <TextInput style={styles.finInput} keyboardType="numeric" value={advance} onChangeText={setAdvance} />
              </View>
            )}

            <View style={styles.finRow}>
              <Text style={[styles.finLabel, {color: theme.colors.primary, fontWeight: '700'}]}>Remaining Balance</Text>
              <Text style={[styles.finValue, {color: theme.colors.primary, fontWeight: '800'}]}>₹{remainingBalance}</Text>
            </View>

          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.saveDraftBtn, (createWork.isPending || updateWork.isPending) && {opacity: 0.7}]} 
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSave('draft') }}
            disabled={createWork.isPending || updateWork.isPending}
          >
            <Text style={styles.saveDraftText}>{workId ? 'Update Draft' : 'Save Draft'}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.saveStartBtn, ((!workId && adv <= 0) || createWork.isPending || updateWork.isPending) && {opacity: 0.5}]} 
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSave('in_progress') }}
            disabled={(!workId && adv <= 0) || createWork.isPending || updateWork.isPending}
          >
            {createWork.isPending || updateWork.isPending ? (
              <ActivityIndicator color={theme.colors.surface} />
            ) : (
              <Text style={styles.saveStartText}>{workId ? 'Update & Start' : 'Save & Start'}</Text>
            )}
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.surface },
  scrollContent: { backgroundColor: theme.colors.background, padding: theme.spacing.md, paddingBottom: 120 },
  section: { marginBottom: theme.spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: theme.colors.text, marginBottom: 12 },
  inputGroup: { marginBottom: theme.spacing.md },
  label: { ...theme.typography.label, color: theme.colors.textMuted, marginBottom: 8 },
  input: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.borderRadius.md, padding: theme.spacing.md, ...theme.typography.bodyLarge, color: theme.colors.text },
  row: { flexDirection: 'row' },
  
  builderCard: { backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.xl, padding: theme.spacing.lg, borderWidth: 1, borderColor: 'rgba(0,0,0,0.02)', ...theme.elevation.level2 },
  categoryChips: { paddingBottom: 16 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, marginRight: 8 },
  chipActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: theme.colors.textMuted },
  chipTextActive: { color: theme.colors.surface },
  
  configArea: { borderBottomWidth: 1, borderColor: theme.colors.border, paddingBottom: 16, marginBottom: 16 },
  configLabel: { ...theme.typography.label, color: theme.colors.textMuted, marginBottom: 8 },
  segmentContainer: { flexDirection: 'row', backgroundColor: theme.colors.background, borderRadius: theme.borderRadius.sm, padding: 4, marginBottom: 12 },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  segmentBtnActive: { backgroundColor: theme.colors.primary },
  segmentText: { ...theme.typography.body, fontWeight: '600', color: theme.colors.text },
  segmentTextActive: { color: theme.colors.surface },
  
  sizesArea: { marginBottom: 16 },
  sizesHeader: { fontSize: 14, fontWeight: '700', color: theme.colors.text, marginBottom: 12 },
  sizeRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.background },
  dimInputs: { flex: 2, flexDirection: 'row', alignItems: 'center' },
  dimBox: { flex: 1 },
  dimLabel: { fontSize: 10, color: theme.colors.textMuted, marginBottom: 4 },
  dimInput: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 6, padding: 8, width: 36, textAlign: 'center', marginRight: 4, fontSize: 14 },
  dimX: { marginHorizontal: 4, color: theme.colors.textMuted },
  
  priceQtyCol: { flex: 1.5, alignItems: 'flex-end' },
  priceLabel: { fontSize: 12, color: theme.colors.textMuted, marginRight: 4 },
  priceOverrideInput: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 6, padding: 6, width: 60, textAlign: 'right', fontSize: 14 },
  qtyStepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.background, borderRadius: 6, borderWidth: 1, borderColor: theme.colors.border },
  qtyBtn: { paddingHorizontal: 10, paddingVertical: 4 },
  qtyText: { fontWeight: '700', minWidth: 20, textAlign: 'center' },
  
  removeSizeBtn: { padding: 8, marginLeft: 4 },
  addSizeBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 8 },
  addSizeText: { color: theme.colors.primary, fontWeight: '600', marginLeft: 4 },
  
  itemTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: theme.colors.border, marginBottom: 16 },
  itemTotalLabel: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  itemTotalValue: { fontSize: 20, fontWeight: '800', color: theme.colors.text },
  
  addBtn: { backgroundColor: theme.colors.primary, padding: 16, borderRadius: 12, alignItems: 'center' },
  addBtnText: { color: theme.colors.surface, fontWeight: '800', fontSize: 16 },
  
  draftCard: { flexDirection: 'row', backgroundColor: theme.colors.surface, padding: 16, borderRadius: theme.borderRadius.lg, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(0,0,0,0.02)', ...theme.elevation.level1 },
  draftCat: { fontSize: 16, fontWeight: '700', color: theme.colors.text, marginBottom: 4 },
  draftConfig: { fontSize: 12, color: theme.colors.textMuted, marginBottom: 4 },
  draftSizes: { fontSize: 12, color: theme.colors.textMuted },
  draftPrice: { fontSize: 16, fontWeight: '800', color: theme.colors.text },
  
  financeCard: { backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.xl, padding: theme.spacing.lg, borderWidth: 1, borderColor: 'rgba(0,0,0,0.02)', ...theme.elevation.level2 },
  finRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  finInputRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  finLabel: { fontSize: 14, color: theme.colors.text, fontWeight: '600' },
  finValue: { fontSize: 16, color: theme.colors.text, fontWeight: '600' },
  finInput: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 8, padding: 8, width: 100, textAlign: 'right', fontSize: 14 },
  finTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.border, marginVertical: 8 },
  finTotalLabel: { fontSize: 16, fontWeight: '800', color: theme.colors.text },
  finTotalValue: { fontSize: 22, fontWeight: '800', color: theme.colors.text },
  
  actions: { flexDirection: 'row', gap: 12 },
  saveDraftBtn: { flex: 1, backgroundColor: theme.colors.background, borderWidth: 2, borderColor: theme.colors.primary, padding: 18, borderRadius: 16, alignItems: 'center' },
  saveDraftText: { color: theme.colors.primary, fontWeight: '800', fontSize: 16 },
  saveStartBtn: { flex: 1, backgroundColor: theme.colors.primary, padding: 18, borderRadius: 16, alignItems: 'center' },
  saveStartText: { color: theme.colors.surface, fontWeight: '800', fontSize: 16 },
  
  helperText: { fontSize: 12, color: theme.colors.textMuted, fontStyle: 'italic', marginTop: 8 }
});

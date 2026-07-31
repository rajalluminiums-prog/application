import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme } from '../theme';
import { useCreateWork, useCalculatePrice, useWork, useUpdateWork } from '../hooks/useWorks';
import { useCustomers } from '../hooks/useCustomers';
import { ServiceCategory } from '../types/crm';
import { SERVICE_CATEGORIES } from '../constants';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

import SelectField from '../components/SelectField';
import { AppButton, AppTextInput, AppCard } from '../components/ui';
import ScreenContainer from '../components/layout/ScreenContainer';
import { formatCurrency } from '../utils/formatters';
import Dialog from '../services/DialogService';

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
    calculatedPrice: 0, manualPrice: '', lineTotal: 0,
    ratePerSqFt: 0, manualRatePerSqFt: '', areaSqFt: 0, pricingType: 'Per SqFt'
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
          // Only fetch if we haven't fetched for these exact dimensions yet (optional optimization)
          try {
            const data = await calculatePriceMutation.mutateAsync({
              category: activeCategory,
              attributes: activeConfig,
              dimensions: { widthFeet: wF, widthInches: wI, heightFeet: hF, heightInches: hI }
            });
            
            const effectiveRate = size.manualRatePerSqFt !== undefined && size.manualRatePerSqFt !== '' ? parseFloat(size.manualRatePerSqFt) : (data.pricePerSqFt || 0);
            
            let effectivePrice = data.estimatedTotal || 0;
            if (data.pricingType === 'Per SqFt' && size.manualRatePerSqFt !== undefined && size.manualRatePerSqFt !== '') {
               effectivePrice = Math.round(effectiveRate * (data.areaSqFt || 0) * 100) / 100;
            }
            if (size.manualPrice !== undefined && size.manualPrice !== '') {
               effectivePrice = parseFloat(size.manualPrice);
            }
            
            return { 
              ...size, 
              calculatedPrice: data.estimatedTotal || 0, 
              ratePerSqFt: data.pricePerSqFt || 0,
              areaSqFt: data.areaSqFt || 0,
              pricingType: data.pricingType || 'Per SqFt',
              lineTotal: effectivePrice * size.qty 
            };
          } catch (e) {
            return size; // silently fail pricing
          }
        }
        
        // Recalculate line total if manual values exist but no dimensions
        let fallbackPrice = size.calculatedPrice;
        const eRate = size.manualRatePerSqFt !== undefined && size.manualRatePerSqFt !== '' ? parseFloat(size.manualRatePerSqFt) : size.ratePerSqFt;
        if (size.pricingType === 'Per SqFt' && size.manualRatePerSqFt !== undefined && size.manualRatePerSqFt !== '') {
           fallbackPrice = Math.round(eRate * (size.areaSqFt || 0) * 100) / 100;
        }
        if (size.manualPrice !== undefined && size.manualPrice !== '') {
           fallbackPrice = parseFloat(size.manualPrice);
        }
        return { ...size, lineTotal: fallbackPrice * size.qty };
      }));
      
      // Check if actually changed to avoid infinite loop
      const changed = updatedSizes.some((s, i) => 
        s.calculatedPrice !== activeSizes[i].calculatedPrice || 
        s.lineTotal !== activeSizes[i].lineTotal ||
        s.ratePerSqFt !== activeSizes[i].ratePerSqFt ||
        s.areaSqFt !== activeSizes[i].areaSqFt
      );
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
      calculatedPrice: 0, manualPrice: '', lineTotal: 0,
      ratePerSqFt: 0, manualRatePerSqFt: '', areaSqFt: 0, pricingType: 'Per SqFt'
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
      Dialog.alert('Validation', 'Please fill width and height for all sizes');
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newItem = {
      _id: Date.now().toString(), // temporary ID
      serviceCategory: activeCategory,
      configuration: activeConfig,
      sizeEntries: activeSizes.map(s => {
        const eRate = s.manualRatePerSqFt !== undefined && s.manualRatePerSqFt !== '' ? parseFloat(s.manualRatePerSqFt) : s.ratePerSqFt;
        let effectivePrice = s.calculatedPrice;
        if (s.pricingType === 'Per SqFt' && s.manualRatePerSqFt !== undefined && s.manualRatePerSqFt !== '') {
           effectivePrice = Math.round(eRate * s.areaSqFt * 100) / 100;
        }
        if (s.manualPrice !== undefined && s.manualPrice !== '') {
           effectivePrice = parseFloat(s.manualPrice);
        }

        return {
          widthFeet: parseInt(s.widthFeet) || 0,
          widthInches: parseInt(s.widthInches) || 0,
          heightFeet: parseInt(s.heightFeet) || 0,
          heightInches: parseInt(s.heightInches) || 0,
          areaSqFt: s.areaSqFt,
          ratePerSqFt: s.ratePerSqFt,
          pricingType: s.pricingType,
          calculatedPrice: s.calculatedPrice,
          manualPrice: s.manualPrice !== undefined && s.manualPrice !== '' ? parseFloat(s.manualPrice) : undefined,
          effectivePrice: effectivePrice,
          quantity: s.qty,
          lineTotal: effectivePrice * s.qty
        };
      }),
      totalCalculatedPrice: activeItemTotal,
      effectiveTotalPrice: activeItemTotal
    };

    setDraftItems([...draftItems, newItem]);
    // Reset builder
    setActiveSizes([{ 
      id: Date.now().toString(),
      widthFeet: '', widthInches: '', heightFeet: '', heightInches: '', qty: 1, 
      calculatedPrice: 0, manualPrice: '', lineTotal: 0,
      ratePerSqFt: 0, manualRatePerSqFt: '', areaSqFt: 0, pricingType: 'Per SqFt'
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
      Dialog.alert('Validation', 'Please select a customer');
      return;
    }
    if (!title) {
      Dialog.alert('Validation', 'Work title is required');
      return;
    }
    if (draftItems.length === 0) {
      Dialog.alert('Validation', 'Add at least one service item');
      return;
    }
    if (status === 'in_progress' && adv <= 0) {
      Dialog.alert('Validation', 'Advance payment required to Start work');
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
      Dialog.alert('Error', 'Failed to save work');
    }
  };

  return (
    <ScreenContainer 
      title={workId ? 'Edit Work' : 'New Work'} 
      showBack={true}
      scrollable
    >
      <View style={styles.scrollContent}>
        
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
            <AppTextInput 
              label="Work Title *" 
              value={title} 
              onChangeText={setTitle} 
              placeholder="e.g. Living Room Windows" 
            />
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
            <AppTextInput 
              label="Notes"
              value={notes} 
              onChangeText={setNotes} 
              multiline 
              placeholder="Additional details..."  
              style={{ height: 80, textAlignVertical: 'top' }}
            />
          </View>
        </View>

        {/* Section 2: Service Items Builder */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Build Service Items</Text>
          
          <AppCard elevation={2} padding="lg">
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
                <View key={size.id} style={styles.sizeCard}>
                  {activeSizes.length > 1 && (
                    <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); removeSizeRow(size.id) }} style={styles.removeSizeBtnAbsolute}>
                      <Ionicons name="close-circle" size={24} color={theme.colors.error} />
                    </TouchableOpacity>
                  )}
                  
                  {/* Row 1: Dimensions */}
                  <View style={styles.sizeCardRow}>
                    <View style={styles.dimBox}>
                      <Text style={styles.dimLabel}>Width (ft in)</Text>
                      <View style={{flexDirection:'row'}}>
                        <AppTextInput containerStyle={{ marginBottom: 0 }} style={[styles.dimInput, { flex: 1 }]} keyboardType="numeric" placeholder="ft" value={size.widthFeet} onChangeText={v => handleSizeChange(size.id, 'widthFeet', v)} />
                        <AppTextInput containerStyle={{ marginBottom: 0 }} style={[styles.dimInput, { flex: 1, marginRight: 0 }]} keyboardType="numeric" placeholder="in" value={size.widthInches} onChangeText={v => handleSizeChange(size.id, 'widthInches', v)} />
                      </View>
                    </View>
                    <View style={{ justifyContent: 'center', paddingHorizontal: 8, paddingTop: 16 }}>
                      <Text style={styles.dimX}>×</Text>
                    </View>
                    <View style={styles.dimBox}>
                      <Text style={styles.dimLabel}>Height (ft in)</Text>
                      <View style={{flexDirection:'row'}}>
                        <AppTextInput containerStyle={{ marginBottom: 0 }} style={[styles.dimInput, { flex: 1 }]} keyboardType="numeric" placeholder="ft" value={size.heightFeet} onChangeText={v => handleSizeChange(size.id, 'heightFeet', v)} />
                        <AppTextInput containerStyle={{ marginBottom: 0 }} style={[styles.dimInput, { flex: 1, marginRight: 0 }]} keyboardType="numeric" placeholder="in" value={size.heightInches} onChangeText={v => handleSizeChange(size.id, 'heightInches', v)} />
                      </View>
                    </View>
                  </View>

                  {/* Row 2: Rate and Area */}
                  <View style={styles.sizeCardRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.dimLabel}>{size.pricingType === 'Per SqFt' ? 'Rate / SqFt (₹)' : 'Fixed Rate (₹)'}</Text>
                      <AppTextInput 
                        containerStyle={{ marginBottom: 0 }}
                        style={!size.manualRatePerSqFt && size.ratePerSqFt > 0 ? { color: theme.colors.primary, fontWeight: '700' } : {}} 
                        keyboardType="numeric" 
                        placeholder={size.ratePerSqFt > 0 ? String(size.ratePerSqFt) : "0"} 
                        value={size.manualRatePerSqFt !== undefined && size.manualRatePerSqFt !== '' ? size.manualRatePerSqFt : (size.ratePerSqFt > 0 ? String(size.ratePerSqFt) : '')} 
                        onChangeText={v => handleSizeChange(size.id, 'manualRatePerSqFt', v)} 
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.dimLabel}>Area (SqFt)</Text>
                      <AppTextInput 
                        containerStyle={{ marginBottom: 0 }}
                        style={{ backgroundColor: theme.colors.surface, color: theme.colors.text }} 
                        editable={false}
                        value={size.areaSqFt > 0 ? String(size.areaSqFt) : '--'} 
                      />
                    </View>
                  </View>

                  {/* Row 3: Item Total & Qty */}
                  <View style={[styles.sizeCardRow, { marginBottom: 0 }]}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.dimLabel}>Unit Total (₹)</Text>
                      <AppTextInput 
                        containerStyle={{ marginBottom: 0 }}
                        style={!size.manualPrice && size.calculatedPrice > 0 ? { color: theme.colors.primary, fontWeight: '700' } : {}} 
                        keyboardType="numeric" 
                        placeholder={size.calculatedPrice > 0 ? String(size.calculatedPrice) : "0"} 
                        value={size.manualPrice !== undefined && size.manualPrice !== '' ? size.manualPrice : (size.calculatedPrice > 0 ? String(size.calculatedPrice) : '')} 
                        onChangeText={v => handleSizeChange(size.id, 'manualPrice', v)} 
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.dimLabel}>Quantity</Text>
                      <View style={styles.qtyStepper}>
                        <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSizeChange(size.id, 'qty', String(Math.max(1, Number(size.qty) - 1))) }} style={styles.qtyBtn}><Text style={styles.qtyBtnText}>-</Text></TouchableOpacity>
                        <Text style={styles.qtyText}>{size.qty}</Text>
                        <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSizeChange(size.id, 'qty', String(Number(size.qty) + 1)) }} style={styles.qtyBtn}><Text style={styles.qtyBtnText}>+</Text></TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
              <AppButton variant="ghost" size="sm" icon="add" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); addSizeRow(); }} style={styles.addSizeBtn}>
                Add Size
              </AppButton>
            </View>

            <View style={styles.itemTotalRow}>
              <Text style={styles.itemTotalLabel}>Item Total</Text>
              <Text style={styles.itemTotalValue}>{formatCurrency(activeItemTotal)}</Text>
            </View>

            <AppButton variant="primary" onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); addItemToDraft(); }}>
              Add to Work
            </AppButton>
          </AppCard>
        </View>

        {/* Draft Items List */}
        {draftItems.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Added Items ({draftItems.length})</Text>
            {draftItems.map(item => (
              <AppCard key={item._id} elevation={1} padding="md" style={styles.draftCard}>
                <View style={{flex: 1}}>
                  <Text style={styles.draftCat}>{item.serviceCategory}</Text>
                  <Text style={styles.draftConfig}>{Object.values(item.configuration).join(' • ')}</Text>
                  <Text style={styles.draftSizes}>{item.sizeEntries.length} sizes</Text>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                  <Text style={styles.draftPrice}>{formatCurrency(item.effectiveTotalPrice)}</Text>
                  <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  removeDraftItem(item._id) }} style={{marginTop: 8}}>
                    <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
                  </TouchableOpacity>
                </View>
              </AppCard>
            ))}
          </View>
        )}

        {/* Section 3: Financials */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary & Payment</Text>
          <AppCard elevation={2} padding="lg">
            
            <View style={styles.finRow}>
              <Text style={styles.finLabel}>Calculated Total</Text>
              <Text style={styles.finValue}>{formatCurrency(calculatedTotal)}</Text>
            </View>
            
            <View style={styles.finRowCol}>
              <Text style={styles.finLabel}>Agreed Total (Override)</Text>
              <AppTextInput style={{ marginTop: 8 }} keyboardType="numeric" value={manualTotal} onChangeText={setManualTotal} placeholder="Leave empty to use calculated total" />
            </View>

            <View style={styles.finRowCol}>
              <Text style={styles.finLabel}>Discount</Text>
              <View style={{flexDirection: 'row', alignItems: 'center', marginTop: 8}}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <SelectField 
                    options={[{label: 'Percentage (%)', value: 'percentage'}, {label: 'Fixed (₹)', value: 'fixed'}]} 
                    value={discountType} 
                    onSelect={v => setDiscountType(v as any)}
                    displayFormatter={(label, value) => value === 'percentage' ? '%' : '₹'}
                    containerStyle={{ marginBottom: 0 }}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <AppTextInput containerStyle={{ marginBottom: 0 }} keyboardType="numeric" value={discountValue} onChangeText={setDiscountValue} />
                </View>
              </View>
            </View>

            <View style={styles.finTotalRow}>
              <Text style={styles.finTotalLabel}>Final Amount</Text>
              <Text style={styles.finTotalValue}>{formatCurrency(finalAmount)}</Text>
            </View>

            {!workId && (
              <View style={styles.finRowCol}>
                <Text style={styles.finLabel}>Advance Received</Text>
                <AppTextInput style={{ marginTop: 8 }} keyboardType="numeric" value={advance} onChangeText={setAdvance} placeholder="0" />
              </View>
            )}

            <View style={[styles.finRow, { marginTop: 8 }]}>
              <Text style={[styles.finLabel, {color: theme.colors.primary, fontWeight: '700'}]}>Remaining Balance</Text>
              <Text style={[styles.finValue, {color: theme.colors.primary, fontWeight: '800'}]}>{formatCurrency(remainingBalance)}</Text>
            </View>

          </AppCard>
        </View>

        <View style={styles.actions}>
          <AppButton 
            variant="outline"
            style={{ flex: 1 }}
            disabled={createWork.isPending || updateWork.isPending}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSave('draft') }}
          >
            {workId ? 'Update Draft' : 'Save Draft'}
          </AppButton>
          
          <AppButton
            variant="primary"
            style={{ flex: 1 }}
            loading={createWork.isPending || updateWork.isPending}
            disabled={(!workId && adv <= 0) || createWork.isPending || updateWork.isPending}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);  handleSave('in_progress') }}
          >
            {workId ? 'Update & Start' : 'Save & Start'}
          </AppButton>
        </View>

      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingVertical: theme.spacing.md, paddingBottom: 120 },
  section: { marginBottom: theme.spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: theme.colors.text, marginBottom: 12 },
  inputGroup: { marginBottom: theme.spacing.md },
  label: { ...theme.typography.label, color: theme.colors.textMuted, marginBottom: 8 },
  input: { backgroundColor: theme.colors.background, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.borderRadius.md, padding: theme.spacing.md, ...theme.typography.bodyLarge, color: theme.colors.text },
  row: { flexDirection: 'row' },
  
  configArea: { borderBottomWidth: 1, borderColor: theme.colors.border, paddingBottom: 16, marginBottom: 16 },
  
  sizesArea: { marginBottom: 16 },
  sizesHeader: { fontSize: 14, fontWeight: '700', color: theme.colors.text, marginBottom: 12 },
  sizeCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    position: 'relative'
  },
  removeSizeBtnAbsolute: {
    position: 'absolute',
    top: -10,
    right: -10,
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    zIndex: 10
  },
  sizeCardRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'center'
  },
  dimBox: { flex: 1 },
  dimLabel: { fontSize: 12, color: theme.colors.textMuted, marginBottom: 6, fontWeight: '500' },
  dimInput: { marginRight: 4 },
  dimX: { fontSize: 18, color: theme.colors.textMuted },
  
  qtyStepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.background, borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: theme.colors.border, flex: 1, justifyContent: 'space-between' },
  qtyBtn: { paddingHorizontal: 16, paddingVertical: 12 },
  qtyBtnText: { fontSize: 18, fontWeight: '600', color: theme.colors.text },
  qtyText: { fontWeight: '700', fontSize: 16, color: theme.colors.text },
  addSizeBtn: { alignSelf: 'flex-start', marginVertical: 8 },
  
  itemTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderTopWidth: 1, borderTopColor: theme.colors.border, marginBottom: 16 },
  itemTotalLabel: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  itemTotalValue: { fontSize: 20, fontWeight: '800', color: theme.colors.text },
  
  draftCard: { flexDirection: 'row', marginBottom: 12 },
  draftCat: { fontSize: 16, fontWeight: '700', color: theme.colors.text, marginBottom: 4 },
  draftConfig: { fontSize: 12, color: theme.colors.textMuted, marginBottom: 4 },
  draftSizes: { fontSize: 12, color: theme.colors.textMuted },
  draftPrice: { fontSize: 16, fontWeight: '800', color: theme.colors.text },
  
  finRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  finRowCol: { flexDirection: 'column', paddingVertical: 8 },
  finLabel: { fontSize: 14, color: theme.colors.text, fontWeight: '600' },
  finValue: { fontSize: 16, color: theme.colors.text, fontWeight: '600' },
  finTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.border, marginVertical: 8 },
  finTotalLabel: { fontSize: 16, fontWeight: '800', color: theme.colors.text },
  finTotalValue: { fontSize: 22, fontWeight: '800', color: theme.colors.text },
  
  actions: { flexDirection: 'row', gap: 12 },
  
  helperText: { fontSize: 12, color: theme.colors.textMuted, fontStyle: 'italic', marginTop: 8 }
});

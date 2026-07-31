import React, { useContext, useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  LayoutAnimation,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { AuthContext } from "../AuthContext";
import { theme } from "../theme";
import SelectField from "../components/SelectField";
import PricingSkeleton from "../components/ui/PricingSkeleton";
import { SERVICE_CATEGORIES } from '../constants';
import { useRates, useCreateRate, useUpdateRate } from '../hooks/useRates';
import {
  AppButton,
  AppTextInput,
  AppCard,
  AppBadge,
  AppFAB,
  AppEmptyState,
  AppFilterChips,
} from "../components/ui";
import { ScreenContainer, FormModal } from "../components/layout";
import { formatCurrency } from "../utils/formatters";
import Dialog from '../services/DialogService';

interface ProductRate {
  _id: string;
  category: string;
  attributes: Record<string, string>;
  pricePerSqFt: number;
  minStandardSqft: number;
  fixedPriceUnderStandard: number;
  isActive: boolean;
}

export default function PricingScreen() {
  const { logout } = useContext(AuthContext);
  const { data: rates = [], isLoading: loading, refetch, isRefetching: refreshing } = useRates();
  const createRateMutation = useCreateRate();
  const updateRateMutation = useUpdateRate();
  const [activeCategory, setActiveCategory] = useState<string>("All");

  const filteredRates = rates.filter((rate) => {
    if (activeCategory === "All") return true;
    if (!rate.category) return false;
    const catDb = rate.category.toLowerCase();
    const catActive = activeCategory.toLowerCase();
    return (
      catDb === catActive ||
      catActive.startsWith(catDb) ||
      catDb.startsWith(catActive)
    );
  });

  // Edit Modal State
  const [editingRate, setEditingRate] = useState<ProductRate | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editMinSqft, setEditMinSqft] = useState("");
  const [editFixedPrice, setEditFixedPrice] = useState("");
  const [saving, setSaving] = useState(false);

  // Add Modal State
  const [isAddModalVisible, setAddModalVisible] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addCategory, setAddCategory] = useState("");
  const [addAttributes, setAddAttributes] = useState<Record<string, string>>({});
  const [addPrice, setAddPrice] = useState("");
  const [addMinSqft, setAddMinSqft] = useState("0");
  const [addFixedPrice, setAddFixedPrice] = useState("0");

  const handleCategoryChange = (cat: string) => {
    setAddCategory(cat);
    if (cat === "Windows") setAddAttributes({ track: "2T", gauge: "16G" });
    else if (cat === "Doors")
      setAddAttributes({
        doorType: "Sliding",
        material: "Medium",
        sheetType: "Plain",
      });
    else if (cat === "Partitions")
      setAddAttributes({ material: "Novapan", doorType: "Sliding" });
    else if (cat === "Profiles" || cat === "Tuffan")
      setAddAttributes({ type: "10mm" });
    else setAddAttributes({});
  };

  const handleAttributeChange = (key: string, value: string) => {
    setAddAttributes((prev) => ({ ...prev, [key]: value }));
  };

  const onRefresh = () => {
    refetch();
  };

  const openEdit = (rate: ProductRate) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingRate(rate);
    setEditPrice(rate.pricePerSqFt?.toString() || "0");
    setEditMinSqft(rate.minStandardSqft?.toString() || "0");
    setEditFixedPrice(rate.fixedPriceUnderStandard?.toString() || "0");
  };

  const saveEdit = async () => {
    if (!editingRate) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);

    try {
      const updatedBody = {
        pricePerSqFt: parseFloat(editPrice) || 0,
        minStandardSqft: parseFloat(editMinSqft) || 0,
        fixedPriceUnderStandard: parseFloat(editFixedPrice) || 0,
      };

      await updateRateMutation.mutateAsync({
        id: editingRate._id,
        data: updatedBody,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditingRate(null);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Dialog.alert("Error", "Failed to update pricing rule");
    } finally {
      setSaving(false);
    }
  };

  const createRule = async () => {
    if (!addCategory || !addPrice) {
      Dialog.alert("Missing Fields", "Category and Price are required.");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setAdding(true);

    try {
      const newRule = {
        category: addCategory,
        attributes: addAttributes,
        pricePerSqFt: parseFloat(addPrice) || 0,
        minStandardSqft: parseFloat(addMinSqft) || 0,
        fixedPriceUnderStandard: parseFloat(addFixedPrice) || 0,
        isActive: true,
      };

      await createRateMutation.mutateAsync(newRule);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAddModalVisible(false);
      setAddCategory("");
      setAddAttributes({});
      setAddPrice("");
      setAddMinSqft("0");
      setAddFixedPrice("0");
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Dialog.alert("Error", "Failed to create pricing rule");
    } finally {
      setAdding(false);
    }
  };

  const toggleStatus = async (rate: ProductRate) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      await updateRateMutation.mutateAsync({
        id: rate._id,
        data: { isActive: !rate.isActive },
      });
    } catch (error) {
      Dialog.alert("Error", "Failed to update status");
    }
  };

  const renderItem = ({ item }: { item: ProductRate }) => (
    <AppCard
      elevation={2}
      padding="lg"
      style={[{ marginBottom: theme.spacing.xl }, !item.isActive && styles.cardHidden]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleContainer}>
          <AppBadge label={item.category} variant="category" />
          {item.isActive ? (
            <Ionicons
              name="checkmark-circle"
              size={18}
              color={theme.colors.success}
              style={{ marginLeft: 8 }}
            />
          ) : (
            <Ionicons
              name="close-circle"
              size={18}
              color={theme.colors.error}
              style={{ marginLeft: 8 }}
            />
          )}
        </View>

        <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
          <Ionicons name="pencil" size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {item.attributes && Object.keys(item.attributes).length > 0 && (
        <View style={styles.attributesContainer}>
          {Object.entries(item.attributes).map(([k, v]) => (
            <AppBadge key={k} label={v} variant="category" size="sm" />
          ))}
        </View>
      )}

      <View style={styles.priceRow}>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Price / SqFt</Text>
          <Text style={styles.priceValue}>{formatCurrency(item.pricePerSqFt)}</Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Min SqFt</Text>
          <Text style={styles.priceValue}>{item.minStandardSqft}</Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Fixed Price</Text>
          <Text style={styles.priceValue}>{formatCurrency(item.fixedPriceUnderStandard)}</Text>
        </View>
      </View>

      <AppButton
        variant={item.isActive ? "outline" : "danger"}
        onPress={() => toggleStatus(item)}
      >
        {item.isActive ? "Active" : "Inactive"}
      </AppButton>
    </AppCard>
  );

  return (
    <ScreenContainer
      title="Pricing Config"
      showLogo={true}
      rightAction={
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons
            name="person-circle-outline"
            size={32}
            color={theme.colors.textMuted}
          />
        </TouchableOpacity>
      }
      scrollable={false}
    >
      <View style={styles.filterContainer}>
        <AppFilterChips
          options={["All", ...SERVICE_CATEGORIES]}
          selected={activeCategory}
          onSelect={(cat) => {
            Haptics.selectionAsync();
            LayoutAnimation.configureNext(
              LayoutAnimation.Presets.easeInEaseOut,
            );
            setActiveCategory(cat);
          }}
          horizontal={true}
        />
      </View>

      {loading ? (
        <PricingSkeleton />
      ) : (
        <FlatList
          style={{ backgroundColor: theme.colors.background }}
          data={filteredRates}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <AppEmptyState
              icon="cube-outline"
              message="No pricing rules found"
            />
          }
        />
      )}

      <AppFAB
        icon="add"
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setAddModalVisible(true);
        }}
      />

      <FormModal
        visible={!!editingRate}
        onClose={() => setEditingRate(null)}
        title={`Edit ${editingRate?.category}`}
        onSave={saveEdit}
        saveLabel="Save Changes"
        saving={saving}
      >
        <View style={styles.inputGroup}>
          <AppTextInput
            label="Price Per SqFt (₹)"
            value={editPrice}
            onChangeText={setEditPrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputGroup}>
          <AppTextInput
            label="Standard Min Size (SqFt)"
            value={editMinSqft}
            onChangeText={setEditMinSqft}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputGroup}>
          <AppTextInput
            label="Fixed Price (₹) if under Min Size"
            value={editFixedPrice}
            onChangeText={setEditFixedPrice}
            keyboardType="numeric"
          />
        </View>
      </FormModal>

      <FormModal
        visible={isAddModalVisible}
        onClose={() => setAddModalVisible(false)}
        title="Create New Rule"
        onSave={createRule}
        saveLabel="Create Rule"
        saving={adding}
      >
        <View style={styles.inputGroup}>
          <SelectField
            label="Category"
            options={SERVICE_CATEGORIES.map((c) => ({
              label: c,
              value: c,
            }))}
            value={addCategory}
            onSelect={handleCategoryChange}
            placeholder="Select a Category"
          />
        </View>

        {addCategory === "Windows" && (
          <>
            <SelectField
              label="Track Type"
              options={[
                { label: "2T", value: "2T" },
                { label: "3T", value: "3T" },
              ]}
              value={addAttributes.track}
              onSelect={(v) => handleAttributeChange("track", v)}
            />
            <SelectField
              label="Material / Gauge"
              options={[
                { label: "16G", value: "16G" },
                { label: "18G", value: "18G" },
                { label: "20G", value: "20G" },
                { label: "60mm", value: "60mm" },
                { label: "Domal", value: "Domal" },
              ]}
              value={addAttributes.gauge}
              onSelect={(v) => handleAttributeChange("gauge", v)}
            />
          </>
        )}
        {addCategory === "Doors" && (
          <>
            <SelectField
              label="Door Type"
              options={[
                { label: "Sliding", value: "Sliding" },
                { label: "Openable", value: "Openable" },
              ]}
              value={addAttributes.doorType}
              onSelect={(v) => handleAttributeChange("doorType", v)}
            />
            <SelectField
              label="Material"
              options={[
                { label: "Heavy", value: "Heavy" },
                { label: "Medium", value: "Medium" },
              ]}
              value={addAttributes.material}
              onSelect={(v) => handleAttributeChange("material", v)}
            />
            <SelectField
              label="Sheet"
              options={[
                { label: "Plain", value: "Plain" },
                { label: "Wooden", value: "Wooden" },
              ]}
              value={addAttributes.sheetType}
              onSelect={(v) => handleAttributeChange("sheetType", v)}
            />
          </>
        )}
        {addCategory === "Partitions" && (
          <>
            <SelectField
              label="Material"
              options={[
                { label: "Novapan", value: "Novapan" },
                { label: "Glass", value: "Glass" },
              ]}
              value={addAttributes.material}
              onSelect={(v) => handleAttributeChange("material", v)}
            />
            <SelectField
              label="Door Type"
              options={[
                { label: "Sliding", value: "Sliding" },
                { label: "Openable", value: "Openable" },
              ]}
              value={addAttributes.doorType}
              onSelect={(v) => handleAttributeChange("doorType", v)}
            />
          </>
        )}
        {["Profiles", "Tuffan"].includes(addCategory) && (
          <SelectField
            label="Type"
            options={[
              { label: "10mm", value: "10mm" },
              { label: "12mm", value: "12mm" },
            ]}
            value={addAttributes.type}
            onSelect={(v) => handleAttributeChange("type", v)}
          />
        )}

        <View style={styles.inputGroup}>
          <AppTextInput
            label="Price Per SqFt (₹)"
            value={addPrice}
            onChangeText={setAddPrice}
            keyboardType="numeric"
            placeholder="e.g. 250"
          />
        </View>

        <View style={styles.inputGroup}>
          <AppTextInput
            label="Standard Min Size (SqFt)"
            value={addMinSqft}
            onChangeText={setAddMinSqft}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.inputGroup}>
          <AppTextInput
            label="Fixed Price (₹) if under Min Size"
            value={addFixedPrice}
            onChangeText={setAddFixedPrice}
            keyboardType="numeric"
          />
        </View>
      </FormModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  logoutBtn: {
    padding: 4,
  },
  filterContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  list: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    paddingBottom: 80,
  },
  cardHidden: {
    opacity: 0.6,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  cardTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  editBtn: {
    padding: 10,
    backgroundColor: theme.colors.background,
    borderRadius: 20,
    marginBottom: 8,
  },
  attributesContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginBottom: 16,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  priceItem: {
    alignItems: "center",
  },
  priceLabel: {
    fontSize: 13,
    color: theme.colors.textMuted,
    marginBottom: 6,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  priceValue: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.text,
  },
  inputGroup: {
    marginBottom: theme.spacing.lg,
  },
});

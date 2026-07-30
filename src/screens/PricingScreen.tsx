import React, { useContext, useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  ScrollView,
  Platform,
  LayoutAnimation,
  Image,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { AuthContext } from "../AuthContext";
import { theme } from "../theme";
import api from "../api";
import SelectField from "../components/SelectField";
import Header from "../components/Header";
import { SERVICE_CATEGORIES } from "../types/crm";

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
  const { token, logout } = useContext(AuthContext);
  const [rates, setRates] = useState<ProductRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
  const [addAttributes, setAddAttributes] = useState<Record<string, string>>(
    {},
  );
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

  const fetchRates = useCallback(async () => {
    try {
      const response = await api.get("/api/rates");
      if (response.data && response.data.data) {
        setRates(response.data.data);
      } else {
        setRates([]);
      }
    } catch (error) {
      console.error("Failed to fetch rates", error);
      Alert.alert("Error", "Could not load pricing configuration");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRates();
  }, [fetchRates]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRates();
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

      const response = await api.put(
        `/api/rates/${editingRate._id}`,
        updatedBody,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (response.data?.success) {
        setRates(
          rates.map((r) =>
            r._id === editingRate._id ? { ...r, ...updatedBody } : r,
          ),
        );
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setEditingRate(null);
      } else {
        throw new Error("Update failed");
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Failed to update pricing rule");
    } finally {
      setSaving(false);
    }
  };

  const createRule = async () => {
    if (!addCategory || !addPrice) {
      Alert.alert("Missing Fields", "Category and Price are required.");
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

      const response = await api.post("/api/rates", newRule, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data?.success) {
        setRates([response.data.data, ...rates]);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setAddModalVisible(false);
        setAddCategory("");
        setAddAttributes({});
        setAddPrice("");
        setAddMinSqft("0");
        setAddFixedPrice("0");
      } else {
        throw new Error("Create failed");
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Failed to create pricing rule");
    } finally {
      setAdding(false);
    }
  };

  const toggleStatus = async (rate: ProductRate) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRates(
      rates.map((r) =>
        r._id === rate._id ? { ...r, isActive: !rate.isActive } : r,
      ),
    );

    try {
      await api.put(
        `/api/rates/${rate._id}`,
        { isActive: !rate.isActive },
        { headers: { Authorization: `Bearer ${token}` } },
      );
    } catch (error) {
      setRates(
        rates.map((r) =>
          r._id === rate._id ? { ...r, isActive: rate.isActive } : r,
        ),
      );
      Alert.alert("Error", "Failed to update status");
    }
  };

  const renderItem = ({ item }: { item: ProductRate }) => (
    <View style={[styles.card, !item.isActive && styles.cardHidden]}>
      <View style={styles.cardHeader}>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.categoryBadge}>{item.category}</Text>
          {item.isActive ? (
            <Ionicons
              name="checkmark-circle"
              size={18}
              color={theme.colors.success}
              style={{ marginLeft: 8, marginBottom: 8 }}
            />
          ) : (
            <Ionicons
              name="close-circle"
              size={18}
              color={theme.colors.error}
              style={{ marginLeft: 8, marginBottom: 8 }}
            />
          )}
        </View>

        <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
          <Ionicons name="pencil" size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {item.attributes && Object.keys(item.attributes).length > 0 && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 4,
            marginBottom: 16,
          }}
        >
          {Object.entries(item.attributes).map(([k, v]) => (
            <View
              key={k}
              style={{
                backgroundColor: theme.colors.primary + "15",
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  color: theme.colors.primary,
                  fontWeight: "800",
                  textTransform: "uppercase",
                }}
              >
                {v}
              </Text>
            </View>
          ))}
        </View>
      )}


      <View style={styles.priceRow}>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Price / SqFt</Text>
          <Text style={styles.priceValue}>₹{item.pricePerSqFt}</Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Min SqFt</Text>
          <Text style={styles.priceValue}>{item.minStandardSqft}</Text>
        </View>
        <View style={styles.priceItem}>
          <Text style={styles.priceLabel}>Fixed Price</Text>
          <Text style={styles.priceValue}>₹{item.fixedPriceUnderStandard}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={[
          styles.toggleBtn,
          item.isActive ? styles.toggleBtnActive : styles.toggleBtnInactive,
        ]}
        onPress={() => toggleStatus(item)}
      >
        <Text
          style={[
            styles.toggleBtnText,
            item.isActive ? styles.toggleTextActive : styles.toggleTextInactive,
          ]}
        >
          {item.isActive ? "Active" : "Inactive"}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header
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
      />

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContainer}
        >
          {["All", ...SERVICE_CATEGORIES].map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.filterChip,
                activeCategory === category && styles.filterChipActive,
              ]}
              onPress={() => {
                Haptics.selectionAsync();
                LayoutAnimation.configureNext(
                  LayoutAnimation.Presets.easeInEaseOut,
                );
                setActiveCategory(category);
              }}
            >
              <Text
                style={[
                  styles.filterText,
                  activeCategory === category && styles.filterTextActive,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={theme.colors.primary}
          style={{ marginTop: 40 }}
        />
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
            <View style={styles.empty}>
              <Ionicons
                name="cube-outline"
                size={64}
                color={theme.colors.border}
              />
              <Text style={styles.emptyText}>No pricing rules found</Text>
            </View>
          }
        />
      )}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setAddModalVisible(true);
        }}
      >
        <Ionicons name="add" size={32} color={theme.colors.surface} />
      </TouchableOpacity>

      {/* Edit Modal */}
      <Modal
        visible={!!editingRate}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditingRate(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Edit {editingRate?.category}
              </Text>
              <TouchableOpacity onPress={() => setEditingRate(null)}>
                <Ionicons name="close" size={28} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Price Per SqFt (₹)</Text>
                <TextInput
                  style={styles.input}
                  value={editPrice}
                  onChangeText={setEditPrice}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Standard Min Size (SqFt)</Text>
                <TextInput
                  style={styles.input}
                  value={editMinSqft}
                  onChangeText={setEditMinSqft}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Fixed Price (₹) if under Min Size
                </Text>
                <TextInput
                  style={styles.input}
                  value={editFixedPrice}
                  onChangeText={setEditFixedPrice}
                  keyboardType="numeric"
                />
              </View>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={saveEdit}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator
                    size="small"
                    color={theme.colors.surface}
                  />
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Modal */}
      <Modal
        visible={isAddModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Rule</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Ionicons name="close" size={28} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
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
                <Text style={styles.label}>Price Per SqFt (₹)</Text>
                <TextInput
                  style={styles.input}
                  value={addPrice}
                  onChangeText={setAddPrice}
                  keyboardType="numeric"
                  placeholder="e.g. 250"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Standard Min Size (SqFt)</Text>
                <TextInput
                  style={styles.input}
                  value={addMinSqft}
                  onChangeText={setAddMinSqft}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  Fixed Price (₹) if under Min Size
                </Text>
                <TextInput
                  style={styles.input}
                  value={addFixedPrice}
                  onChangeText={setAddFixedPrice}
                  keyboardType="numeric"
                />
              </View>

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={createRule}
                disabled={adding}
              >
                {adding ? (
                  <ActivityIndicator
                    size="small"
                    color={theme.colors.surface}
                  />
                ) : (
                  <Text style={styles.saveBtnText}>Create Rule</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
  },
  logoutBtn: {
    padding: 4,
  },
  filterScroll: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  filterContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterText: {
    ...theme.typography.body,
    fontWeight: "600",
    color: theme.colors.textMuted,
  },
  filterTextActive: {
    color: theme.colors.surface,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: theme.colors.text,
    letterSpacing: -0.5,
  },
  list: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    paddingBottom: 20,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 15,
    elevation: 6,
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
  categoryBadge: {
    backgroundColor: theme.colors.primary,
    color: theme.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
    marginBottom: 8,
  },
  editBtn: {
    padding: 10,
    backgroundColor: theme.colors.background,
    borderRadius: 20,
    marginBottom: 8,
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
  toggleBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
  },
  toggleBtnActive: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.border,
  },
  toggleBtnInactive: {
    backgroundColor: "rgba(255, 60, 60, 0.1)",
    borderColor: theme.colors.error,
  },
  toggleBtnText: {},
  toggleTextActive: {
    color: theme.colors.textMuted,
    fontWeight: "700",
    fontSize: 15,
  },
  toggleTextInactive: {
    color: theme.colors.error,
    fontWeight: "700",
    fontSize: 15,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 80,
  },
  emptyText: {
    marginTop: theme.spacing.md,
    color: theme.colors.textMuted,
    fontSize: 16,
    fontWeight: "500",
  },
  fab: {
    position: "absolute",
    bottom: 30,
    right: 20,
    backgroundColor: theme.colors.primary,
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 15,
    elevation: 10,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: "92%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing.xl,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.text,
  },
  modalScroll: {
    padding: theme.spacing.lg,
    paddingBottom: 80,
  },
  inputGroup: {
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginBottom: 8,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: theme.colors.text,
  },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    padding: 18,
    borderRadius: 16,
    alignItems: "center",
    marginTop: theme.spacing.md,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  saveBtnText: {
    color: theme.colors.surface,
    fontWeight: "800",
    fontSize: 18,
  },
});

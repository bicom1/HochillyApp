import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  PHONE_COUNTRIES,
  DEFAULT_PHONE_COUNTRY,
  splitPhoneNumber,
  combinePhoneNumber,
} from "../../constants/phoneCountries";

/**
 * Phone input with country flag + dial code dropdown.
 * onChangeText receives full international number e.g. +923001234567
 */
export default function PhoneCountryInput({
  value = "",
  onChangeText,
  onBlur,
  placeholder = "300 1234567",
  style,
  inputStyle,
  error,
}) {
  const initial = useMemo(() => splitPhoneNumber(value), []);
  const [country, setCountry] = useState(initial.country || DEFAULT_PHONE_COUNTRY);
  const [national, setNational] = useState(initial.national || "");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");

  // Sync when parent value changes externally (edit profile load)
  useEffect(() => {
    if (!value) return;
    const parsed = splitPhoneNumber(value);
    setCountry(parsed.country);
    setNational(parsed.national);
  }, [value]);

  const emit = (nextCountry, nextNational) => {
    const full = combinePhoneNumber(nextCountry, nextNational);
    onChangeText?.(full);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <View style={style}>
      <View style={styles.row}>
        <TouchableOpacity
          style={styles.countryBtn}
          onPress={() => setPickerOpen(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.flag}>{country.flag}</Text>
          <Text style={styles.dial}>+{country.dial}</Text>
          <Ionicons name="chevron-down" size={14} color="#6B7280" />
        </TouchableOpacity>

        <TextInput
          style={[styles.input, inputStyle]}
          placeholder={placeholder}
          placeholderTextColor="#9CA3AF"
          keyboardType="phone-pad"
          value={national}
          onChangeText={(t) => {
            const digits = t.replace(/\D/g, "");
            setNational(digits);
            emit(country, digits);
          }}
          onBlur={onBlur}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={pickerOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select country</Text>
              <TouchableOpacity onPress={() => setPickerOpen(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchRow}>
              <Ionicons name="search" size={18} color="#9CA3AF" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search country or code"
                placeholderTextColor="#9CA3AF"
                value={search}
                onChangeText={setSearch}
                autoCapitalize="none"
              />
            </View>

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.code + item.dial}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.countryRow,
                    item.code === country.code &&
                      item.dial === country.dial &&
                      styles.countryRowActive,
                  ]}
                  onPress={() => {
                    setCountry(item);
                    emit(item, national);
                    setPickerOpen(false);
                    setSearch("");
                  }}
                >
                  <Text style={styles.flagLarge}>{item.flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.countryName}>{item.name}</Text>
                    <Text style={styles.countryMeta}>{item.code}</Text>
                  </View>
                  <Text style={styles.dialList}>+{item.dial}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  countryBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 12,
    borderRightWidth: 1,
    borderRightColor: "#E5E7EB",
    gap: 4,
    maxWidth: 110,
  },
  flag: { fontSize: 18 },
  flagLarge: { fontSize: 22, marginRight: 10 },
  dial: { fontSize: 14, fontWeight: "600", color: "#111827" },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111827",
  },
  error: { color: "#DC2626", fontSize: 12, marginTop: 4 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "80%",
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalTitle: { fontSize: 17, fontWeight: "700", color: "#111827" },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    margin: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    backgroundColor: "#F9FAFB",
  },
  searchInput: { flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 15 },
  countryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  countryRowActive: { backgroundColor: "#FEE2E2" },
  countryName: { fontSize: 15, fontWeight: "600", color: "#111827" },
  countryMeta: { fontSize: 12, color: "#6B7280", marginTop: 1 },
  dialList: { fontSize: 14, fontWeight: "600", color: "#CF2526" },
});

import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  DELIVERY_REGIONS,
  getRegionById,
} from "../../constants/deliveryRegions";
import { reverseGeocode, searchAddresses } from "../../utils/nominatimService";
import { getDynamicAreasForRegion, searchAreasInRegion } from "../../utils/regionAreas";
import { useLocation } from "../../store/locationContext";
import { useToast } from "../../store/toastContext";

function SearchableSelectDropdown({
  label,
  value,
  options,
  onSelect,
  placeholder = "Select...",
  loading = false,
  onSearchChange,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const query = search.trim().toLowerCase();
  // When remote search fills options, show them as-is; otherwise filter locally
  const filtered =
    onSearchChange && search.trim().length >= 2
      ? options
      : query
        ? options.filter((opt) => opt.toLowerCase().includes(query))
        : options;

  const toggleOpen = () => {
    setOpen((prev) => {
      if (prev) setSearch("");
      return !prev;
    });
  };

  return (
    <View className="mb-4">
      <View className="flex-row justify-between items-center mb-2">
        <Text className="text-gray-800 font-semibold">{label}</Text>
        <Text className="text-gray-400 text-xs">{options.length} options</Text>
        {loading && <ActivityIndicator size="small" color="#CF2526" style={{ marginLeft: 8 }} />}
      </View>

      <TouchableOpacity
        onPress={toggleOpen}
        activeOpacity={0.8}
        className="flex-row items-center justify-between border border-gray-300 rounded-xl px-4 py-3.5 bg-white"
      >
        <Text
          className={`flex-1 text-base ${value ? "text-gray-900" : "text-gray-400"}`}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={20} color="#6B7280" />
      </TouchableOpacity>

      {open && (
        <View className="mt-2 border border-gray-200 rounded-xl bg-white overflow-hidden">
          <View className="flex-row items-center border-b border-gray-100 px-3 py-2 bg-gray-50">
            <Ionicons name="search" size={18} color="#9CA3AF" />
            <TextInput
              className="flex-1 py-2 px-2 text-gray-900 text-base"
              placeholder="Search sector or sub-sector..."
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={(t) => {
                setSearch(t);
                onSearchChange?.(t);
              }}
              autoCorrect={false}
              autoCapitalize="none"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 220 }}
          >
            {filtered.length === 0 ? (
              <View className="px-4 py-6 items-center">
                <Text className="text-gray-500 text-sm">No match for "{search}"</Text>
              </View>
            ) : (
              filtered.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  onPress={() => {
                    onSelect(opt);
                    setSearch("");
                    setOpen(false);
                  }}
                  className={`px-4 py-3 border-b border-gray-50 ${
                    value === opt ? "bg-[#FEE2E2]" : "bg-white"
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      value === opt ? "text-[#CF2526] font-semibold" : "text-gray-800"
                    }`}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>

          <View className="px-3 py-2 bg-gray-50 border-t border-gray-100">
            <Text className="text-gray-400 text-xs text-center">
              Showing {filtered.length} of {options.length}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

export default function DeliveryLocationModal({ visible, onClose }) {
  const { locations, selectedRegion, updateDeliveryLocation } = useLocation();
  const { showSuccess, showError } = useToast();

  const delivery = locations.delivery || {};
  const region = getRegionById(selectedRegion || delivery.region || "islamabad");

  const [regionId, setRegionId] = useState(region.id);
  const [area, setArea] = useState("");
  const [street, setStreet] = useState("");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [pinning, setPinning] = useState(false);
  const [pin, setPin] = useState({
    latitude: region.center.latitude,
    longitude: region.center.longitude,
  });
  const [hasPin, setHasPin] = useState(false);
  const [areaOptions, setAreaOptions] = useState([]);
  const [placeLookup, setPlaceLookup] = useState(() => new Map());
  const [loadingAreas, setLoadingAreas] = useState(false);
  const searchTimer = useRef(null);

  const activeRegion = getRegionById(regionId);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setLoadingAreas(true);
    getDynamicAreasForRegion(regionId)
      .then((areas) => {
        if (!cancelled) setAreaOptions(areas);
      })
      .finally(() => {
        if (!cancelled) setLoadingAreas(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, regionId]);

  const handleAreaSearch = (query) => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (!query || query.trim().length < 2) {
      getDynamicAreasForRegion(regionId).then((areas) => {
        setAreaOptions(areas);
        setPlaceLookup(new Map());
      });
      return;
    }
    searchTimer.current = setTimeout(async () => {
      setLoadingAreas(true);
      try {
        const { labels, places } = await searchAreasInRegion(regionId, query);
        setAreaOptions(labels);
        setPlaceLookup(places || new Map());
      } finally {
        setLoadingAreas(false);
      }
    }, 400);
  };

  const handleAreaSelect = async (selectedArea) => {
    setArea(selectedArea);
    const known = placeLookup.get(selectedArea);
    if (known?.latitude && known?.longitude) {
      setPin({ latitude: known.latitude, longitude: known.longitude });
      setHasPin(true);
      if (known.street) setStreet(known.street);
      if (known.displayName) setDetails(known.displayName);
      return;
    }
    try {
      const results = await searchAddresses(
        `${selectedArea}, ${activeRegion.city}, Pakistan`,
        activeRegion.bbox,
        1
      );
      if (results[0]) {
        setPin({
          latitude: results[0].latitude,
          longitude: results[0].longitude,
        });
        setHasPin(true);
        if (results[0].street) setStreet(results[0].street);
        if (results[0].displayName) setDetails(results[0].displayName);
      }
    } catch {
      /* keep current pin */
    }
  };

  useEffect(() => {
    if (!visible) return;
    const r = getRegionById(selectedRegion || delivery.region || "islamabad");
    setRegionId(r.id);
    setArea(delivery.area || "");
    setStreet(delivery.street || "");
    setDetails(delivery.details || "");
    const lat = delivery.latitude || r.center.latitude;
    const lng = delivery.longitude || r.center.longitude;
    setPin({ latitude: lat, longitude: lng });
    setHasPin(Boolean(delivery.latitude && delivery.longitude));
  }, [visible]);

  const applyGeoResult = (geo) => {
    if (!geo) return;
    if (geo.area) {
      const match = areaOptions.find(
        (a) =>
          a.toLowerCase().includes(geo.area.toLowerCase()) ||
          geo.area.toLowerCase().includes(a.split(" — ")[0].toLowerCase())
      );
      if (match) setArea(match);
    }
    if (geo.street) setStreet(geo.street);
    if (geo.displayName) setDetails(geo.displayName);
  };

  const updatePinFromCoords = async (latitude, longitude) => {
    setPin({ latitude, longitude });
    setHasPin(true);
    try {
      const geo = await reverseGeocode(latitude, longitude);
      applyGeoResult(geo);
    } catch {
      setDetails(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
    }
  };

  const handlePinMyLocation = async () => {
    setPinning(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        showError("Please allow location access to pin on map");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      await updatePinFromCoords(pos.coords.latitude, pos.coords.longitude);
      showSuccess("Live GPS location pinned");
    } catch {
      showError("Could not get GPS location");
    } finally {
      setPinning(false);
    }
  };

  const handleMapPress = async (e) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    await updatePinFromCoords(latitude, longitude);
  };

  const handleSave = async () => {
    if (!area.trim()) {
      showError("Please select sector / sub-sector");
      return;
    }
    if (!street.trim()) {
      showError("Please enter street / house number");
      return;
    }

    setSaving(true);
    try {
      const fullAddress = [
        street.trim(),
        area.trim(),
        activeRegion.name,
        "Pakistan",
      ]
        .filter(Boolean)
        .join(", ");

      await updateDeliveryLocation({
        region: regionId,
        city: activeRegion.city,
        area: area.trim(),
        street: street.trim(),
        details: details.trim(),
        address: details.trim()
          ? `${street.trim()}, ${details.trim()}, ${area.trim()}, ${activeRegion.name}`
          : fullAddress,
        latitude: pin.latitude,
        longitude: pin.longitude,
      });
      showSuccess("Delivery address saved");
      onClose();
    } catch {
      showError("Could not save address");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="flex-1 bg-black/55 justify-end">
          <View className="bg-white rounded-t-3xl" style={{ maxHeight: "92%" }}>
            <View className="flex-row justify-between items-center px-5 pt-5 pb-3 border-b border-gray-100">
              <View>
                <Text className="text-xl font-bold text-gray-900">Delivery address</Text>
                <Text className="text-gray-500 text-xs mt-0.5">
                  Sector, street & GPS pin
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} className="bg-gray-100 p-2 rounded-full">
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView
              className="px-5 pt-4"
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text className="text-gray-800 font-semibold mb-2">Region</Text>
              <View className="flex-row gap-2 mb-4">
                {DELIVERY_REGIONS.map((r) => (
                  <TouchableOpacity
                    key={r.id}
                    onPress={() => {
                      setRegionId(r.id);
                      setArea("");
                      setPin(r.center);
                      setHasPin(false);
                    }}
                    className={`flex-1 py-3 rounded-xl border items-center ${
                      regionId === r.id
                        ? "border-[#CF2526] bg-[#FEE2E2]"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <Text
                      className={`font-bold text-sm ${
                        regionId === r.id ? "text-[#CF2526]" : "text-gray-700"
                      }`}
                    >
                      {r.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <SearchableSelectDropdown
                label="Sector / sub-sector"
                value={area}
                options={areaOptions}
                onSelect={handleAreaSelect}
                onSearchChange={handleAreaSearch}
                loading={loadingAreas}
                placeholder={`Search e.g. F-10 — Markaz`}
              />

              <Text className="text-gray-800 font-semibold mb-2">Street / house no.</Text>
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3.5 text-gray-900 mb-4"
                placeholder="e.g. Street 12, House 45"
                placeholderTextColor="#9CA3AF"
                value={street}
                onChangeText={setStreet}
              />

              <Text className="text-gray-800 font-semibold mb-2">
                Landmark / details{" "}
                <Text className="text-gray-400 font-normal">(optional)</Text>
              </Text>
              <TextInput
                className="border border-gray-300 rounded-xl px-4 py-3.5 text-gray-900 min-h-[64px] mb-4"
                placeholder="Building, floor, near..."
                placeholderTextColor="#9CA3AF"
                value={details}
                onChangeText={setDetails}
                multiline
                textAlignVertical="top"
              />

              <View className="flex-row justify-between items-center mb-2">
                <Text className="text-gray-800 font-semibold">Pin on map</Text>
                {hasPin && (
                  <View className="flex-row items-center bg-green-50 px-2 py-1 rounded-full">
                    <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                    <Text className="text-green-700 text-xs ml-1 font-medium">Pinned</Text>
                  </View>
                )}
              </View>

              <View className="h-48 rounded-2xl overflow-hidden mb-3 border border-gray-200">
                <MapView
                  style={{ flex: 1 }}
                  region={{
                    latitude: pin.latitude,
                    longitude: pin.longitude,
                    latitudeDelta: 0.025,
                    longitudeDelta: 0.025,
                  }}
                  onPress={handleMapPress}
                >
                  <Marker
                    coordinate={pin}
                    draggable
                    onDragEnd={async (e) => {
                      const { latitude, longitude } = e.nativeEvent.coordinate;
                      await updatePinFromCoords(latitude, longitude);
                    }}
                  />
                </MapView>
              </View>

              <TouchableOpacity
                onPress={handlePinMyLocation}
                disabled={pinning}
                className="flex-row items-center justify-center py-3.5 rounded-xl bg-[#FEE2E2] border border-[#CF2526] mb-6"
              >
                {pinning ? (
                  <ActivityIndicator color="#CF2526" />
                ) : (
                  <>
                    <Ionicons name="navigate" size={22} color="#CF2526" />
                    <Text className="text-[#CF2526] font-bold ml-2">
                      Use my live GPS location
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSave}
                disabled={saving}
                className="bg-[#CF2526] py-4 rounded-2xl items-center mb-8"
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="text-white font-bold text-base">Save address</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

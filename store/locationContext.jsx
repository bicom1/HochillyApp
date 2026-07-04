import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  syncLocationsToDatabase,
  loadLocationsFromDatabase,
} from "../utils/locationService";
import DeliveryLocationModal from "../components/common/DeliveryLocationModal";

/** Fixed store address — Take Away / Pickup (not editable) */
export const PICKUP_ADDRESS = "Main Service Rd E, F-10 Markaz, Islamabad";
export const PICKUP_COORDS = { latitude: 33.7061, longitude: 73.0551 };

const STORAGE_KEY = "userLocations";
const ORDER_TYPE_KEY = "orderType";
const REGION_KEY = "selectedRegion";

const defaultDelivery = {
  label: "Delivery",
  address: "",
  latitude: null,
  longitude: null,
  region: "islamabad",
  city: "Islamabad",
  area: "",
  street: "",
  details: "",
};

const defaultLocations = {
  delivery: { ...defaultDelivery },
  office: {
    label: "Office",
    address: "",
    latitude: null,
    longitude: null,
    region: "islamabad",
    city: "Islamabad",
    area: "",
    street: "",
  },
};

const formatAddress = (loc) => {
  if (!loc) return "";
  if (loc.address?.trim()) return loc.address.trim();
  const parts = [loc.street, loc.area, loc.city === "Rawalpindi" ? "Rawalpindi" : loc.city || "Islamabad"].filter(Boolean);
  return parts.join(", ");
};

const migrateDeliveryFromSaved = (parsed) => {
  if (parsed?.delivery) return { ...defaultDelivery, ...parsed.delivery };
  if (parsed?.home?.address && parsed.home.address !== PICKUP_ADDRESS) {
    return { ...defaultDelivery, ...parsed.home, label: "Delivery" };
  }
  return { ...defaultDelivery };
};

const LocationContext = createContext(null);

export const useLocation = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocation must be used within LocationProvider");
  return ctx;
};

export const LocationProvider = ({ children }) => {
  const [locations, setLocations] = useState(defaultLocations);
  const [orderType, setOrderTypeState] = useState("delivery");
  const [selectedRegion, setSelectedRegion] = useState("islamabad");
  const [isReady, setIsReady] = useState(false);
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const locationsRef = useRef(locations);
  const orderTypeRef = useRef(orderType);

  useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);
  useEffect(() => {
    orderTypeRef.current = orderType;
  }, [orderType]);

  useEffect(() => {
    loadLocations();
  }, []);

  const loadLocations = async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const savedOrderType = await AsyncStorage.getItem(ORDER_TYPE_KEY);
      const savedRegion = await AsyncStorage.getItem(REGION_KEY);

      if (savedRegion) setSelectedRegion(savedRegion);

      const remote = await loadLocationsFromDatabase();

      if (remote?.delivery || remote?.home) {
        setLocations({
          delivery: remote.delivery
            ? { ...defaultDelivery, ...remote.delivery }
            : migrateDeliveryFromSaved(remote),
          office: { ...defaultLocations.office, ...(remote.office || {}) },
        });
        if (remote.orderType === "pickup" || remote.orderType === "delivery") {
          setOrderTypeState(remote.orderType);
        }
        if (remote.selectedRegion) setSelectedRegion(remote.selectedRegion);
      } else if (saved) {
        const parsed = JSON.parse(saved);
        setLocations({
          delivery: migrateDeliveryFromSaved(parsed),
          office: { ...defaultLocations.office, ...(parsed.office || {}) },
        });
        if (savedOrderType === "pickup" || savedOrderType === "delivery") {
          setOrderTypeState(savedOrderType);
        }
      }
    } catch (e) {
      console.error("Error loading locations:", e);
    } finally {
      setIsReady(true);
    }
  };

  const persistLocations = async (next, order, region) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    await syncLocationsToDatabase(next, order, region);
  };

  const updateDeliveryLocation = useCallback(
    async ({ region, city, area, street, details, address, latitude, longitude }) => {
      const fullAddress =
        address?.trim() ||
        [street, area, city || (region === "rawalpindi" ? "Rawalpindi" : "Islamabad")]
          .filter(Boolean)
          .join(", ");

      const nextDelivery = {
        ...defaultDelivery,
        region: region || selectedRegion,
        city: city || (region === "rawalpindi" ? "Rawalpindi" : "Islamabad"),
        area: area || "",
        street: street || "",
        details: details || "",
        address: fullAddress,
        latitude: latitude ?? null,
        longitude: longitude ?? null,
      };

      const nextLocations = {
        ...locationsRef.current,
        delivery: nextDelivery,
      };

      setLocations(nextLocations);
      if (region) {
        setSelectedRegion(region);
        await AsyncStorage.setItem(REGION_KEY, region);
      }

      await persistLocations(nextLocations, orderTypeRef.current, region || selectedRegion);
    },
    [selectedRegion]
  );

  const setOrderType = useCallback(async (type) => {
    setOrderTypeState(type);
    orderTypeRef.current = type;
    await AsyncStorage.setItem(ORDER_TYPE_KEY, type);
    await syncLocationsToDatabase(
      locationsRef.current,
      type,
      selectedRegion
    );
  }, [selectedRegion]);

  const getCurrentPin = () => {
    if (orderType === "pickup") {
      return { ...PICKUP_COORDS, address: PICKUP_ADDRESS };
    }
    const loc = locations.delivery;
    if (loc?.latitude && loc?.longitude) {
      return {
        latitude: loc.latitude,
        longitude: loc.longitude,
        address: formatAddress(loc),
      };
    }
    return { ...PICKUP_COORDS, address: formatAddress(loc) || PICKUP_ADDRESS };
  };

  const getDisplayInfo = () => {
    if (orderType === "pickup") {
      return {
        title: "Take Away",
        subtitle: PICKUP_ADDRESS,
        hasPin: true,
        latitude: PICKUP_COORDS.latitude,
        longitude: PICKUP_COORDS.longitude,
        editable: false,
      };
    }

    const loc = locations.delivery;
    const subtitle =
      formatAddress(loc) ||
      (selectedRegion === "rawalpindi"
        ? "Tap to set delivery address"
        : "Tap to set delivery address");

    return {
      title: "Delivery",
      subtitle,
      hasPin: Boolean(loc?.latitude && loc?.longitude),
      latitude: loc?.latitude,
      longitude: loc?.longitude,
      editable: true,
    };
  };

  const getSelectedForCheckout = () => {
    if (orderType === "pickup") {
      return {
        type: "pickup",
        label: "Take Away",
        address: PICKUP_ADDRESS,
        latitude: PICKUP_COORDS.latitude,
        longitude: PICKUP_COORDS.longitude,
      };
    }
    const loc = locations.delivery;
    return {
      type: "delivery",
      label: "Delivery",
      address: formatAddress(loc) || loc?.address || "",
      latitude: loc?.latitude,
      longitude: loc?.longitude,
      region: loc?.region,
      city: loc?.city,
      area: loc?.area,
      street: loc?.street,
    };
  };

  const openLocationModal = useCallback(() => {
    if (orderTypeRef.current === "pickup") return;
    setLocationModalVisible(true);
  }, []);

  const closeLocationModal = useCallback(() => setLocationModalVisible(false), []);

  const value = {
    locations,
    orderType,
    selectedRegion,
    pickupAddress: PICKUP_ADDRESS,
    isReady,
    updateDeliveryLocation,
    setOrderType,
    getDisplayInfo,
    getCurrentPin,
    getSelectedForCheckout,
    openLocationModal,
    closeLocationModal,
    PICKUP_ADDRESS,
    PICKUP_COORDS,
  };

  return (
    <LocationContext.Provider value={value}>
      {children}
      <DeliveryLocationModal
        visible={locationModalVisible}
        onClose={closeLocationModal}
      />
    </LocationContext.Provider>
  );
};

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator, Alert, SafeAreaView, TextInput, Modal } from 'react-native';
import { collection, query, where, onSnapshot, doc, addDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../config/firebaseConfig';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

export default function ManageAddresses() {
  const router = useRouter();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    type: 'Home', // Home, Office
    street: '',
    city: '',
    phone: '',
    isDefault: false
  });

  useEffect(() => {
    let unsubscribe;
    const fetchAddresses = async () => {
      const email = await AsyncStorage.getItem('userEmail');
      const uid = await AsyncStorage.getItem('userId');

      if (!email && !uid) {
        setLoading(false);
        return;
      }

      // Defaulting to email lookup for consistency
      const q = query(collection(db, 'addresses'), where(uid ? 'userId' : 'email', '==', uid || email));
      
      unsubscribe = onSnapshot(q, (snapshot) => {
        const fetched = [];
        snapshot.forEach(doc => {
          fetched.push({ id: doc.id, ...doc.data() });
        });
        
        // Sort to put default at the top
        fetched.sort((a,b) => (b.isDefault === true) - (a.isDefault === true));
        setAddresses(fetched);
        setLoading(false);
      });
    };

    fetchAddresses();
    return () => { if (unsubscribe) unsubscribe(); };
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ type: 'Home', street: '', city: 'Karachi', phone: '', isDefault: addresses.length === 0 });
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setFormData({
      type: item.type || 'Home',
      street: item.street || '',
      city: item.city || '',
      phone: item.phone || '',
      isDefault: item.isDefault || false
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.street || !formData.phone || !formData.city) {
      Alert.alert('Error', 'Please fill out all fields.');
      return;
    }

    const email = await AsyncStorage.getItem('userEmail');
    const uid = await AsyncStorage.getItem('userId');

    try {
      const payload = { ...formData, email, userId: uid };

      // If making this one default, update the others first
      if (formData.isDefault) {
        for (const addr of addresses) {
          if (addr.isDefault && addr.id !== editingId) {
            await updateDoc(doc(db, 'addresses', addr.id), { isDefault: false });
          }
        }
      }

      if (editingId) {
        await updateDoc(doc(db, 'addresses', editingId), payload);
      } else {
        await addDoc(collection(db, 'addresses'), payload);
      }
      
      setModalVisible(false);
    } catch (error) {
      console.error("Error saving address:", error);
      Alert.alert("Error", "Could not save address.");
    }
  };

  const handleDelete = (id) => {
    Alert.alert("Delete", "Remove this address?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        await deleteDoc(doc(db, 'addresses', id));
      }}
    ]);
  };

  const setAsDefault = async (id) => {
    try {
      for (const addr of addresses) {
        await updateDoc(doc(db, 'addresses', addr.id), { isDefault: addr.id === id });
      }
    } catch (error) {
      console.error(error);
    }
  };

  const getIconForType = (type) => {
    switch (type) {
      case 'Work': return 'business';
      case 'Home': return 'home';
      default: return 'location';
    }
  };

  const renderItem = ({ item }) => (
    <View className="bg-white p-4 rounded-xl mb-3 shadow-sm border border-gray-100 flex-row">
      <View className="w-12 h-12 bg-red-50 rounded-full items-center justify-center mr-3 mt-1">
        <Ionicons name={getIconForType(item.type)} size={24} color="#D42129" />
      </View>
      <View className="flex-1 right-2">
        <View className="flex-row items-center justify-between mb-1">
          <View className="flex-row items-center">
            <Text className="font-bold text-gray-900 text-base">{item.type}</Text>
            {item.isDefault && (
              <View className="bg-[#D42129] px-2 py-0.5 rounded-full ml-2">
                <Text className="text-[10px] text-white font-bold">DEFAULT</Text>
              </View>
            )}
          </View>
          <View className="flex-row gap-3">
            <TouchableOpacity onPress={() => openEditModal(item)}>
              <Ionicons name="pencil" size={18} color="#6B7280" />
            </TouchableOpacity>
            {!item.isDefault && (
              <TouchableOpacity onPress={() => handleDelete(item.id)}>
                <Ionicons name="trash" size={18} color="#EF4444" />
              </TouchableOpacity>
            )}
          </View>
        </View>
        <Text className="text-gray-600 mb-1 leading-5">{item.street}, {item.city}</Text>
        <Text className="text-gray-500 text-sm mb-2">{item.phone}</Text>

        {!item.isDefault && (
          <TouchableOpacity onPress={() => setAsDefault(item.id)} className="self-start mt-1">
            <Text className="text-[#D42129] font-semibold text-xs">Set as Default</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="bg-white px-5 py-4 border-b border-gray-200 flex-row items-center shadow-sm z-10">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-black flex-1">My Addresses</Text>
        <TouchableOpacity onPress={openAddModal}>
          <Text className="text-[#D42129] font-bold">+ Add New</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-1 px-4 pt-4">
        {loading ? (
          <ActivityIndicator size="large" color="#D42129" className="mt-10" />
        ) : addresses.length === 0 ? (
          <View className="items-center justify-center flex-1 opacity-60">
            <Ionicons name="map-outline" size={80} color="#9ca3af" />
            <Text className="text-lg font-bold text-gray-600 mt-4 mb-2">No Saved Addresses</Text>
            <Text className="text-sm text-gray-500 text-center px-10">Save your locations to checkout faster next time.</Text>
            <TouchableOpacity onPress={openAddModal} className="mt-6 bg-[#D42129] px-6 py-3 rounded-full shadow-md">
              <Text className="text-white font-bold">Add Address</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={addresses}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row justify-between items-center px-5 py-4 border-b border-gray-100">
            <Text className="text-lg font-bold">{editingId ? 'Edit Address' : 'New Address'}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
          </View>

          <View className="px-5 pt-5 flex-1">
            <Text className="text-gray-700 font-bold mb-2">Address Label</Text>
            <View className="flex-row gap-3 mb-5">
              {['Home', 'Work', 'Other'].map(type => (
                <TouchableOpacity
                  key={type}
                  onPress={() => setFormData({...formData, type})}
                  className={`px-4 py-2 border rounded-full ${formData.type === type ? 'bg-[#D42129] border-[#D42129]' : 'border-gray-300 bg-white'}`}
                >
                  <Text className={`font-semibold ${formData.type === type ? 'text-white' : 'text-gray-600'}`}>{type}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text className="text-gray-700 font-bold mb-2">Street Address *</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 focus:border-[#D42129]"
              placeholder="House, Street, Area"
              value={formData.street}
              onChangeText={text => setFormData({...formData, street: text})}
            />

            <Text className="text-gray-700 font-bold mb-2">City *</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 focus:border-[#D42129]"
              placeholder="e.g. Karachi"
              value={formData.city}
              onChangeText={text => setFormData({...formData, city: text})}
            />

            <Text className="text-gray-700 font-bold mb-2">Phone Number *</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-6 focus:border-[#D42129]"
              placeholder="03XX XXXXXXX"
              keyboardType="phone-pad"
              value={formData.phone}
              onChangeText={text => setFormData({...formData, phone: text})}
            />

            {!formData.isDefault && (
              <TouchableOpacity
                onPress={() => setFormData({...formData, isDefault: true})}
                className="flex-row items-center mb-6"
              >
                <View className="w-5 h-5 rounded border border-gray-300 items-center justify-center mr-3">
                  {/* Fake Checkbox */}
                </View>
                <Text className="text-gray-700">Set as Default Address</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={handleSave} className="bg-[#D42129] py-4 rounded-xl items-center shadow-lg shadow-red-500/30">
              <Text className="text-white font-bold text-lg">Save Address</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

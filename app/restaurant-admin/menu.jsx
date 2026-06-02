import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert, SafeAreaView, TextInput, Modal, ScrollView, Switch, Image } from 'react-native';
import { collection, query, onSnapshot, doc, updateDoc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebaseConfig';
import { Ionicons } from '@expo/vector-icons';
import { categories } from '../../config/menuItems';

export default function RestaurantMenuManager() {
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form State
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    description: '',
    category: 'all',
    image: '',
    isAvailable: true
  });

  useEffect(() => {
    // Listen to menu collection in real-time
    const q = query(collection(db, 'menu'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedItems = [];
      snapshot.forEach((doc) => {
        fetchedItems.push({ id: doc.id, ...doc.data() });
      });
      // sort alphabetically initially
      fetchedItems.sort((a,b) => (a.name || "").localeCompare(b.name || ""));
      setMenuItems(fetchedItems);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching menu:", error);
      Alert.alert("Error", "Failed to fetch menu items.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      name: '',
      price: '',
      description: '',
      category: categories[1]?.id || 'all', // Default to first proper category
      image: '',
      isAvailable: true
    });
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setFormData({
      name: item.name || '',
      price: item.price ? String(item.price) : '',
      description: item.description || '',
      category: item.category || 'all',
      image: item.image || '',
      isAvailable: item.isAvailable !== false
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.price) {
      Alert.alert("Error", "Name and Price are required!");
      return;
    }

    try {
      const payload = {
        name: formData.name,
        price: Number(formData.price),
        description: formData.description,
        category: formData.category,
        image: formData.image || null, // Optional
        isAvailable: formData.isAvailable,
        updatedAt: serverTimestamp()
      };

      if (editingId) {
        // Update existing
        await updateDoc(doc(db, 'menu', editingId), payload);
        Alert.alert("Success", "Item updated successfully!");
      } else {
        // Create new
        payload.createdAt = serverTimestamp();
        await addDoc(collection(db, 'menu'), payload);
        Alert.alert("Success", "Item added successfully!");
      }
      setModalVisible(false);
    } catch (error) {
      console.error("Error saving item:", error);
      Alert.alert("Error", "Failed to save menu item");
    }
  };

  const handleDelete = (id, name) => {
    Alert.alert(
      "Confirm Delete",
      `Are you sure you want to permanently delete "${name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'menu', id));
              Alert.alert("Deleted", "Item removed from menu.");
            } catch (error) {
              console.error("Error deleting item:", error);
              Alert.alert("Error", "Failed to delete item.");
            }
          }
        }
      ]
    );
  };

  const toggleAvailability = async (id, currentStatus) => {
    try {
      await updateDoc(doc(db, 'menu', id), { isAvailable: !currentStatus });
    } catch (error) {
      console.error("Error toggling:", error);
      Alert.alert("Error", "Failed to toggle availability.");
    }
  };

  const filteredMenu = menuItems.filter(item => 
    (item.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
    (item.category || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderItem = ({ item }) => {
    const isAvailable = item.isAvailable !== false;
    
    return (
      <View className="bg-white p-4 rounded-xl mb-3 flex-row items-center border border-gray-100 shadow-sm">
        <View className="w-16 h-16 bg-gray-100 rounded-lg mr-4 justify-center items-center overflow-hidden">
          {item.image ? (
            <Image source={{ uri: item.image }} className="w-full h-full" resizeMode="cover" />
          ) : (
            <Ionicons name="fast-food-outline" size={24} color="#ccc" />
          )}
        </View>

        <View className="flex-1">
          <Text className="text-gray-900 font-bold text-base" numberOfLines={1}>{item.name}</Text>
          <Text className="text-gray-500 text-xs mb-1 uppercase tracking-wider">{item.category}</Text>
          <Text className="text-[#D42129] font-bold">Rs. {Number(item.price).toFixed(0)}</Text>
        </View>

        <View className="items-end gap-2">
          {/* Availability Toggle */}
          <View className="flex-row items-center">
            <Text className="text-xs text-gray-400 mr-2">{isAvailable ? 'In Stock' : 'Out'}</Text>
            <Switch
              value={isAvailable}
              onValueChange={() => toggleAvailability(item.id, isAvailable)}
              trackColor={{ false: "#d1d5db", true: "#fca5a5" }}
              thumbColor={isAvailable ? "#D42129" : "#f4f3f4"}
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
          
          <View className="flex-row mt-2">
            <TouchableOpacity onPress={() => openEditModal(item)} className="bg-blue-50 px-3 py-1.5 rounded-lg mr-2">
              <Text className="text-blue-600 font-semibold text-xs">Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item.id, item.name)} className="bg-red-50 px-3 py-1.5 rounded-lg">
              <Text className="text-red-600 font-semibold text-xs">Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="bg-white px-5 py-4 border-b border-gray-200 flex-row justify-between items-center z-10" style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 3 }}>
        <View>
          <Text className="text-gray-500 text-xs uppercase font-bold tracking-wider">Dashboard</Text>
          <Text className="text-2xl font-bold text-black italic" style={{ fontFamily: 'Shrikhand' }}>Menu Manager</Text>
        </View>
        <TouchableOpacity onPress={openAddModal} className="bg-[#D42129] px-4 py-2 rounded-full flex-row items-center">
          <Ionicons name="add" size={18} color="#fff" style={{marginRight: 4}} />
          <Text className="text-white font-bold text-xs uppercase tracking-wider">Add Item</Text>
        </TouchableOpacity>
      </View>

      <View className="px-4 py-3">
        <View className="bg-white border border-gray-200 rounded-full flex-row items-center px-4 py-2">
          <Ionicons name="search" size={18} color="#9ca3af" />
          <TextInput
            className="flex-1 ml-2 text-gray-800"
            placeholder="Search items by name or category..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View className="flex-1 px-4">
        {loading ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#D42129" />
          </View>
        ) : filteredMenu.length === 0 ? (
          <View className="flex-1 justify-center items-center opacity-50">
            <Ionicons name="restaurant-outline" size={60} color="#666" />
            <Text className="text-lg font-bold mt-4 text-gray-600">No menu items found</Text>
          </View>
        ) : (
          <FlatList
            data={filteredMenu}
            renderItem={renderItem}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
          />
        )}
      </View>

      {/* Add / Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row justify-between items-center px-5 py-4 border-b border-gray-100">
            <Text className="text-xl font-bold text-gray-800">{editingId ? 'Edit Item' : 'Add New Item'}</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)} className="p-2 bg-gray-100 rounded-full">
              <Ionicons name="close" size={20} color="#333" />
            </TouchableOpacity>
          </View>
          
          <ScrollView className="flex-1 px-5 pt-4 pb-20">
            <Text className="text-gray-700 font-bold mb-2">Item Name *</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 text-gray-800 focus:border-[#D42129]"
              placeholder="e.g. Zinger Burger"
              value={formData.name}
              onChangeText={(text) => setFormData({...formData, name: text})}
            />

            <Text className="text-gray-700 font-bold mb-2">Price (Rs.) *</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 text-gray-800 focus:border-[#D42129]"
              placeholder="e.g. 450"
              keyboardType="numeric"
              value={formData.price}
              onChangeText={(text) => setFormData({...formData, price: text})}
            />

            <Text className="text-gray-700 font-bold mb-2">Description</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-4 text-gray-800 focus:border-[#D42129]"
              placeholder="Crispy fried chicken with fresh lettuce..."
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              value={formData.description}
              onChangeText={(text) => setFormData({...formData, description: text})}
            />

            <Text className="text-gray-700 font-bold mb-2">Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
              {categories.slice(1).map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setFormData({...formData, category: cat.id})}
                  className={`px-4 py-2 rounded-full mr-2 border ${formData.category === cat.id ? 'bg-[#D42129] border-[#D42129]' : 'bg-white border-gray-200'}`}
                >
                  <Text className={`font-bold ${formData.category === cat.id ? 'text-white' : 'text-gray-600'}`}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text className="text-gray-700 font-bold mb-2">Image URL (Optional)</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-6 text-gray-800 focus:border-[#D42129]"
              placeholder="https://example.com/image.jpg"
              value={formData.image}
              onChangeText={(text) => setFormData({...formData, image: text})}
            />

            <TouchableOpacity
              onPress={handleSave}
              className="bg-[#D42129] py-4 rounded-xl items-center shadow-lg shadow-red-500/30 mb-10"
            >
              <Text className="text-white font-bold text-lg">{editingId ? 'Save Changes' : 'Create Item'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

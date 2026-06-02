import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function RestaurantAdminLayout() {
  return (
    <Tabs screenOptions={{ 
      headerShown: false, 
      tabBarActiveTintColor: '#D42129',
      tabBarInactiveTintColor: '#666',
      tabBarStyle: { 
        paddingBottom: 5, 
        paddingTop: 5, 
        height: 60,
        backgroundColor: '#FFFFFF',
        borderTopWidth: 1,
        borderTopColor: '#f3f4f6'
      },
      tabBarLabelStyle: {
        fontSize: 12,
        fontWeight: 'bold',
      }
    }}>
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: 'Orders',
          tabBarIcon: ({ color }) => <Ionicons name="receipt" size={24} color={color} />
        }} 
      />
      <Tabs.Screen 
        name="menu" 
        options={{ 
          title: 'Menu Manager',
          tabBarIcon: ({ color }) => <Ionicons name="restaurant" size={24} color={color} />
        }} 
      />
    </Tabs>
  );
}

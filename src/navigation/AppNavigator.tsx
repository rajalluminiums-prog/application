import React, { useContext } from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { AuthContext } from '../AuthContext';
import LoginScreen from '../screens/LoginScreen';
import GalleryScreen from '../screens/GalleryScreen';
import PricingScreen from '../screens/PricingScreen';
import CRMDashboardScreen from '../screens/CRMDashboardScreen';
import CustomerListScreen from '../screens/CustomerListScreen';
import CustomerDetailsScreen from '../screens/CustomerDetailsScreen';
import WorkListScreen from '../screens/WorkListScreen';
import WorkBuilderScreen from '../screens/WorkBuilderScreen';
import WorkDetailsScreen from '../screens/WorkDetailsScreen';

import { theme } from '../theme';

const Tab = createMaterialTopTabNavigator();
const Stack = createNativeStackNavigator();

function CRMStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="CRMDashboard" component={CRMDashboardScreen} />
      <Stack.Screen name="CustomerList" component={CustomerListScreen} />
      <Stack.Screen name="CustomerDetails" component={CustomerDetailsScreen} />
      <Stack.Screen name="WorkList" component={WorkListScreen} />
      <Stack.Screen name="WorkBuilder" component={WorkBuilderScreen} />
      <Stack.Screen name="WorkDetails" component={WorkDetailsScreen} />
    </Stack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBarPosition="bottom"
      initialRouteName="CRM"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color }) => {
          let iconName: any = 'help-circle-outline';
          if (route.name === 'CRM') {
            iconName = focused ? 'briefcase' : 'briefcase-outline';
          } else if (route.name === 'Gallery') {
            iconName = focused ? 'images' : 'images-outline';
          } else if (route.name === 'Pricing') {
            iconName = focused ? 'pricetags' : 'pricetags-outline';
          }
          return <Ionicons name={iconName} size={24} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          height: Platform.OS === 'ios' ? 80 : 65,
          elevation: 8,
          shadowColor: '#000',
          shadowOpacity: 0.1,
          shadowRadius: 10,
        },
        tabBarIndicatorStyle: {
          backgroundColor: theme.colors.primary,
          height: 3,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          textTransform: 'none',
        },
        tabBarShowIcon: true,
        swipeEnabled: true,
      })}
      screenListeners={{
        tabPress: () => {
          Haptics.selectionAsync();
        },
      }}
    >
      <Tab.Screen name="CRM" component={CRMStackNavigator} />
      <Tab.Screen name="Gallery" component={GalleryScreen} />
      <Tab.Screen name="Pricing" component={PricingScreen} />
    </Tab.Navigator>
  );
}


export default function AppNavigator() {
  const { token, isLoading } = useContext(AuthContext);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {token ? <MainTabs /> : <LoginScreen />}
    </NavigationContainer>
  );
}

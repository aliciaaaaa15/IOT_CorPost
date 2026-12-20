// src/app/(tabs)/_layout.tsx
import React from 'react';
import { Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

interface TabLabelProps {
  label: string;
  focused: boolean;
}

function TabLabel({ label, focused }: TabLabelProps) {
  return (
    <View className="items-center mt-0.5">
      <Text
        className={`text-[11px] ${
          focused ? 'font-bold text-[#173B82]' : 'font-medium text-[#64748B]'
        }`}
      >
        {label}
      </Text>
      <View
        className={`w-1.5 h-1.5 rounded-full mt-1 ${
          focused ? 'bg-[#2563EB]' : 'bg-transparent'
        }`}
      />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E2E8F0',
          borderTopWidth: 1,
          height: 72,
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: '#173B82',
        tabBarInactiveTintColor: '#64748B',
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="accessibility" size={size} color={color as string} />          ),
          tabBarLabel: ({ focused }) => <TabLabel label="Home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="analytics-outline" size={size} color={color as string} />
          ),
          tabBarLabel: ({ focused }) => <TabLabel label="History" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="ai-coach"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles-outline" size={size} color={color as string} />
          ),
          tabBarLabel: ({ focused }) => <TabLabel label="AI Coach" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="options-outline" size={size} color={color as string} />
          ),
          tabBarLabel: ({ focused }) => <TabLabel label="Settings" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
import { Ionicons } from '@/components/Icon';
import { MiniPlayer } from '@/components/MiniPlayer';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { View } from 'react-native';

import { colors, display, font } from '@/theme';

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textDim,
        tabBarStyle: {
          backgroundColor: colors.bgElevated,
          borderWidth: 1,
          // Explicit on every side: the nav theme resolves colors.border
          // differently on server and client and hydration flags it.
          borderColor: 'rgba(0,229,255,0.25)',
          // Neon bleed above the bar, the pink press of the edge.
          shadowColor: colors.pink,
          shadowOpacity: 0.35,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -6 },
          elevation: 14,
          height: 58,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: display,
          fontSize: font.kicker,
          fontWeight: '700',
          letterSpacing: 0.8,
          textTransform: 'uppercase',
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Главная',
          tabBarIcon: ({ color, size }) => <Ionicons name="flame" size={size} color={String(color ?? colors.textDim)} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Поиск',
          tabBarIcon: ({ color, size }) => <Ionicons name="search" size={size} color={String(color ?? colors.textDim)} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: 'Моя музыка',
          tabBarIcon: ({ color, size }) => <Ionicons name="heart" size={size} color={String(color ?? colors.textDim)} />,
        }}
      />
      </Tabs>
      <MiniPlayer />
    </View>
  );
}

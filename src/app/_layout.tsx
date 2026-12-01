import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import '@/styles/hud.css';

import { LibraryProvider } from '@/library/LibraryProvider';
import { PlayerProvider } from '@/player/PlayerProvider';
import { SettingsProvider } from '@/settings/SettingsProvider';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.bgElevated,
    text: colors.text,
    primary: colors.accent,
    border: 'rgba(0,229,255,0.25)',
  },
};

const lightNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.bgElevated,
    text: colors.text,
    primary: colors.accent,
  },
};

export default function RootLayout() {
  const scheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts([
    {
      fontFamily: 'Tektur',
      fontDefinitions: [
        { path: require('@/assets/fonts/Tektur-Bold.ttf'), weight: '700' },
        { path: require('@/assets/fonts/Tektur-Black.ttf'), weight: '900' },
      ],
    },
  ]);

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);

  // Render immediately: blocking hydration until fonts load lets client-only
  // state (icon faces already loaded) diverge from the server HTML.
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={scheme === 'dark' ? navTheme : lightNavTheme}>
        <StatusBar style="light" />
        <SettingsProvider>
          <LibraryProvider>
            <PlayerProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.bg },
                }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="player" options={{ presentation: 'card', animation: 'slide_from_bottom' }} />
                <Stack.Screen name="settings" options={{ presentation: 'modal', animation: 'fade' }} />
                <Stack.Screen name="licenses" options={{ presentation: 'modal', animation: 'fade' }} />
              </Stack>
            </PlayerProvider>
          </LibraryProvider>
        </SettingsProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

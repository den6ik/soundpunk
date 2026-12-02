import { Ionicons } from '@/components/Icon';
import { useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, HazardStripe, ScalePressable } from '@/components/fx';
import { Kicker, ScreenTitle, SectionTitle } from '@/components/ui';
import { colors, display, font, weight } from '@/theme';

const LICENSES = [
  { name: 'Expo', license: 'MIT', url: 'https://expo.dev' },
  { name: 'React Native', license: 'MIT', url: 'https://reactnative.dev' },
  { name: 'expo-audio', license: 'MIT', url: 'https://docs.expo.dev/versions/latest/sdk/audio/' },
  {
    name: 'expo-live-activity',
    license: 'MIT',
    url: 'https://github.com/software-mansion-labs/expo-live-activity',
  },
  { name: 'Tektur', license: 'SIL OFL 1.1', url: 'https://fonts.google.com/specimen/Tektur' },
  { name: 'SoundCloud', license: 'Публичный веб-каталог', url: 'https://soundcloud.com' },
];

export default function LicensesScreen() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <ScreenTitle kicker="Открытые компоненты" title="ЛИЦЕНЗИИ" />
            <ScalePressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Закрыть лицензии"
              style={{
                width: 38,
                height: 38,
                borderRadius: 19,
                borderWidth: 1,
                borderColor: colors.cyan,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons name="close" size={20} color={colors.cyan} />
            </ScalePressable>
          </View>

          <SectionTitle>КОМПОНЕНТЫ</SectionTitle>
          {LICENSES.map((item) => (
            <ScalePressable
              key={item.name}
              onPress={() => {
                openBrowserAsync(item.url).catch(() => {});
              }}
              accessibilityRole="link"
              accessibilityLabel={`${item.name}, ${item.license}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 13,
                paddingHorizontal: 14,
                borderWidth: 1,
                borderColor: 'rgba(0,229,255,0.16)',
                backgroundColor: 'rgba(18,16,28,0.72)',
                borderRadius: 6,
                marginBottom: 8,
              }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: display, fontWeight: weight.bold, fontSize: font.body + 1, color: colors.text }}>
                  {item.name}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textDim, marginTop: 2 }}>{item.license}</Text>
              </View>
              <Ionicons name="open-outline" size={16} color={colors.cyan} />
            </ScalePressable>
          ))}

          <HazardStripe height={6} style={{ marginTop: 18, opacity: 0.75 }} />
          <Kicker color={colors.textDim} style={{ marginTop: 10, textAlign: 'center' }}>
            SOUNDPUNK · SOUNDCLOUD · ОТКРЫТЫЙ КАТАЛОГ
          </Kicker>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

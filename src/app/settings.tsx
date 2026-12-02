import { Ionicons } from '@/components/Icon';
import Constants from 'expo-constants';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, HazardStripe, ScalePressable } from '@/components/fx';
import { Kicker, ScreenTitle, SectionTitle } from '@/components/ui';
import { clearCache as clearCatalogCache } from '@/data/soundcloud';
import { useSettings } from '@/settings/SettingsProvider';
import { colors, display, font, weight } from '@/theme';

function Row({
  label,
  hint,
  value,
  onValueChange,
  onPress,
  right,
}: {
  label: string;
  hint?: string;
  value?: boolean;
  onValueChange?: (v: boolean) => void;
  onPress?: () => void;
  right?: React.ReactNode;
}) {
  const row = (
    <View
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
          {label}
        </Text>
        {hint ? <Text style={{ fontSize: 12, color: colors.textDim, marginTop: 2 }}>{hint}</Text> : null}
      </View>
      {right}
      {value !== undefined && onValueChange ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: 'rgba(130,130,160,0.4)', true: colors.accent }}
          thumbColor={value ? colors.accentInk : colors.textDim}
          accessibilityLabel={label}
        />
      ) : null}
    </View>
  );

  return onPress ? (
    <ScalePressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {row}
    </ScalePressable>
  ) : (
    row
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { settings, setSetting } = useSettings();

  const version = Constants.expoConfig?.version ?? '—';
  const build = Constants.expoConfig?.ios?.buildNumber ?? Constants.expoConfig?.android?.versionCode;
  const versionHint = build ? `Soundpunk ${version} · сборка ${build}` : `Soundpunk ${version}`;

  const clearCache = async () => {
    try {
      clearCatalogCache();
      await Promise.all([Image.clearMemoryCache(), Image.clearDiskCache()]);
      Alert.alert('Кэш очищен', 'Обложки и данные каталога удалены.');
    } catch {
      Alert.alert('Не удалось', 'Кэш не очищен.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <ScreenTitle kicker="Панель управления" title="НАСТРОЙКИ" />
            <ScalePressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Закрыть настройки"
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
          <Text
            onPress={() => router.back()}
            accessibilityRole="button"
            style={{ fontSize: 13, color: colors.cyan, marginTop: -8, marginBottom: 16 }}>
            Закрыть панель
          </Text>

          <SectionTitle>ВОСПРОИЗВЕДЕНИЕ</SectionTitle>
          <Row
            label="Только по Wi-Fi"
            hint="Не стримить через мобильную сеть"
            value={settings.wifiOnly}
            onValueChange={(v) => setSetting('wifiOnly', v)}
          />
          <Row
            label="Автовоспроизведение"
            hint="Включать следующий трек после окончания"
            value={settings.autoplay}
            onValueChange={(v) => setSetting('autoplay', v)}
          />

          <SectionTitle>ОФОРМЛЕНИЕ</SectionTitle>
          <Row
            label="Глитч-эффекты"
            hint="RGB-призраки и рывки заголовков"
            value={settings.glitch}
            onValueChange={(v) => setSetting('glitch', v)}
          />
          <Row
            label="Скан-линии"
            hint="CRT-развёртка на фоне экранов"
            value={settings.scan}
            onValueChange={(v) => setSetting('scan', v)}
          />

          <SectionTitle>СИСТЕМА</SectionTitle>
          <Row label="Версия" hint={versionHint} right={<Kicker color={colors.textDim}>АКТУАЛЬНО</Kicker>} />
          <Row
            label="Лицензии"
            hint="Открытые компоненты и шрифты"
            right={<Ionicons name="chevron-forward" size={16} color={colors.cyan} />}
            onPress={() => router.push('/licenses')}
          />
          <Row
            label="Очистить кэш"
            hint="Обложки и миниатюры"
            right={<Ionicons name="trash-outline" size={16} color={colors.pink} />}
            onPress={clearCache}
          />

          <HazardStripe height={6} style={{ marginTop: 18, opacity: 0.75 }} />
          <Kicker color={colors.textDim} style={{ marginTop: 10, textAlign: 'center' }}>
            SOUNDPUNK · СИСТЕМА ВЕЩАНИЯ · 2077
          </Kicker>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

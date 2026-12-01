import { Ionicons } from '@/components/Icon';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, HazardStripe, ScalePressable } from '@/components/fx';
import { Chip, Kicker, ScreenTitle, SectionTitle } from '@/components/ui';
import { colors, display, font, weight } from '@/theme';

function Row({
  label,
  hint,
  value,
  onValueChange,
  right,
  children,
}: {
  label: string;
  hint?: string;
  value?: boolean;
  onValueChange?: (v: boolean) => void;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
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
}

export default function SettingsScreen() {
  const router = useRouter();
  const [glitch, setGlitch] = useState(true);
  const [scan, setScan] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [wifiOnly, setWifiOnly] = useState(false);
  const [quality, setQuality] = useState('Высокое');
  const [theme, setTheme] = useState('Неон');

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
          <Row label="Качество потока" hint="Влияет на расход трафика">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {['Низкое', 'Высокое', 'LOSSLESS'].map((q) => (
                <Chip key={q} label={q} active={quality === q} onPress={() => setQuality(q)} />
              ))}
            </View>
          </Row>
          <Row label="Только по Wi-Fi" hint="Не качать музыку через мобильную сеть" value={wifiOnly} onValueChange={setWifiOnly} />
          <Row label="Плавные переходы" hint="Кроссфейд между треками 3 сек" value={haptics} onValueChange={setHaptics} right={undefined} />

          <SectionTitle>ОФОРМЛЕНИЕ</SectionTitle>
          <Row label="Глитч-эффекты" hint="RGB-призраки и рывки заголовков" value={glitch} onValueChange={setGlitch} />
          <Row label="Скан-линии" hint="CRT-развёртка на фоне экранов" value={scan} onValueChange={setScan} />
          <Row label="Тема" hint="Палитра интерфейса">
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {['Неон', 'Хазард', 'Нуар'].map((t) => (
                <Chip key={t} label={t} active={theme === t} onPress={() => setTheme(t)} />
              ))}
            </View>
          </Row>

          <SectionTitle>СИСТЕМА</SectionTitle>
          <Row label="Версия" hint="Soundpunk 2.0.77 · сборка 4511" right={<Kicker color={colors.textDim}>АКТУАЛЬНО</Kicker>} />
          <Row label="Лицензии" hint="Открытые компоненты и шрифты" right={<Ionicons name="chevron-forward" size={16} color={colors.cyan} />} />
          <Row label="Очистить кэш" hint="124 МБ загруженных обложек" right={<Ionicons name="trash-outline" size={16} color={colors.pink} />} />

          <HazardStripe height={6} style={{ marginTop: 18, opacity: 0.75 }} />
          <Kicker color={colors.textDim} style={{ marginTop: 10, textAlign: 'center' }}>
            SOUNDPUNK · СИСТЕМА ВЕЩАНИЯ · 2077
          </Kicker>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

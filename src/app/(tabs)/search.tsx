import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, ScanSweep } from '@/components/fx';
import { Chip, Kicker, ScreenTitle, StatusCard, TrackRow } from '@/components/ui';
import { searchPool } from '@/data/catalog';
import { colors, display, weight } from '@/theme';

const FILTERS = ['Всё', 'Треки', 'Артисты', 'Альбомы', 'Плейлисты'];

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Всё');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return searchPool;
    return searchPool.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <ScreenTitle kicker="Поиск по системе" title="НАЙТИ СИГНАЛ" />

          {/* Search field with live scan */}
          <View
            style={{
              borderWidth: 1,
              borderColor: colors.cyan,
              backgroundColor: 'rgba(0,229,255,0.06)',
              borderRadius: 6,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 12,
              marginBottom: 14,
              overflow: 'hidden',
            }}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Трек, артист или жанр…"
              placeholderTextColor={colors.textDim}
              style={{
                flex: 1,
                paddingVertical: 12,
                color: colors.text,
                fontFamily: display,
                fontWeight: weight.regular,
                fontSize: 15,
              }}
              accessibilityLabel="Строка поиска"
            />
            <ScanSweep duration={3600} />
          </View>

          {/* Filters */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {FILTERS.map((f) => (
                <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
              ))}
            </View>
          </ScrollView>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Kicker>{query ? `РЕЗУЛЬТАТЫ · ${results.length}` : 'РЕКОМЕНДУЕМ СЕЙЧАС'}</Kicker>
            <Kicker color={colors.textDim}>{filter}</Kicker>
          </View>

          {results.length > 0 ? (
            results.map((t, i) => <TrackRow key={t.id} track={t} index={i} />)
          ) : (
            <StatusCard
              title="Сигнал не найден"
              hint="Попробуйте другой запрос: в базе 1 480 треков, от дарквейва до драм-н-бейса."
              icon="radio-outline"
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

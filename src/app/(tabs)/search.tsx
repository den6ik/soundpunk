import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, ScanSweep } from '@/components/fx';
import { Chip, Kicker, NeonButton, ScreenTitle, StatusCard, TrackRow } from '@/components/ui';
import { getTrending, searchTracks } from '@/data/audius';
import { searchParamsToRequest } from '@/data/search-request';
import type { Track } from '@/data/types';
import { colors, display, weight } from '@/theme';

const FILTERS = ['Всё', 'Треки', 'Артисты'] as const;
type Filter = (typeof FILTERS)[number];

type LoadState = { status: 'loading' | 'error' | 'ready'; tracks: Track[] };

export default function SearchScreen() {
  const {
    label: paramLabel,
    genre: paramGenre,
    query: paramQuery,
  } = useLocalSearchParams<{ label?: string; genre?: string; query?: string }>();
  const initial = searchParamsToRequest({ label: paramLabel, genre: paramGenre, query: paramQuery });
  const [query, setQuery] = useState(initial.query);
  const [genre, setGenre] = useState(initial.genre);
  const [filter, setFilter] = useState<Filter>('Всё');
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<LoadState>({ status: 'loading', tracks: [] });

  /* eslint-disable react-hooks/set-state-in-effect -- seed local input from route params */
  useEffect(() => {
    const req = searchParamsToRequest({ label: paramLabel, genre: paramGenre, query: paramQuery });
    setGenre(req.genre);
    setQuery(req.query);
  }, [paramLabel, paramGenre, paramQuery]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    let alive = true;
    const id = setTimeout(async () => {
      if (!alive) return;
      setState((s) => ({ status: 'loading', tracks: s.tracks }));
      try {
        const tracks = query.trim() || genre ? await searchTracks(query, { genre }) : await getTrending(20);
        if (alive) setState({ status: 'ready', tracks });
      } catch {
        if (alive) setState({ status: 'error', tracks: [] });
      }
    }, 350);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [query, genre, nonce]);

  const artists = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of state.tracks) counts.set(t.artist, (counts.get(t.artist) ?? 0) + 1);
    return Array.from(counts.entries());
  }, [state.tracks]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 96 }}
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

          {genre ? (
            <View style={{ flexDirection: 'row', marginBottom: 12 }}>
              <Chip label={`ЖАНР · ${genre}`} active onPress={() => setGenre('')} />
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Kicker>
              {query.trim() || genre ? `РЕЗУЛЬТАТЫ · ${state.tracks.length}` : 'РЕКОМЕНДУЕМ СЕЙЧАС'}
            </Kicker>
            <Kicker color={colors.textDim}>{filter}</Kicker>
          </View>

          {state.status === 'loading' ? (
            <StatusCard title="Загрузка" hint="Ищем сигнал в открытом каталоге." icon="radio-outline" />
          ) : state.status === 'error' ? (
            <View style={{ gap: 10 }}>
              <StatusCard
                title="Нет сигнала"
                hint="Не удалось связаться с Audius. Проверьте сеть и попробуйте снова."
                icon="cloud-offline-outline"
              />
              <NeonButton label="Повторить" icon="refresh" onPress={() => setNonce((n) => n + 1)} />
            </View>
          ) : filter === 'Артисты' ? (
            artists.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {artists.map(([artist, count]) => (
                  <Chip key={artist} label={`${artist} · ${count}`} onPress={() => setQuery(artist)} />
                ))}
              </View>
            ) : (
              <StatusCard title="Артисты не найдены" hint="Попробуйте другой запрос." icon="people-outline" />
            )
          ) : state.tracks.length ? (
            state.tracks.map((t, i) => <TrackRow key={t.id} track={t} index={i} queue={state.tracks} />)
          ) : (
            <StatusCard
              title="Сигнал не найден"
              hint="Попробуйте другое название, артиста или жанр."
              icon="radio-outline"
            />
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

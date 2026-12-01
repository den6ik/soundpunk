import { Image } from 'expo-image';
import { Link, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ionicons } from '@/components/Icon';
import { BackdropFX, Equalizer, GlitchTitle, HazardStripe, HeroGradient, PulseRings } from '@/components/fx';
import { Chip, FeatureCard, Kicker, NeonButton, SectionTitle, StatusCard, TrackRow } from '@/components/ui';
import { getTrending } from '@/data/audius';
import { fmtPlays } from '@/data/format';
import { genreLinks, mixLinks } from '@/data/genres';
import type { Track } from '@/data/types';
import { useLibrary } from '@/library/LibraryProvider';
import { usePlayer } from '@/player/PlayerProvider';
import { colors, display, font, weight } from '@/theme';

type LoadState = { status: 'loading' | 'error' | 'ready'; tracks: Track[] };

function searchHref(p: { label?: string; genre?: string; query?: string }) {
  const params: Record<string, string> = {};
  if (p.label) params.label = p.label;
  if (p.genre) params.genre = p.genre;
  if (p.query) params.query = p.query;
  return { pathname: '/search' as const, params };
}

export default function HomeScreen() {
  const router = useRouter();
  const { playTrack } = usePlayer();
  const { isFavorite, toggleFavorite } = useLibrary();
  const [state, setState] = useState<LoadState>({ status: 'loading', tracks: [] });

  const load = useCallback(async () => {
    try {
      const tracks = await getTrending(20);
      setState({ status: 'ready', tracks });
    } catch {
      setState({ status: 'error', tracks: [] });
    }
  }, []);

  const retry = useCallback(() => {
    setState({ status: 'loading', tracks: [] });
    load();
  }, [load]);

  useEffect(() => {
    const id = setTimeout(load, 0);
    return () => clearTimeout(id);
  }, [load]);

  const featured = state.tracks[0];
  const fresh = state.tracks.slice(1);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}>
          {/* Brand strip */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 18,
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  backgroundColor: colors.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 3,
                }}>
                <Ionicons name="pulse" size={16} color={colors.accentInk} />
              </View>
              <GlitchTitle
                text="SOUNDPUNK"
                style={{ fontFamily: display, fontWeight: weight.black, fontSize: 20, letterSpacing: 2 }}
              />
            </View>
            <Link href="/settings" accessibilityRole="button" accessibilityLabel="Настройки">
              <Ionicons name="settings-outline" size={22} color={colors.cyan} />
            </Link>
          </View>

          {/* Live status ticker */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              borderWidth: 1,
              borderColor: 'rgba(255,46,136,0.45)',
              backgroundColor: 'rgba(255,46,136,0.08)',
              borderRadius: 4,
              paddingVertical: 6,
              paddingHorizontal: 10,
              marginBottom: 16,
            }}>
            <Equalizer bars={3} color={colors.pink} height={12} width={2} />
            <Kicker color={colors.pink}>ОТКРЫТЫЙ ПОТОК · AUDIUS</Kicker>
          </View>

          {state.status === 'loading' ? (
            <StatusCard
              title="Загрузка сигнала"
              hint="Подключаемся к открытому каталогу Audius."
              icon="radio-outline"
            />
          ) : state.status === 'error' ? (
            <View style={{ gap: 10 }}>
              <StatusCard
                title="Нет сигнала"
                hint="Не удалось связаться с Audius. Проверьте сеть и попробуйте снова."
                icon="cloud-offline-outline"
              />
              <NeonButton label="Повторить" icon="refresh" onPress={retry} />
            </View>
          ) : (
            <>
              {/* Hero */}
              {featured ? (
                <View
                  style={{
                    borderWidth: 1,
                    borderColor: 'rgba(0,229,255,0.4)',
                    backgroundColor: colors.surface,
                    borderRadius: 10,
                    overflow: 'hidden',
                    marginBottom: 26,
                  }}>
                  <View
                    style={{
                      height: 148,
                      backgroundColor: 'rgba(0,229,255,0.1)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}>
                    {featured.artwork ? (
                      <Image source={featured.artwork} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : null}
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7,6,11,0.35)' }]} />
                    <PulseRings size={190} color={colors.cyan} />
                    <PulseRings size={120} color={colors.pink} count={2} />
                    <View style={{ position: 'absolute', bottom: 10, left: 12 }}>
                      <Equalizer bars={7} height={26} />
                    </View>
                    <HeroGradient />
                  </View>
                  <View style={{ padding: 16, gap: 6 }}>
                    <Kicker>{featured.genre || 'ТРЕК НЕДЕЛИ'}</Kicker>
                    <Text
                      style={{
                        fontFamily: display,
                        fontWeight: weight.black,
                        fontSize: font.title + 4,
                        textTransform: 'uppercase',
                        color: colors.text,
                      }}>
                      {featured.title}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.textDim, marginBottom: 8 }}>
                      {featured.artist} · {fmtPlays(featured.plays)} прослушиваний
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <NeonButton
                        label="Слушать"
                        icon="play"
                        onPress={() => {
                          playTrack(featured, state.tracks);
                          router.push('/player');
                        }}
                        style={{ flex: 1 }}
                      />
                      <NeonButton
                        label={isFavorite(featured.id) ? 'В избранном' : 'В избранное'}
                        icon="heart"
                        variant={isFavorite(featured.id) ? 'solid' : 'ghost'}
                        onPress={() => toggleFavorite(featured)}
                        style={{ flex: 1 }}
                      />
                    </View>
                  </View>
                  <HazardStripe height={6} />
                </View>
              ) : null}

              {/* Genres */}
              <SectionTitle
                action={
                  <Link href="/search" accessibilityRole="link">
                    <Kicker color={colors.cyan}>Все</Kicker>
                  </Link>
                }>
                ЖАНРЫ
              </SectionTitle>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 26 }}>
                {genreLinks.map((g) => (
                  <Chip
                    key={g.id}
                    label={g.label}
                    onPress={() => router.push(searchHref({ label: g.label, genre: g.genre, query: g.query }))}
                  />
                ))}
              </View>

              {/* Fresh tracks */}
              <SectionTitle>СВЕЖЕЕ</SectionTitle>
              <View style={{ marginBottom: 26 }}>
                {fresh.length ? (
                  fresh
                    .slice(0, 6)
                    .map((t, i) => <TrackRow key={t.id} track={t} index={i} queue={fresh} active={i === 0} />)
                ) : (
                  <StatusCard
                    title="Пока пусто"
                    hint="Каталог не вернул треков. Попробуйте обновить."
                    icon="radio-outline"
                  />
                )}
              </View>

              {/* Mixes */}
              <SectionTitle>ПОДБОРКИ</SectionTitle>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 26 }}>
                {mixLinks.map((m) => (
                  <FeatureCard
                    key={m.id}
                    code={m.code}
                    title={m.title}
                    subtitle={m.genre ?? 'Подборка'}
                    onPress={() => router.push(searchHref({ label: m.title, genre: m.genre, query: m.query }))}
                  />
                ))}
              </ScrollView>
            </>
          )}

          {/* Footer */}
          <View style={{ alignItems: 'center', gap: 6, paddingTop: 8 }}>
            <HazardStripe height={4} style={{ alignSelf: 'stretch', opacity: 0.6 }} />
            <Kicker color={colors.textDim}>SOUNDPUNK · СИСТЕМА ВЕЩАНИЯ · ВЕРСИЯ 2.0</Kicker>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

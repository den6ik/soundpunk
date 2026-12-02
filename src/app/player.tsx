import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Ionicons } from '@/components/Icon';
import {
  BackdropFX,
  Equalizer,
  GlitchTitle,
  HazardStripe,
  HeroGradient,
  PulseRings,
  ScalePressable,
} from '@/components/fx';
import { Kicker, NeonButton, StatusCard } from '@/components/ui';
import { fmtDuration, fmtPlays } from '@/data/format';
import { describeError, getTrack } from '@/data/soundcloud';
import { useLibrary } from '@/library/LibraryProvider';
import { usePlayer } from '@/player/PlayerProvider';
import { resolveSwipe } from '@/player/swipe';
import { colors, display, font, weight } from '@/theme';

function TopBar({ onBack, onSettings }: { onBack: () => void; onSettings: () => void }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
      }}>
      <ScalePressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Назад"
        style={{ padding: 8, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(0,229,255,0.4)' }}>
        <Ionicons name="chevron-down" size={20} color={colors.cyan} />
      </ScalePressable>
      <Kicker>СЕЙЧАС ИГРАЕТ</Kicker>
      <ScalePressable
        onPress={onSettings}
        accessibilityRole="button"
        accessibilityLabel="Настройки"
        style={{ padding: 8, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(0,229,255,0.4)' }}>
        <Ionicons name="ellipsis-horizontal" size={20} color={colors.cyan} />
      </ScalePressable>
    </View>
  );
}

export default function PlayerScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const {
    current,
    queue,
    isPlaying,
    isBuffering,
    position,
    duration,
    hasError,
    errorMessage,
    blocked,
    playTrack,
    toggle,
    seek,
    next,
    prev,
    previousTrack,
    retry,
  } = usePlayer();
  const { isFavorite, toggleFavorite } = useLibrary();

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [barWidth, setBarWidth] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const handledId = useRef<string | null>(null);

  const loadById = useCallback(
    (trackId: string) => {
      getTrack(trackId)
        .then((t) => {
          if (t) playTrack(t, [t]);
          else setLoadError('Трек не найден в SoundCloud: возможно, он удалён.');
        })
        .catch((error) => setLoadError(describeError(error)));
    },
    [playTrack],
  );

  useEffect(() => {
    if (id && (!current || current.id !== id) && handledId.current !== id) {
      handledId.current = id;
      const timer = setTimeout(() => loadById(id), 0);
      return () => clearTimeout(timer);
    }
  }, [id, current, loadById]);

  const retryDeepLink = () => {
    if (!id) return;
    setLoadError(null);
    handledId.current = null;
    loadById(id);
  };

  if (!current) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <BackdropFX />
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <TopBar onBack={() => router.back()} onSettings={() => router.push('/settings')} />
            {loadError ? (
              <View style={{ gap: 10 }}>
                <StatusCard title="Нет сигнала" hint={loadError} icon="cloud-offline-outline" />
                {id ? <NeonButton label="Повторить" icon="refresh" onPress={retryDeepLink} /> : null}
              </View>
            ) : (
              <StatusCard title="Загрузка" hint="Тянем трек из открытого каталога." icon="radio-outline" />
            )}
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const favorite = isFavorite(current.id);
  const currentIndex = queue.findIndex((t) => t.id === current.id);
  const queueAfter = currentIndex >= 0 ? queue.slice(currentIndex + 1) : queue.filter((t) => t.id !== current.id);
  const pct = duration > 0 ? Math.min(1, position / duration) : 0;

  const swipe = Gesture.Pan().runOnJS(true).onEnd((e) => {
    const action = resolveSwipe(e.translationX, e.translationY);
    if (action === 'next') next();
    else if (action === 'prev') previousTrack();
    else if (action === 'dismiss') router.back();
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 28 }}
          showsVerticalScrollIndicator={false}>
          <TopBar onBack={() => router.back()} onSettings={() => router.push('/settings')} />

          {/* Artwork */}
          <GestureDetector gesture={swipe}>
            <View
              style={{
                aspectRatio: 1,
                width: '100%',
                maxWidth: 440,
                alignSelf: 'center',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: 'rgba(252,238,10,0.45)',
                backgroundColor: colors.surface,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}>
              {current.artwork ? (
                <Image source={current.artwork} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : null}
              <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7,6,11,0.35)' }]} />
              <View
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants">
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                  <PulseRings size={260} color={colors.cyan} count={3} />
                  <View style={StyleSheet.absoluteFill}>
                    <PulseRings size={170} color={colors.pink} count={2} />
                  </View>
                </View>
              </View>
              <HeroGradient />
              <View
                style={{
                  position: 'absolute',
                  bottom: 14,
                  left: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}>
                <Equalizer bars={9} height={22} color={isPlaying ? colors.accent : colors.textDim} />
                <Kicker color={isPlaying ? colors.accent : colors.textDim}>
                  {isBuffering ? 'БУФЕРИЗАЦИЯ' : isPlaying ? 'ВОСПРОИЗВЕДЕНИЕ' : 'ПАУЗА'}
                </Kicker>
              </View>
            </View>
          </GestureDetector>

          {/* Title */}
          <View style={{ gap: 4, marginBottom: 16 }}>
            <Kicker color={colors.pink}>
              {current.genre || 'SOUNDCLOUD'}
              {current.preview ? ' · ПРЕВЬЮ 30 С' : ''}
            </Kicker>
            <GlitchTitle
              text={current.title}
              style={{ fontFamily: display, fontWeight: weight.black, fontSize: font.hero - 4, textTransform: 'uppercase' }}
              color={colors.text}
            />
            <Text style={{ fontSize: 14, color: colors.textDim }}>
              {current.artist} · {fmtPlays(current.plays)} прослушиваний
            </Text>
          </View>

          {/* Progress */}
          <View style={{ marginBottom: 6 }}>
            <Pressable
              onPress={(e) => {
                if (barWidth > 0 && duration > 0) seek((e.nativeEvent.locationX / barWidth) * duration);
              }}
              onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
              accessibilityRole="adjustable"
              accessibilityLabel="Перемотка"
              accessibilityValue={{ min: 0, max: Math.max(0, Math.round(duration)), now: Math.round(position) }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={(e) => {
                const delta = e.nativeEvent.actionName === 'increment' ? 10 : -10;
                seek(Math.min(Math.max(0, position + delta), duration));
              }}
              style={{ height: 24, justifyContent: 'center' }}>
              <View
                style={{ height: 6, backgroundColor: 'rgba(130,130,160,0.25)', borderRadius: 3, overflow: 'hidden' }}>
                <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: colors.accent }} />
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
              <Text style={{ fontFamily: display, fontSize: 12, color: colors.cyan, fontVariant: ['tabular-nums'] }}>
                {fmtDuration(position)}
              </Text>
              <Text style={{ fontFamily: display, fontSize: 12, color: colors.textDim, fontVariant: ['tabular-nums'] }}>
                {fmtDuration(duration)}
              </Text>
            </View>
          </View>

          {/* Transport */}
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginVertical: 14 }}>
            <ScalePressable
              onPress={prev}
              accessibilityRole="button"
              accessibilityLabel="Предыдущий трек"
              style={{ padding: 10 }}>
              <Ionicons name="play-skip-back" size={26} color={colors.cyan} />
            </ScalePressable>
            <ScalePressable
              onPress={toggle}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Пауза' : 'Играть'}
              style={{
                width: 68,
                height: 68,
                borderRadius: 34,
                backgroundColor: colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: colors.accent,
                shadowColor: colors.accent,
                shadowOpacity: 0.6,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 0 },
                elevation: 12,
              }}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={30} color={colors.accentInk} />
            </ScalePressable>
            <ScalePressable
              onPress={next}
              accessibilityRole="button"
              accessibilityLabel="Следующий трек"
              style={{ padding: 10 }}>
              <Ionicons name="play-skip-forward" size={26} color={colors.cyan} />
            </ScalePressable>
          </View>

          {hasError ? (
            <View style={{ gap: 10, marginBottom: 16 }}>
              <StatusCard
                title="Ошибка воспроизведения"
                hint={errorMessage ?? 'Трек не загрузился. Попробуйте ещё раз.'}
                icon="warning-outline"
              />
              <NeonButton label="Повторить" icon="refresh" onPress={retry} />
            </View>
          ) : null}

          {blocked ? (
            <View style={{ gap: 10, marginBottom: 16 }}>
              <StatusCard
                title="Нужен Wi-Fi"
                hint="Включён режим «Только по Wi-Fi». Подключитесь к Wi-Fi и повторите."
                icon="wifi-outline"
              />
              <NeonButton label="Повторить" icon="refresh" onPress={retry} />
            </View>
          ) : null}

          {/* Actions */}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
            <NeonButton
              label={favorite ? 'В избранном' : 'В избранное'}
              icon="heart"
              variant={favorite ? 'solid' : 'ghost'}
              compact
              onPress={() => toggleFavorite(current)}
              style={{ flex: 1 }}
            />
            <NeonButton
              label="Очередь"
              icon="list"
              variant="ghost"
              compact
              onPress={() => scrollRef.current?.scrollToEnd({ animated: true })}
              style={{ flex: 1 }}
            />
            <NeonButton
              label="Поделиться"
              icon="share-outline"
              variant="ghost"
              compact
              onPress={() => {
                const url = current.permalink || 'https://soundcloud.com';
                Share.share({ message: url, url }).catch(() => {});
              }}
              style={{ flex: 1 }}
            />
          </View>

          {/* Queue */}
          <Kicker style={{ marginBottom: 10 }}>ДАЛЕЕ В ОЧЕРЕДИ</Kicker>
          {queueAfter.length ? (
            queueAfter.map((t, i) => (
              <ScalePressable
                key={t.id}
                onPress={() => playTrack(t, queue)}
                accessibilityRole="button"
                accessibilityLabel={`${t.artist}, ${t.title}`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  paddingVertical: 9,
                  paddingHorizontal: 12,
                  borderWidth: 1,
                  borderColor: 'rgba(0,229,255,0.16)',
                  backgroundColor: 'rgba(18,16,28,0.72)',
                  borderRadius: 6,
                  marginBottom: 8,
                }}>
                <Text
                  style={{ fontFamily: display, fontWeight: weight.bold, fontSize: 12, color: colors.textDim, width: 20 }}>
                  {String(i + 1).padStart(2, '0')}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={{ fontFamily: display, fontWeight: weight.bold, fontSize: font.body, color: colors.text }}>
                    {t.title}
                  </Text>
                  <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textDim }}>
                    {t.artist}
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: display,
                    fontSize: 12,
                    color: colors.textDim,
                    fontVariant: ['tabular-nums'],
                  }}>
                  {fmtDuration(t.durationSec)}
                </Text>
              </ScalePressable>
            ))
          ) : (
            <Text style={{ fontSize: 13, color: colors.textDim }}>Очередь пуста.</Text>
          )}

          <HazardStripe height={4} style={{ marginTop: 20, opacity: 0.5 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

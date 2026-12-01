import { Ionicons } from '@/components/Icon';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, Equalizer, GlitchTitle, HazardStripe, HeroGradient, PulseRings, ScalePressable } from '@/components/fx';
import { Kicker, NeonButton } from '@/components/ui';
import { featured, freshTracks } from '@/data/catalog';
import { colors, display, font, weight } from '@/theme';

const QUEUE = freshTracks.slice(0, 3);

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function PlayerScreen() {
  const router = useRouter();
  const track = featured;
  const total = 184; // 3:04
  const [elapsed, setElapsed] = useState(46);
  const [playing, setPlaying] = useState(true);
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setElapsed((e) => (e + 1) % total), 1000);
    return () => clearInterval(id);
  }, [playing]);

  const pct = Math.min(1, elapsed / total);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 28 }}
          showsVerticalScrollIndicator={false}>
          {/* Top bar */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <ScalePressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Назад"
              style={{ padding: 8, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(0,229,255,0.4)' }}>
              <Ionicons name="chevron-down" size={20} color={colors.cyan} />
            </ScalePressable>
            <Kicker>СЕЙЧАС ИГРАЕТ</Kicker>
            <ScalePressable
              onPress={() => router.push('/settings')}
              accessibilityRole="button"
              accessibilityLabel="Настройки"
              style={{ padding: 8, borderRadius: 6, borderWidth: 1, borderColor: 'rgba(0,229,255,0.4)' }}>
              <Ionicons name="ellipsis-horizontal" size={20} color={colors.cyan} />
            </ScalePressable>
          </View>

          {/* Artwork */}
          <View
            style={{
              aspectRatio: 1,
              // Cap the square so a wide desktop window does not push the
              // transport controls far below the fold.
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
            {/* Rings sit behind everything and never take layout space. */}
            <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <PulseRings size={260} color={colors.cyan} count={3} />
                <View style={StyleSheet.absoluteFill}>
                  <PulseRings size={170} color={colors.pink} count={2} />
                </View>
              </View>
            </View>
            {/* Gradient sinks the rings, then the title paints above it. */}
            <HeroGradient />
            <GlitchTitle
              text="2077"
              style={{ fontFamily: display, fontWeight: weight.black, fontSize: 76, letterSpacing: 6 }}
              color={colors.accent}
              shift={3}
            />
            <View style={{ position: 'absolute', bottom: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Equalizer bars={9} height={22} color={playing ? colors.accent : colors.textDim} />
              <Kicker color={playing ? colors.accent : colors.textDim}>{playing ? 'ВОСПРОИЗВЕДЕНИЕ' : 'ПАУЗА'}</Kicker>
            </View>
          </View>

          {/* Title */}
          <View style={{ gap: 4, marginBottom: 16 }}>
            <Kicker color={colors.pink}>{track.tag}</Kicker>
            <GlitchTitle
              text={track.title}
              style={{ fontFamily: display, fontWeight: weight.black, fontSize: font.hero - 4, textTransform: 'uppercase' }}
              color={colors.text}
            />
            <Text style={{ fontSize: 14, color: colors.textDim }}>
              {track.artist} · {track.plays} прослушиваний
            </Text>
          </View>

          {/* Progress */}
          <View style={{ marginBottom: 6 }}>
            <View style={{ height: 6, backgroundColor: 'rgba(130,130,160,0.25)', borderRadius: 3, overflow: 'hidden' }}>
              <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: colors.accent }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              <Text style={{ fontFamily: display, fontSize: 12, color: colors.cyan, fontVariant: ['tabular-nums'] }}>
                {fmt(elapsed)}
              </Text>
              <Text style={{ fontFamily: display, fontSize: 12, color: colors.textDim, fontVariant: ['tabular-nums'] }}>
                {fmt(total)}
              </Text>
            </View>
          </View>

          {/* Transport */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginVertical: 14 }}>
            <ScalePressable
              onPress={() => setElapsed(0)}
              accessibilityRole="button"
              accessibilityLabel="Предыдущий трек"
              style={{ padding: 10 }}>
              <Ionicons name="play-skip-back" size={26} color={colors.cyan} />
            </ScalePressable>
            <ScalePressable
              onPress={() => setPlaying((p) => !p)}
              accessibilityRole="button"
              accessibilityLabel={playing ? 'Пауза' : 'Играть'}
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
              <Ionicons name={playing ? 'pause' : 'play'} size={30} color={colors.accentInk} />
            </ScalePressable>
            <ScalePressable
              onPress={() => setElapsed(0)}
              accessibilityRole="button"
              accessibilityLabel="Следующий трек"
              style={{ padding: 10 }}>
              <Ionicons name="play-skip-forward" size={26} color={colors.cyan} />
            </ScalePressable>
          </View>

          {/* Actions */}
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
            <NeonButton
              label={liked ? 'В избранном' : 'В избранное'}
              icon="heart"
              variant={liked ? 'solid' : 'ghost'}
              compact
              onPress={() => setLiked((v) => !v)}
              style={{ flex: 1 }}
            />
            <NeonButton label="Очередь" icon="list" variant="ghost" compact onPress={() => {}} style={{ flex: 1 }} />
            <NeonButton label="Поделиться" icon="share-outline" variant="ghost" compact onPress={() => {}} style={{ flex: 1 }} />
          </View>

          {/* Preview notice */}
          <View
            style={{
              borderWidth: 1,
              borderColor: 'rgba(255,46,136,0.5)',
              backgroundColor: 'rgba(255,46,136,0.08)',
              borderRadius: 6,
              padding: 12,
              marginBottom: 20,
              gap: 4,
            }}>
            <Kicker color={colors.pink}>ОГРАНИЧЕНИЕ ВЕЩАНИЯ</Kicker>
            <Text style={{ fontSize: 13, color: colors.textDim }}>Только превью: 30 секунд</Text>
            <HazardStripe height={4} style={{ marginTop: 6, opacity: 0.7 }} />
          </View>

          {/* Queue */}
          <Kicker style={{ marginBottom: 10 }}>ДАЛЕЕ В ОЧЕРЕДИ</Kicker>
          {QUEUE.map((t, i) => (
            <View
              key={t.id}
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
              <Text style={{ fontFamily: display, fontWeight: weight.bold, fontSize: 12, color: colors.textDim, width: 20 }}>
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
              <Text style={{ fontFamily: display, fontSize: 12, color: colors.textDim, fontVariant: ['tabular-nums'] }}>
                {t.duration}
              </Text>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

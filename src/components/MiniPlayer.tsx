import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ionicons } from '@/components/Icon';
import { usePlayer } from '@/player/PlayerProvider';
import { colors, display, font, weight } from '@/theme';

export function MiniPlayer() {
  const { current, isPlaying, isBuffering, position, duration, toggle, next } = usePlayer();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  if (!current) return null;

  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 64 }]}>
      <View style={styles.bar}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>
        <Pressable
          style={styles.info}
          onPress={() => router.push('/player')}
          accessibilityRole="button"
          accessibilityLabel={`Открыть плеер: ${current.title}`}>
          {current.artwork ? (
            <Image source={current.artwork} style={styles.art} contentFit="cover" />
          ) : (
            <View style={[styles.art, styles.artFallback]} />
          )}
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={styles.title}>
              {current.title}
            </Text>
            <Text numberOfLines={1} style={styles.artist}>
              {isBuffering ? 'буферизация…' : current.artist}
            </Text>
          </View>
        </Pressable>
        <Pressable
          onPress={toggle}
          style={styles.btn}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Пауза' : 'Играть'}>
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color={colors.accentInk} />
        </Pressable>
        <Pressable
          onPress={next}
          style={styles.btnGhost}
          accessibilityRole="button"
          accessibilityLabel="Следующий трек">
          <Ionicons name="play-skip-forward" size={18} color={colors.cyan} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 8, right: 8 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.35)',
    borderRadius: 8,
    overflow: 'hidden',
  },
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(130,130,160,0.3)',
  },
  progressFill: { height: 2, backgroundColor: colors.accent },
  info: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingLeft: 8 },
  art: { width: 40, height: 40, borderRadius: 4, backgroundColor: colors.surface },
  artFallback: { backgroundColor: 'rgba(0,229,255,0.15)' },
  title: { fontFamily: display, fontWeight: weight.bold, fontSize: font.body, color: colors.text },
  artist: { fontSize: 11, color: colors.textDim, marginTop: 2 },
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  btnGhost: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});

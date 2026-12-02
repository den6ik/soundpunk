import { Ionicons } from '@/components/Icon';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { type ReactNode } from 'react';
import { StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';

import { Equalizer, HazardStripe, ScalePressable, SheenFX } from '@/components/fx';
import { fmtDuration } from '@/data/format';
import type { Track } from '@/data/types';
import { usePlayer } from '@/player/PlayerProvider';
import { colors, display, font, weight } from '@/theme';

/* ------------------------------------------------------------------- Kicker */

export function Kicker({ children, color = colors.cyan, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text
      style={[
        {
          fontFamily: display,
          fontWeight: weight.bold,
          fontSize: font.kicker,
          letterSpacing: 1.6,
          textTransform: 'uppercase',
          color,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}

/* ------------------------------------------------------------- SectionTitle */

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 10, height: 10, backgroundColor: colors.accent }} />
        <Text
          style={{
            fontFamily: display,
            fontWeight: weight.black,
            fontSize: font.title,
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            color: colors.text,
          }}>
          {children}
        </Text>
      </View>
      {action}
    </View>
  );
}

/* --------------------------------------------------------------- NeonButton */

type NeonButtonProps = {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'solid' | 'ghost' | 'danger';
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function NeonButton({ label, onPress, icon, variant = 'solid', compact, style }: NeonButtonProps) {
  const solid = variant === 'solid';
  const danger = variant === 'danger';
  const bg = solid ? colors.accent : danger ? 'rgba(255,59,59,0.12)' : 'rgba(0,229,255,0.08)';
  const fg = solid ? colors.accentInk : danger ? colors.danger : colors.cyan;
  const border = solid ? colors.accent : danger ? colors.danger : colors.cyan;

  return (
    <ScalePressable
      onPress={onPress}
      accessibilityRole="button"
      style={[
        {
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: border,
          borderRadius: 6,
          paddingVertical: compact ? 9 : 14,
          paddingHorizontal: compact ? 14 : 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={compact ? 14 : 16} color={fg} /> : null}
      <Text
        style={{
          fontFamily: display,
          fontWeight: weight.bold,
          fontSize: compact ? font.kicker : font.body,
          letterSpacing: 1.2,
          textTransform: 'uppercase',
          color: fg,
        }}>
        {label}
      </Text>
    </ScalePressable>
  );
}

/* --------------------------------------------------------------------- Chip */

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <ScalePressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={{
        borderWidth: 1,
        borderColor: active ? colors.accent : 'rgba(130,130,160,0.5)',
        backgroundColor: active ? 'rgba(252,238,10,0.12)' : 'rgba(18,16,28,0.8)',
        borderRadius: 4,
        paddingVertical: 7,
        paddingHorizontal: 12,
      }}>
      <Text
        style={{
          fontFamily: display,
          fontWeight: weight.bold,
          fontSize: font.kicker,
          letterSpacing: 1,
          textTransform: 'uppercase',
          color: active ? colors.accent : colors.textDim,
        }}>
        {label}
      </Text>
    </ScalePressable>
  );
}

/* ---------------------------------------------------------------- TrackRow */

export function TrackRow({
  track,
  index,
  queue,
}: {
  track: Track;
  index: number;
  queue?: Track[];
}) {
  const { playTrack, current } = usePlayer();
  const router = useRouter();
  const active = current?.id === track.id;

  return (
    <ScalePressable
      onPress={() => {
        playTrack(track, queue ?? [track]);
        router.push('/player');
      }}
      accessibilityRole="button"
      accessibilityLabel={`${track.artist}, ${track.title}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 11,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: active ? colors.accent : 'rgba(0,229,255,0.16)',
        backgroundColor: active ? 'rgba(252,238,10,0.07)' : 'rgba(18,16,28,0.72)',
        borderRadius: 6,
        marginBottom: 8,
      }}>
      {track.artwork ? (
        <Image
          source={track.artwork}
          style={{ width: 40, height: 40, borderRadius: 4, backgroundColor: colors.surface }}
          contentFit="cover"
        />
      ) : (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 4,
            backgroundColor: 'rgba(0,229,255,0.12)',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {active ? (
            <Equalizer bars={3} height={14} width={2} />
          ) : (
            <Text
              style={{
                fontFamily: display,
                fontWeight: weight.bold,
                fontSize: font.kicker,
                color: colors.textDim,
                fontVariant: ['tabular-nums'],
              }}>
              {String(index + 1).padStart(2, '0')}
            </Text>
          )}
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={1}
          style={{
            fontFamily: display,
            fontWeight: weight.bold,
            fontSize: font.body + 1,
            color: active ? colors.accent : colors.text,
          }}>
          {track.title}
        </Text>
        <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textDim, marginTop: 2 }}>
          {track.artist}
          {track.genre ? ` · ${track.genre}` : ''}
        </Text>
      </View>
      <Text
        style={{
          fontFamily: display,
          fontWeight: weight.regular,
          fontSize: 12,
          color: colors.textDim,
          fontVariant: ['tabular-nums'],
        }}>
        {fmtDuration(track.durationSec)}
      </Text>
      <Ionicons name="play" size={14} color={active ? colors.accent : colors.cyan} />
    </ScalePressable>
  );
}

/* --------------------------------------------------------------- StatusCard */

/** Empty / offline / loading surface with hazard dressing. */
export function StatusCard({ title, hint, icon = 'sad-outline' }: { title: string; hint: string; icon?: keyof typeof Ionicons.glyphMap }) {
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: 'rgba(0,229,255,0.3)',
        backgroundColor: 'rgba(18,16,28,0.8)',
        borderRadius: 8,
        overflow: 'hidden',
      }}>
      <HazardStripe height={6} style={{ opacity: 0.85 }} />
      <View style={{ padding: 20, alignItems: 'flex-start', gap: 8 }}>
        <Ionicons name={icon} size={26} color={colors.pink} />
        <Text
          style={{
            fontFamily: display,
            fontWeight: weight.black,
            fontSize: font.title,
            textTransform: 'uppercase',
            color: colors.text,
          }}>
          {title}
        </Text>
        <Text style={{ fontSize: 13, lineHeight: 19, color: colors.textDim }}>{hint}</Text>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------- FeatureCard */

/** Big pressable hero tile with sheen and hazard edge. */
export function FeatureCard({
  code,
  title,
  subtitle,
  onPress,
}: {
  code: string;
  title: string;
  subtitle: string;
  onPress?: () => void;
}) {
  return (
    <ScalePressable
      onPress={onPress}
      accessibilityRole="button"
      style={{
        width: 210,
        marginRight: 12,
        borderWidth: 1,
        borderColor: 'rgba(252,238,10,0.4)',
        backgroundColor: colors.surface,
        borderRadius: 8,
        overflow: 'hidden',
      }}>
      <View style={{ height: 76, backgroundColor: 'rgba(255,46,136,0.14)', justifyContent: 'flex-end', padding: 10 }}>
        <Text
          style={{
            fontFamily: display,
            fontWeight: weight.black,
            fontSize: 34,
            color: colors.accent,
            letterSpacing: 1,
          }}>
          {code}
        </Text>
        <SheenFX delay={Number(code) * 400} />
      </View>
      <View style={{ padding: 12, gap: 4 }}>
        <Text
          numberOfLines={1}
          style={{
            fontFamily: display,
            fontWeight: weight.bold,
            fontSize: font.body + 1,
            color: colors.text,
            textTransform: 'uppercase',
          }}>
          {title}
        </Text>
        <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textDim }}>
          {subtitle}
        </Text>
      </View>
      <HazardStripe height={5} />
    </ScalePressable>
  );
}

/* ------------------------------------------------------------ ScreenScaffold */

export function ScreenTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <View style={{ gap: 4, marginBottom: 18 }}>
      <Kicker>{kicker}</Kicker>
      <Text
        style={{
          fontFamily: display,
          fontWeight: weight.black,
          fontSize: font.hero,
          letterSpacing: 0.5,
          textTransform: 'uppercase',
          color: colors.text,
        }}>
        {title}
      </Text>
      <View style={{ width: 64, height: 3, backgroundColor: colors.accent, marginTop: 6 }} />
    </View>
  );
}

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  LayoutChangeEvent,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useSettings } from '@/settings/SettingsProvider';
import { colors, display, weight } from '@/theme';

/* ---------------------------------------------------------------- Equalizer */

function EqBar({ index, color, width, height }: { index: number; color: string; width: number; height: number }) {
  const level = useSharedValue(0.3);

  useEffect(() => {
    const peak = 0.45 + ((index * 37) % 45) / 100;
    const dur = 380 + ((index * 17) % 5) * 110;
    level.value = withDelay(
      index * 70,
      withRepeat(
        withSequence(
          withTiming(peak, { duration: dur, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: dur, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        true,
      ),
    );
  }, [index, level]);

  const style = useAnimatedStyle(() => ({ height: Math.max(3, level.value * height) }));

  return <Animated.View style={[{ width, backgroundColor: color, borderRadius: 1 }, style]} />;
}

export function Equalizer({
  bars = 5,
  color = colors.accent,
  width = 3,
  height = 18,
  gap = 3,
}: {
  bars?: number;
  color?: string;
  width?: number;
  height?: number;
  gap?: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {Array.from({ length: bars }, (_, i) => (
        <EqBar key={i} index={i} color={color} width={width} height={height} />
      ))}
    </View>
  );
}

/* --------------------------------------------------------------- PulseRings */

function PulseRing({ index, color, size }: { index: number; color: string; size: number }) {
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withDelay(
      index * 900,
      withRepeat(withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) }), -1, false),
    );
  }, [index, p]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 0.45 + p.value * 0.85 }],
    opacity: (1 - p.value) * 0.55,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1,
          borderColor: color,
        },
        style,
      ]}
    />
  );
}

export function PulseRings({ size = 220, color = colors.cyan, count = 3 }: { size?: number; color?: string; count?: number }) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: count }, (_, i) => (
        <PulseRing key={i} index={i} color={color} size={size} />
      ))}
    </View>
  );
}

/* --------------------------------------------------------------- GlitchTitle */

type GlitchTitleProps = {
  text: string;
  style?: StyleProp<TextStyle>;
  color?: string;
  /** Ghost amplitude in px. */
  shift?: number;
};

/**
 * Display text with two RGB ghosts (cyan / pink) that jitter in bursts.
 * The ghost layer is decorative: it never takes pointer events.
 */
export function GlitchTitle({ text, style, color = colors.text, shift = 2 }: GlitchTitleProps) {
  const { settings } = useSettings();
  const jx = useSharedValue(0);
  const jy = useSharedValue(0);
  const flick = useSharedValue(0);

  useEffect(() => {
    if (!settings.glitch) return;
    jx.value = withRepeat(
      withSequence(
        withTiming(-shift, { duration: 55 }),
        withTiming(shift, { duration: 55 }),
        withTiming(-shift * 0.6, { duration: 55 }),
        withTiming(0, { duration: 55 }),
        withTiming(0, { duration: 1600 }),
      ),
      -1,
      false,
    );
    jy.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 70 }),
        withTiming(-1, { duration: 70 }),
        withTiming(0, { duration: 70 }),
        withTiming(0, { duration: 1800 }),
      ),
      -1,
      false,
    );
    flick.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 45 }),
        withTiming(0.2, { duration: 45 }),
        withTiming(0.6, { duration: 45 }),
        withTiming(0, { duration: 45 }),
        withTiming(0, { duration: 1700 }),
      ),
      -1,
      false,
    );
  }, [flick, jx, jy, shift, settings.glitch]);

  const cyanStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: jx.value }, { translateY: jy.value }],
    opacity: flick.value,
  }));
  const pinkStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -jx.value }, { translateY: -jy.value }],
    opacity: flick.value * 0.85,
  }));

  if (!settings.glitch) {
    return (
      <Text style={[styles.glitchBase, style, { color }]}>
        {text}
      </Text>
    );
  }

  return (
    <View>
      <Text style={[styles.glitchBase, style, { color }]}>{text}</Text>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, styles.glitchLayer, cyanStyle]}>
        <Text style={[styles.glitchBase, style, { color: colors.cyan }]}>{text}</Text>
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, styles.glitchLayer, pinkStyle]}>
        <Text style={[styles.glitchBase, style, { color: colors.pink }]}>{text}</Text>
      </Animated.View>
    </View>
  );
}

/* --------------------------------------------------------------- BackdropFX */

/**
 * Fixed atmospheric layer: CRT banding, an inner vignette and a slow scan sweep.
 * Always pointer-events none — it sits under (or over) content decoratively.
 */
export function BackdropFX({ bands = 14 }: { bands?: number }) {
  const { settings } = useSettings();
  const sweep = useSharedValue(0);
  const [height, setHeight] = useState(900);

  useEffect(() => {
    if (!settings.scan) return;
    sweep.value = withRepeat(withTiming(1, { duration: 5200, easing: Easing.linear }), -1, false);
  }, [sweep, settings.scan]);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sweep.value * height }],
    opacity: 0.14,
  }));

  const onLayout = (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {settings.scan ? (
        <>
          <View style={StyleSheet.absoluteFill}>
            {Array.from({ length: bands }, (_, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  backgroundColor: i % 2 === 0 ? 'rgba(0,229,255,0.016)' : 'transparent',
                }}
              />
            ))}
          </View>
          <Animated.View
            style={[
              { position: 'absolute', left: 0, right: 0, top: 0, height: 2, backgroundColor: colors.cyan },
              sweepStyle,
            ]}
          />
        </>
      ) : null}
      <View style={[StyleSheet.absoluteFill, { borderWidth: 64, borderColor: 'rgba(7,6,11,0.6)' }]} />
    </View>
  );
}

/* ------------------------------------------------------------ ScalePressable */

type ScalePressableProps = PressableProps & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
};

/** Pressable that lands the press: quick 1px-equivalent squash, like a hard key. */
export function ScalePressable({
  children,
  style,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: ScalePressableProps) {
  const s = useSharedValue(1);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));

  return (
    <Pressable
      {...rest}
      onPressIn={(e) => {
        s.value = withTiming(scaleTo, { duration: 80, easing: Easing.out(Easing.quad) });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        s.value = withTiming(1, { duration: 150, easing: Easing.out(Easing.back(1.6)) });
        onPressOut?.(e);
      }}
      style={[style, animated] as StyleProp<ViewStyle>}>
      {children as React.ReactNode}
    </Pressable>
  );
}

/* -------------------------------------------------------------- HazardStripe */

/** Diagonal caution ticks — the Edgerunners yellow, cut into slices. */
export function HazardStripe({ height = 8, color = colors.accent, style }: { height?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ height, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' }, style]}>
      {Array.from({ length: 48 }, (_, i) => (
        <View
          key={i}
          style={{
            width: 6,
            height: height * 3,
            backgroundColor: color,
            transform: [{ rotate: '38deg' }],
            marginHorizontal: 8,
            opacity: 0.9,
          }}
        />
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ SheenFX */

/** A light band that sweeps across a card every few seconds. */
export function SheenFX({ duration = 3600, delay = 0 }: { duration?: number; delay?: number }) {
  const x = useSharedValue(-1.4);
  const [width, setWidth] = useState(320);

  useEffect(() => {
    x.value = withDelay(
      delay,
      withRepeat(withTiming(1.6, { duration, easing: Easing.inOut(Easing.quad) }), -1, false),
    );
  }, [delay, duration, x]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value * width }],
  }));

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View
        style={[
          {
            position: 'absolute',
            top: '-60%',
            bottom: '-60%',
            width: 64,
            backgroundColor: 'rgba(255,255,255,0.05)',
            transform: [{ rotate: '14deg' }],
          },
          style,
        ]}
      />
    </View>
  );
}

/* ----------------------------------------------------------------- ScanSweep */

/** Vertical scan line that runs down a panel — the HUD checking itself. */
export function ScanSweep({ color = colors.cyan, duration = 4200 }: { color?: string; duration?: number }) {
  const p = useSharedValue(0);
  const [height, setHeight] = useState(240);

  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [duration, p]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: p.value * (height - 2) }],
    opacity: 0.5,
  }));

  const onLayout = (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={onLayout} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: color }, style]} />
    </View>
  );
}

/* ------------------------------------------------------------- HeroGradient */

/** Dark-to-transparent ramp used to sink artwork into the page. */
export function HeroGradient({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={['transparent', 'rgba(7,6,11,0.55)', colors.bg]}
      locations={[0, 0.55, 1]}
      style={[StyleSheet.absoluteFill, style]}
    />
  );
}

const styles = StyleSheet.create({
  glitchBase: {
    fontFamily: display,
    fontWeight: weight.black,
    letterSpacing: 1,
  },
  glitchLayer: {
    justifyContent: 'center',
  },
});

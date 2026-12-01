import { Ionicons } from '@/components/Icon';
import { Link, useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, Equalizer, GlitchTitle, HazardStripe, HeroGradient, PulseRings } from '@/components/fx';
import { Chip, FeatureCard, Kicker, NeonButton, SectionTitle, TrackRow } from '@/components/ui';
import { featured, freshTracks, genres, mixes } from '@/data/catalog';
import { colors, display, font, weight } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();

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
            <Kicker color={colors.pink}>В ЭФИРЕ · 24/7 ПРЯМАЯ ТРАНСЛЯЦИЯ</Kicker>
          </View>

          {/* Hero */}
          <View
            style={{
              borderWidth: 1,
              borderColor: 'rgba(0,229,255,0.4)',
              backgroundColor: colors.surface,
              borderRadius: 10,
              overflow: 'hidden',
              marginBottom: 26,
            }}>
            <View style={{ height: 148, backgroundColor: 'rgba(0,229,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
              <PulseRings size={190} color={colors.cyan} />
              <PulseRings size={120} color={colors.pink} count={2} />
              <View style={{ position: 'absolute', bottom: 10, left: 12 }}>
                <Equalizer bars={7} height={26} />
              </View>
              <HeroGradient />
            </View>
            <View style={{ padding: 16, gap: 6 }}>
              <Kicker>{featured.tag}</Kicker>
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
                {featured.artist} · {featured.plays} прослушиваний
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <NeonButton label="Слушать" icon="play" onPress={() => router.push('/player')} style={{ flex: 1 }} />
                <NeonButton
                  label="В избранное"
                  icon="heart"
                  variant="ghost"
                  onPress={() => router.push('/library')}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
            <HazardStripe height={6} />
          </View>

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
            {genres.map((g, i) => (
              <Link key={g.id} href={{ pathname: '/search', params: { q: g.name } }} asChild>
                <Chip label={`${g.name} · ${i % 2 === 0 ? 'HOT' : 'NEW'}`} active={i === 0} />
              </Link>
            ))}
          </View>

          {/* Fresh tracks */}
          <SectionTitle>
            СВЕЖЕЕ
          </SectionTitle>
          <View style={{ marginBottom: 26 }}>
            {freshTracks.slice(0, 4).map((t, i) => (
              <TrackRow key={t.id} track={t} index={i} active={i === 0} />
            ))}
          </View>

          {/* Mixes */}
          <SectionTitle>ПОДБОРКИ</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 26 }}>
            {mixes.map((m) => (
              <FeatureCard key={m.id} code={m.code} title={m.title} subtitle={m.subtitle} onPress={() => router.push('/player')} />
            ))}
          </ScrollView>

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

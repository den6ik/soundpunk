import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, HazardStripe, ScalePressable } from '@/components/fx';
import { Chip, Kicker, ScreenTitle, SectionTitle, StatusCard, TrackRow } from '@/components/ui';
import type { Track } from '@/data/types';
import { useLibrary } from '@/library/LibraryProvider';
import { usePlayer } from '@/player/PlayerProvider';
import { colors, display, font, weight } from '@/theme';

type Tab = 'Избранное' | 'История' | 'Плейлисты';

const TABS: Tab[] = ['Избранное', 'История', 'Плейлисты'];

export default function LibraryScreen() {
  const [tab, setTab] = useState<Tab>('Избранное');
  const { favorites, history } = useLibrary();
  const { playTrack } = usePlayer();

  const minutes = Math.round(favorites.reduce((sum, t) => sum + t.durationSec, 0) / 60);
  const stats = [
    { n: String(favorites.length), l: 'ИЗБРАННОЕ' },
    { n: String(history.length), l: 'ИСТОРИЯ' },
    { n: `${minutes} мин`, l: 'В ИЗБРАННОМ' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <BackdropFX />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}>
          <ScreenTitle kicker="Личный архив" title="МОЯ МУЗЫКА" />

          {/* Stats strip */}
          <View
            style={{
              flexDirection: 'row',
              borderWidth: 1,
              borderColor: 'rgba(252,238,10,0.4)',
              backgroundColor: 'rgba(252,238,10,0.06)',
              borderRadius: 6,
              marginBottom: 18,
            }}>
            {stats.map((s, i) => (
              <View
                key={s.l}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderLeftWidth: i > 0 ? 1 : 0,
                  borderLeftColor: 'rgba(252,238,10,0.25)',
                }}>
                <Text style={{ fontFamily: display, fontWeight: weight.black, fontSize: font.title, color: colors.accent }}>
                  {s.n}
                </Text>
                <Kicker color={colors.textDim}>{s.l}</Kicker>
              </View>
            ))}
          </View>

          {/* Tabs */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 18 }}>
            {TABS.map((t) => (
              <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />
            ))}
          </View>

          {tab === 'Плейлисты' ? (
            <>
              <SectionTitle>ПЛЕЙЛИСТЫ</SectionTitle>
              <ScalePressable
                onPress={() => {
                  if (favorites.length) playTrack(favorites[0], favorites);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Плейлист Мне нравится, ${favorites.length} треков`}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  borderWidth: 1,
                  borderColor: 'rgba(0,229,255,0.16)',
                  backgroundColor: 'rgba(18,16,28,0.72)',
                  borderRadius: 6,
                  padding: 12,
                  marginBottom: 8,
                }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    backgroundColor: 'rgba(255,46,136,0.2)',
                    borderRadius: 4,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ fontFamily: display, fontWeight: weight.black, fontSize: 16, color: colors.accent }}>
                    {String(favorites.length).padStart(2, '0')}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: display, fontWeight: weight.bold, fontSize: font.body + 1, color: colors.text }}>
                    Мне нравится
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textDim, marginTop: 2 }}>
                    {favorites.length} треков · свои плейлисты появятся позже
                  </Text>
                </View>
                <HazardStripe height={4} style={{ width: 44, opacity: 0.7 }} />
              </ScalePressable>
            </>
          ) : (
            <>
              <SectionTitle>{tab.toUpperCase()}</SectionTitle>
              {(() => {
                const list: Track[] = tab === 'Избранное' ? favorites : history;
                if (!list.length) {
                  return (
                    <StatusCard
                      title={tab === 'Избранное' ? 'Пока пусто' : 'История пуста'}
                      hint={
                        tab === 'Избранное'
                          ? 'Нажмите сердечко на треке, чтобы добавить его сюда.'
                          : 'Сыгранные треки появятся здесь.'
                      }
                      icon={tab === 'Избранное' ? 'heart-outline' : 'time-outline'}
                    />
                  );
                }
                return list.map((t, i) => (
                  <TrackRow
                    key={t.id}
                    track={t}
                    index={i}
                    queue={list}
                    active={tab === 'Избранное' && i === 0}
                  />
                ));
              })()}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

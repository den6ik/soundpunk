import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackdropFX, HazardStripe } from '@/components/fx';
import { Chip, Kicker, NeonButton, ScreenTitle, SectionTitle, TrackRow } from '@/components/ui';
import { favoriteTracks, historyTracks, playlists } from '@/data/catalog';
import { colors, display, font, weight } from '@/theme';

type Tab = 'Избранное' | 'История' | 'Плейлисты';

const TABS: Tab[] = ['Избранное', 'История', 'Плейлисты'];

export default function LibraryScreen() {
  const [tab, setTab] = useState<Tab>('Избранное');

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
            {[
              { n: '128', l: 'ТРЕКОВ' },
              { n: '19', l: 'ПЛЕЙЛИСТОВ' },
              { n: '7 ч', l: 'ПРОСЛУШАНО' },
            ].map((s, i) => (
              <View key={s.l} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderLeftWidth: i > 0 ? 1 : 0, borderLeftColor: 'rgba(252,238,10,0.25)' }}>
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
              <SectionTitle action={<NeonButton label="Новый" icon="add" compact onPress={() => {}} />}>ПЛЕЙЛИСТЫ</SectionTitle>
              {playlists.map((p, i) => (
                <View
                  key={p.id}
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
                      backgroundColor: i % 2 === 0 ? 'rgba(255,46,136,0.2)' : 'rgba(0,229,255,0.16)',
                      borderRadius: 4,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Text style={{ fontFamily: display, fontWeight: weight.black, fontSize: 16, color: colors.accent }}>
                      {String(i + 1).padStart(2, '0')}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{ fontFamily: display, fontWeight: weight.bold, fontSize: font.body + 1, color: colors.text }}>
                      {p.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textDim, marginTop: 2 }}>{p.count}</Text>
                  </View>
                  <HazardStripe height={4} style={{ width: 44, opacity: 0.7 }} />
                </View>
              ))}
            </>
          ) : (
            <>
              <SectionTitle>{tab.toUpperCase()}</SectionTitle>
              {(tab === 'Избранное' ? favoriteTracks : historyTracks).map((t, i) => (
                <TrackRow key={t.id} track={t} index={i} active={tab === 'Избранное' && i === 0} />
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

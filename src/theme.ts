/**
 * Soundpunk design tokens — Cyberpunk Edgerunners.
 * Cyrillic-first UI: display font is Tektur (full ru coverage incl. ё «»…·№–—₽).
 * mono (Menlo) is latin/digits only by convention.
 */

export const colors = {
  bg: '#07060B',
  bgElevated: '#0C0B14',
  surface: '#12101C',
  line: 'rgba(0,229,255,0.25)',
  accent: '#FCEE0A',
  accentInk: '#07060B',
  cyan: '#00E5FF',
  pink: '#FF2E88',
  text: '#F2F1F7',
  textDim: '#8282A0',
  danger: '#FF3B3B',
  overlay: 'rgba(7,6,11,0.82)',
} as const;

export const font = {
  kicker: 11,
  body: 14,
  title: 22,
  hero: 34,
} as const;

export const display = 'Tektur';

export const weight = {
  regular: '400',
  bold: '700',
  black: '900',
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
} as const;

export const space = (n: number) => n * 4;

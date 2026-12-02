export type GenreLink = { id: string; label: string; query: string };
export type MixLink = { id: string; code: string; title: string; query: string; subtitle: string };

/**
 * SoundCloud не отдаёт жанровые чарты (только all-music), поэтому чипы
 * превращаются в обычный поисковый запрос.
 */
export const genreLinks: GenreLink[] = [
  { id: 'g1', label: 'Трэп', query: 'trap' },
  { id: 'g2', label: 'Синтвейв', query: 'synthwave' },
  { id: 'g3', label: 'Дарквейв', query: 'darkwave' },
  { id: 'g4', label: 'Драм-н-бейс', query: 'drum and bass' },
  { id: 'g5', label: 'Лоу-фай', query: 'lofi' },
  { id: 'g6', label: 'Хип-хоп', query: 'hip hop' },
];

export const mixLinks: MixLink[] = [
  { id: 'm1', code: '01', title: 'Ночной мегаполис', query: 'electronic', subtitle: 'Electronic' },
  { id: 'm2', code: '02', title: 'Красная зона', query: 'trap', subtitle: 'Trap' },
  { id: 'm3', code: '03', title: 'Тихий терминал', query: 'lofi', subtitle: 'Lo-Fi' },
  { id: 'm4', code: '04', title: 'Разгон 200+', query: 'drum and bass', subtitle: 'Drum & Bass' },
];

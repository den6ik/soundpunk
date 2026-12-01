export type GenreLink = { id: string; label: string; genre?: string; query?: string };
export type MixLink = { id: string; code: string; title: string; genre?: string; query?: string };

export const genreLinks: GenreLink[] = [
  { id: 'g1', label: 'Трэп', genre: 'Trap' },
  { id: 'g2', label: 'Синтвейв', query: 'synthwave' },
  { id: 'g3', label: 'Дарквейв', query: 'darkwave' },
  { id: 'g4', label: 'Драм-н-бейс', genre: 'Drum & Bass' },
  { id: 'g5', label: 'Лоу-фай', genre: 'Lo-Fi' },
  { id: 'g6', label: 'Хип-хоп', genre: 'Hip-Hop/Rap' },
];

export const mixLinks: MixLink[] = [
  { id: 'm1', code: '01', title: 'Ночной мегаполис', genre: 'Electronic' },
  { id: 'm2', code: '02', title: 'Красная зона', genre: 'Trap' },
  { id: 'm3', code: '03', title: 'Тихий терминал', genre: 'Lo-Fi' },
  { id: 'm4', code: '04', title: 'Разгон 200+', genre: 'Drum & Bass' },
];

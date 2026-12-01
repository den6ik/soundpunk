/** Static catalog for the design build. Russian UI copy, no em dashes (gate 19). */

export type Track = {
  id: string;
  title: string;
  artist: string;
  duration: string;
  plays: string;
  tag: string;
};

export type Genre = {
  id: string;
  name: string;
  count: string;
};

export type Mix = {
  id: string;
  code: string;
  title: string;
  subtitle: string;
};

export const featured: Track = {
  id: 't0',
  title: 'Нейро-радио 2077',
  artist: 'КиберКот & Лунный Пёс',
  duration: '3:04',
  plays: '1 204 556',
  tag: 'ТРЕК НЕДЕЛИ',
};

export const freshTracks: Track[] = [
  { id: 't1', title: 'Глитч на рассвете', artist: 'СинтВейв Банда', duration: '2:48', plays: '482 110', tag: 'СИНТВЕЙВ' },
  { id: 't2', title: 'Неоновый дождь', artist: 'Азимут 9', duration: '3:31', plays: '311 902', tag: 'ДАРКВЕЙВ' },
  { id: 't3', title: 'Прогулка по мегаполису', artist: 'Двойной Контур', duration: '4:12', plays: '276 043', tag: 'ЛОУ-ФАЙ' },
  { id: 't4', title: 'Красная зона', artist: 'Вольтаж', duration: '2:57', plays: '198 771', tag: 'ТРЭП' },
  { id: 't5', title: 'Сигнал из спальника', artist: 'Орбита 12', duration: '3:45', plays: '154 320', tag: 'ДРАМ-Н-БЕЙС' },
  { id: 't6', title: 'Последний терминал', artist: 'Чёрный Флуд', duration: '3:18', plays: '132 664', tag: 'ХИП-ХОП' },
];

export const genres: Genre[] = [
  { id: 'g1', name: 'Трэп', count: '248 треков' },
  { id: 'g2', name: 'Синтвейв', count: '186 треков' },
  { id: 'g3', name: 'Дарквейв', count: '94 трека' },
  { id: 'g4', name: 'Драм-н-бейс', count: '132 трека' },
  { id: 'g5', name: 'Лоу-фай', count: '301 трек' },
  { id: 'g6', name: 'Хип-хоп', count: '517 треков' },
];

export const mixes: Mix[] = [
  { id: 'm1', code: '01', title: 'Ночной мегаполис', subtitle: '42 трека · 2 ч 18 мин' },
  { id: 'm2', code: '02', title: 'Красная зона', subtitle: '36 треков · 1 ч 54 мин' },
  { id: 'm3', code: '03', title: 'Тихий терминал', subtitle: '28 треков · 1 ч 40 мин' },
  { id: 'm4', code: '04', title: 'Разгон 200+', subtitle: '51 трек · 2 ч 47 мин' },
];

export const historyTracks: Track[] = [
  { id: 'h1', title: 'Вечный ток', artist: 'Орбита 12', duration: '3:02', plays: '90 441', tag: 'ИСТОРИЯ' },
  { id: 'h2', title: 'Мраморный лес', artist: 'Азимут 9', duration: '2:39', plays: '77 210', tag: 'ИСТОРИЯ' },
  { id: 'h3', title: 'Кислотный закат', artist: 'Вольтаж', duration: '4:01', plays: '65 908', tag: 'ИСТОРИЯ' },
];

export const favoriteTracks: Track[] = [
  freshTracks[0],
  freshTracks[2],
  featured,
  freshTracks[4],
];

export const playlists = [
  { id: 'p1', name: 'Для дрона', count: '19 треков' },
  { id: 'p2', name: 'Утренний компилиум', count: '33 трека' },
  { id: 'p3', name: 'Зарядка неона', count: '12 треков' },
  { id: 'p4', name: 'Сборы в дорогу', count: '27 треков' },
];

export const searchPool: Track[] = [...freshTracks, featured, ...historyTracks];

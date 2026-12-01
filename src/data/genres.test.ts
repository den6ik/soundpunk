import test from 'node:test';
import assert from 'node:assert/strict';
import { genreLinks, mixLinks } from './genres.ts';

test('genre links map the six chips to audius queries', () => {
  assert.equal(genreLinks.length, 6);
  const by = Object.fromEntries(genreLinks.map((g) => [g.label, g]));
  assert.equal(by['Трэп'].genre, 'Trap');
  assert.equal(by['Драм-н-бейс'].genre, 'Drum & Bass');
  assert.equal(by['Лоу-фай'].genre, 'Lo-Fi');
  assert.equal(by['Хип-хоп'].genre, 'Hip-Hop/Rap');
  assert.equal(by['Синтвейв'].query, 'synthwave');
  assert.equal(by['Дарквейв'].query, 'darkwave');
});

test('mix links map to audius genres', () => {
  assert.equal(mixLinks.length, 4);
  const by = Object.fromEntries(mixLinks.map((m) => [m.title, m]));
  assert.equal(by['Ночной мегаполис'].genre, 'Electronic');
  assert.equal(by['Красная зона'].genre, 'Trap');
  assert.equal(by['Тихий терминал'].genre, 'Lo-Fi');
  assert.equal(by['Разгон 200+'].genre, 'Drum & Bass');
});

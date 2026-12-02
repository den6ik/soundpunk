import test from 'node:test';
import assert from 'node:assert/strict';

import { genreLinks, mixLinks } from './genres.ts';

test('genre links map the six chips to search queries', () => {
  assert.equal(genreLinks.length, 6);
  const by = Object.fromEntries(genreLinks.map((genre) => [genre.label, genre]));
  assert.equal(by['Трэп'].query, 'trap');
  assert.equal(by['Синтвейв'].query, 'synthwave');
  assert.equal(by['Дарквейв'].query, 'darkwave');
  assert.equal(by['Драм-н-бейс'].query, 'drum and bass');
  assert.equal(by['Лоу-фай'].query, 'lofi');
  assert.equal(by['Хип-хоп'].query, 'hip hop');
});

test('mix links map to search queries and display subtitles', () => {
  assert.equal(mixLinks.length, 4);
  const by = Object.fromEntries(mixLinks.map((mix) => [mix.title, mix]));
  assert.equal(by['Ночной мегаполис'].query, 'electronic');
  assert.equal(by['Красная зона'].query, 'trap');
  assert.equal(by['Тихий терминал'].query, 'lofi');
  assert.equal(by['Разгон 200+'].query, 'drum and bass');
  assert.equal(by['Тихий терминал'].subtitle, 'Lo-Fi');
});

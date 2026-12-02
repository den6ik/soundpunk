# SOUNDPUNK

Музыкальный плеер для Android и iOS на Expo / React Native. Каталог — публичный веб-каталог **SoundCloud**: тренды, поиск, жанровые подборки, избранное и история. Приложение не хранит музыку у себя — оно только стримит её из SoundCloud.

## Скачать APK

Готовый Android-APK: [cyberpunk.apk](https://github.com/den6ik/soundpunk/releases/download/v2.0.0/cyberpunk.apk) (99.8 MB, релиз [v2.0.0](https://github.com/den6ik/soundpunk/releases/tag/v2.0.0)). Подписан preview-ключом EAS — для внутреннего тестирования, не для Google Play.

## Возможности

- Тренды SoundCloud и живой поиск по трекам и артистам
- Жанровые чипы и подборки (трэп, синтвейв, дарквейв, drum & bass, lo-fi, хип-хоп)
- Плеер: очередь, перемотка, автопереход, свайпы, повторное разрешение протухших CDN-ссылок
- Фоновое воспроизведение, экран блокировки (в dev/production-сборке) и Live Activity на iOS
- Избранное и история локально (AsyncStorage), режим «только по Wi-Fi»
- Шеринг ссылки на трек, тактильная неоновая анимация, глитч-заголовки

## Стек

Expo SDK 58 · React Native 0.88 · TypeScript · expo-router · expo-audio · Reanimated · expo-image · expo-live-activity

## Быстрый старт

Нужны Node.js 20+ и npm.

```bash
npm install

# Получить публичный client_id веб-плеера SoundCloud и записать его в .env
npm run sc:client-id

npm start
```

Если скрипт не смог достать ключ, скопируйте `.env.example` в `.env` и впишите `EXPO_PUBLIC_SC_CLIENT_ID` вручную: откройте soundcloud.com → DevTools → Network → любой запрос к `api-v2.soundcloud.com` → скопируйте параметр `client_id`.

**Никогда не коммитьте `.env`** — ключ ротируется и блокируется. В репозитории лежит только пустой `.env.example`.

### Expo Go или dev-сборка

- **Expo Go** — быстрый запуск, работает каталог и воспроизведение. Локскрин-контролы и Live Activity недоступны: нативных модулей нет.
- **Dev-сборка** (`npx expo run:android` / `run:ios` или EAS) — полный набор, включая фон и локскрин.

## Команды

| Команда | Что делает |
| --- | --- |
| `npm start` | Запустить Metro / Expo |
| `npm run android` / `npm run ios` | Открыть на эмуляторе или устройстве |
| `npm run web` | Веб-предпросмотр интерфейса |
| `npm run sc:client-id` | Обновить `client_id` в `.env` |
| `npm run lint` | ESLint (expo lint) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Юнит-тесты (`node --test src`) |
| `npm run build:web` | Статический экспорт в `dist/` |

## Структура

```
src/
  app/            # экраны expo-router: главная, поиск, библиотека, плеер, настройки
  components/     # UI-кит и эффекты (fx)
  data/           # SoundCloud-клиент, типы, жанры, форматирование
  player/         # PlayerProvider: очередь, статус, ошибки, сеть
  library/        # избранное и история (AsyncStorage)
  settings/       # настройки приложения
  live-activity/  # iOS Live Activity
scripts/
  get-client-id.mjs  # добывает публичный client_id и пишет в .env
```

Вся интеграция с SoundCloud изолирована в `src/data/soundcloud.ts`. Экраны не знают о транспорте: чтобы заменить источник, достаточно переписать этот файл.

## Как работает воспроизведение

1. `getTrending()` / `searchTracks()` запрашивают каталог и маппят ответ в `Track`. CDN-ссылки в хранилище не попадают.
2. При нажатии на трек `resolveStreamUrl(id)` получает `/tracks/:id`, выбирает транскодинг (progressive MP3, иначе HLS) и обменивает его на подписанную ссылку.
3. Ссылка живёт минуты, поэтому кэшируется на 4 минуты. При ошибке плеера она инвалидируется и разрешается заново — один раз на трек.
4. HLS играет нативно на iOS (AVPlayer) и Android (ExoPlayer). Треки с `policy: SNIP` помечаются как 30-секундное превью.

Ошибки:

- **401/403** — `client_id` умер. Запустите `npm run sc:client-id` и перезапустите Metro с `-c`.
- **429** — слишком много запросов. Клиент сам ставит паузу на минуту.
- **Нет потока** — трек удалён или закрыт правообладателем; такие треки отфильтровываются ещё в каталоге.

## Сборка

EAS Build (профили в `eas.json`, owner и projectId уже прописаны в `app.json`):

```bash
npx eas-cli@latest build --platform android
npx eas-cli@latest build --platform ios
```

Локальная нативная сборка требует Android SDK / Xcode:

```bash
npx expo run:android
npx expo run:ios
```

Веб-экспорт (`npm run build:web`) собирает статический `dist/`, но это только предпросмотр интерфейса: SoundCloud не отдаёт CORS-заголовки для сторонних origin, а Chrome не играет HLS. Целевые платформы — Android и iOS.

## Тесты и качество

```bash
npm test
npm run typecheck
npm run lint
```

Юнит-тесты покрывают маппинг SoundCloud-ответов, выбор транскодинга, жанры, историю/хранилище, настройки и сетевую политику.

## Ограничения

- Нет официального API-ключа: `client_id` может протухнуть в любой момент.
- Нет плейлистов, загрузки и лайков на стороне SoundCloud — только чтение каталога.
- Часть треков доступна только как 30-секундный фрагмент (`SNIP`).
- Музыка принадлежит артистам и правообладателям; приложение не размещает аудио.

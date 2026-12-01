# Soundpunk — рабочие настройки, свайпы, Live Activity

Дата: 2026-12-01
Статус: на утверждении

## 1. Зачем

Сейчас настройки в `src/app/settings.tsx` — презентационные: переключатели меняют только локальный `useState`, тема и качество ни на что не влияют, «Лицензии» и «Очистить кэш» вообще без обработчиков. Плеер управляется только кнопками. Пользователь просит:

1. Полностью рабочие настройки.
2. Свайп вниз по обложке — свернуть плеер.
3. Свайп влево/вправо — следующий/предыдущий трек.
4. Системный Dynamic Island на устройствах, где он есть.

Пункт 4 меняет платформенное решение: **Dynamic Island — это iOS Live Activity (ActivityKit)**. В Expo Go её нет. Приложение переходит на **development build**.

## 2. Цели / не-цели

Цели:
- Каждый переключатель настроек реально влияет на поведение и сохраняется между запусками.
- Свайпы на обложке плеера работают и не ломают скролл.
- iOS: Live Activity показывает текущий трек; на iPhone с Dynamic Island — в острове, на остальных iOS — на локскрине.
- Android: медиа-уведомление/локскрин через `expo-audio` (острова там нет).
- Вернуться к фоновому воспроизведению (dev-build это позволяет).

Не-цели:
- Выбор темы (пользователь выбрал убрать).
- «Качество потока» и «Плавные переходы» — Audius/expo-audio их не поддерживают; убираем.
- Свои плейлисты, офлайн-кэш аудио, эквалайзер.
- Проверка iOS-сборки на этой машине (Windows, нет Xcode).

Анти-цели:
- Оставить хоть один переключатель, который только меняет `useState`.
- Показать «Dynamic Island» там, где его физически нет.
- Сломать текущее воспроизведение/очередь/историю.

## 3. Ограничения и факты

- `expo-live-activity` (software-mansion-labs) 0.4.2: `startActivity(state, config?, relevanceScore?) → id | undefined`, `updateActivity(id, state, relevanceScore?)`, `stopActivity(id, state, relevanceScore?)`. Требует iOS 16.2+, config-плагин `expo-live-activity`, `npx expo prebuild` и dev-build. На Android/старом iOS ничего не делает (`silentOnUnsupportedOS` глушит логи).
- `LiveActivityState`: `title`, `subtitle?`, `progressBar?` (`progress` | `elapsedTimer` | `date` | `currentStep`), `imageName?`, `dynamicIslandImageName?`, `smallImageName?`. `imageName` — ассет в бандле, не remote URL; обложку Audius в остров не пробрасываем.
- `expo-audio`: `setActiveForLockScreen(true, { title, artist, albumTitle, artworkUrl })` даёт локскрин/медиа-уведомление; `setAudioModeAsync({ shouldPlayInBackground: true, interruptionMode: 'doNotMix' })`.
- `expo-network` уже в зависимостях: `getNetworkStateAsync()` + `NetworkStateType`.
- `expo-image` умеет `Image.clearMemoryCache()` / `Image.clearDiskCache()`.
- `expo-constants` уже стоит: `Constants.expoConfig?.version`.
- `react-native-gesture-handler ~3.3` и `react-native-reanimated 4.7` уже стоят.
- Сборка iOS возможна только на macOS или через EAS Build; здесь (Windows) — нет. Android dev-build можно собрать локально/через EAS.

## 4. Рассмотренные подходы и выбор

### 4.1 Live Activity
- **`expo-live-activity` (выбрано).** Готовый config-плагин, простой JS API, поддерживает `start/update/stop`, iOS 16.2+. Минус: только iOS; на Android отдельный путь.
- Свой нативный модуль + widget extension. Максимальный контроль, но это отдельный iOS-проект, Swift, ActivityKit и плагин. Слишком дорого.
- Только `setActiveForLockScreen` без Live Activity. Проще, но Dynamic Island не будет. Отклонено, пользователь просил остров.

### 4.2 Настройки
- **Один `SettingsProvider` + AsyncStorage (выбрано).** Один источник истины, сохранение, чтение из `fx`/плеера/экранов.
- Локальный `useState` на экране. Уже есть и не сохраняется — это текущая проблема. Отклонено.
- Глобальный стор (Zustand/Redux). Новая зависимость ради четырёх флагов. Отклонено.

### 4.3 Свайпы
- **Pan-жест на обложке (выбрано).** Не конфликтует со скроллом списка, очевиден для пользователя.
- Pan на весь экран. Риск конфликта с `ScrollView`, сложнее пороги. Отклонено пользователем.

### 4.4 Тема
- Убрать выбор темы (выбрано пользователем). Оставляем текущую неоновую палитру.

### 4.5 Решения по вопросам builder-check
- **Сборка/проверка: только Android.** iOS Live Activity пишем кодом, но на этой машине не собираем и не проверяем (нет Apple-кредов/macOS). План заканчивается Android dev-build + ручной чеклист для iOS.
- **Системное уведомление: только play/pause/seek.** Остаёмся на одном `useAudioPlayer` + JS-очередь; `useAudioPlaylist` не вводим, next/prev из системы не делаем.
- **iOS локскрин:** вызываем `setActiveForLockScreen` и на iOS (play/pause/seek), плюс Live Activity. Две локскрин-поверхности принимаем.
- **Web/Expo Go:** `expo-live-activity` подключаем лениво (`require` в `try/catch`) и no-op вне iOS; UI должен открываться на web и в Expo Go.
- **Wi-Fi-only:** блокируем только `CELLULAR` и `NONE`; `WIFI`, `ETHERNET`, `VPN`, `OTHER`, `UNKNOWN` пропускаем. Проверка только в `loadAt`; смена сети в середине трека воспроизведение не рвёт.
- **Блокировка:** ставим плеер на паузу, трек в историю не пишем.
- **Свайп вправо:** всегда предыдущий трек (форс-вариант), кнопка prev сохраняет «перезапуск после 3 секунд».
- **Версия:** только `Constants.expoConfig?.version`; build-номер показываем, если он есть, без `expo-application`.

## 5. Дизайн

### 5.1 `SettingsProvider` — `src/settings/SettingsProvider.tsx`
- Тип:
  ```ts
  type Settings = { glitch: boolean; scan: boolean; wifiOnly: boolean; autoplay: boolean };
  ```
- Значения по умолчанию: `glitch: true`, `scan: true`, `wifiOnly: false`, `autoplay: true`.
- Ключ AsyncStorage: `soundpunk:settings:v1`.
- Загрузка при старте, сохранение при изменении; всё в `try/catch`. Как в `LibraryProvider`: если чтение упало — не затирать диск первым же `setItem`.
- API: `useSettings(): { settings: Settings; setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void }`.
- Провайдер ставится в корень **снаружи** `LibraryProvider`/`PlayerProvider` (плеер читает настройки).

### 5.2 Настройки — `src/app/settings.tsx`
Убираем:
- «Качество потока» и чипы Низкое/Высокое/LOSSLESS.
- «Плавные переходы» (кроссфейд).
- «Тема» и чипы Неон/Хазард/Нуар.

Оставляем/делаем рабочими:
- «Глитч-эффекты» — `settings.glitch`; `GlitchTitle` при `false` рисует обычный текст без RGB-призраков и дрожания.
- «Скан-линии» — `settings.scan`; `BackdropFX` при `false` не рисует полосы и бегущую линию (виньетка остаётся).
- «Только по Wi-Fi» — `settings.wifiOnly`; см. §5.4.
- «Автовоспроизведение» — `settings.autoplay`; при `false` трек по окончании ставится на паузу, следующий не включается.
- «Очистить кэш» — `ScalePressable`; `await Image.clearMemoryCache(); await Image.clearDiskCache();` затем `Alert.alert('Кэш очищен', 'Обложки и миниатюры удалены.')`. Подпись меняем на честную, без «124 МБ».
- «Лицензии» — `ScalePressable` → `router.push('/licenses')`.
- «Версия» — реальные `Constants.expoConfig?.version` и build-номер, без выдуманных «2.0.77 · 4511».

### 5.3 Экран лицензий — `src/app/licenses.tsx`
- Новый stack-экран (modal/card). Список: Expo, React Native, `expo-audio`, `expo-live-activity`, шрифт Tektur, каталог Audius. Для каждой строки — название, лицензия, ссылка (открывается через `expo-web-browser` или `Linking`). Кнопка «Назад».

### 5.4 Wi-Fi-only в плеере
- В `PlayerProvider.loadAt` перед `player.replace`:
  - если `settings.wifiOnly` и тип сети `CELLULAR` или `NONE` → `player.pause()`, `blocked: true`, `current/queue/index` обновляем (UI показывает трек), в историю не пишем, возвращаемся.
  - иначе `blocked: false` и обычное воспроизведение.
- `usePlayer()` получает `blocked: boolean` и `retry(): void` (повторная попытка текущего трека).
- Плеер при `blocked` показывает `StatusCard` «Нужен Wi-Fi» + «Повторить». Мини-плеер показывает паузу.
- Проверка асинхронная; `loadAt` становится `async`, вызовы не ждут (fire-and-forget). Защита от гонок: последний запрошенный трек побеждает (ref с request id или сравнение `current.id` после await).

### 5.5 Автовоспроизведение
- Эффект `didJustFinish` в `PlayerProvider`: если `settings.autoplay` → `next()`, иначе `player.pause()`.

### 5.6 Свайпы — `src/app/player.tsx`
- Обложку оборачиваем в `GestureDetector`.
- `Gesture.Pan().runOnJS(true).onEnd((e) => ...)`:
  - `|dx| > 60` и `|dx| > |dy|`: `dx < 0` → `next()`, иначе `previousTrack()` (форс-вариант, всегда меняет трек).
  - `dy > 60` и `|dy| > |dx|` → `router.back()` (свернуть; stack-анимация уже едет вниз).
- Порог 60 px; короткие движения игнорируются.
- Жест живёт только на обложке, скролл списка ниже не трогаем.
- Корень приложения оборачиваем в `GestureHandlerRootView` (если ещё не обёрнут), чтобы жесты работали на Android/iOS.

### 5.7 Live Activity и локскрин — `src/live-activity.ts`
- Обёртка над `expo-live-activity`:
  - `startOrUpdate(track, position, duration, isPlaying)`:
    - `Platform.OS !== 'ios'` → no-op.
    - state: `{ title: track.title, subtitle: isPlaying ? track.artist : `${track.artist} · пауза`, progressBar: { progress: duration > 0 ? Math.min(1, position / duration) : 0 } }`.
    - если id нет — `startActivity(state)`, иначе `updateActivity(id, state)`. Всё в `try/catch`.
  - `stop(track, position, duration)` → `stopActivity(id, state)`, сброс id.
  - id хранится в модуле (один плеер — одна активность).
- `PlayerProvider`:
  - при смене трека/play-pause/раз в секунду (тик `Math.floor(position)`) вызывает `startOrUpdate`.
  - при конце очереди (`next()` в конце) вызывает `stop`.
  - и на iOS, и на Android вызывает `player.setActiveForLockScreen(true, { title, artist, albumTitle: genre, artworkUrl: artwork })` при смене трека; при остановке — `setActiveForLockScreen(false)`. Системные next/prev не поддерживаем: только play/pause/seek.
- `expo-live-activity` подключается лениво (`require` в `try/catch`), чтобы web/Expo Go не падали на отсутствующем нативном модуле.
- Обложка в остров не передаётся: `imageName` — только бандл-ассет. Допустимо: иконка приложения/заглушка, если билдер решит; по умолчанию без картинки.

### 5.8 Фон и сборка
- `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })`.
- `app.json`:
  - `expo-audio` plugin: `enableBackgroundPlayback: true`.
  - plugins: добавить `["expo-live-activity", { "silentOnUnsupportedOS": true }]`.
- Зависимости: `expo-dev-client`, `expo-live-activity`.
- Сборка: `npx expo prebuild --clean`, затем Android dev-build (`eas build --profile development --platform android` или `npx expo run:android`). iOS-код Live Activity пишем, но не собираем и не проверяем здесь; для iOS — отдельный ручной чеклист на macOS/EAS с Apple-кредами.
- `ios/`/`android/` — генерируемые, руками не правим.

## 6. Что оставляем билдеру
- Точные пороги/анимация свайпа (лёгкий сдвиг обложки и возврат — по желанию).
- Внешний вид экрана лицензий.
- Текст ошибки «Нужен Wi-Fi».
- Точную частоту обновления Live Activity (раз в секунду достаточно).
- Формат build-номера в настройках.

## 7. Риски
- iOS Live Activity нельзя собрать/проверить на Windows; нужен EAS/Apple.
- `expo-live-activity` — сторонний модуль; API может отличаться от документации, проверить на сборке.
- Remote-обложка в Live Activity не поддерживается.
- Wi-Fi-only асинхронен: нужна защита от гонок при быстрых тапах.
- Свайп вниз на обложке может конфликтовать с вертикальным скроллом, если жест начнётся на обложке; это ожидаемо по выбору пользователя.

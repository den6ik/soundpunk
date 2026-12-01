#!/usr/bin/env node
/**
 * Достаёт публичный client_id веб-плеера SoundCloud и пишет его в .env.
 *
 * Официальная регистрация приложений в SoundCloud API закрыта с 2019 года,
 * поэтому используется client_id, который сам сайт soundcloud.com отдаёт браузеру.
 * Это нарушает ToS SoundCloud: годится для личного прототипа, не для магазинов.
 *
 * Запуск: npm run sc:client-id
 */
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ENV_PATH = path.join(ROOT, '.env');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const CLIENT_ID_PATTERNS = [
  /client_id\s*[:=]\s*["']([a-zA-Z0-9]{32})["']/,
  /clientId\s*[:=]\s*["']([a-zA-Z0-9]{32})["']/,
  /"client_id"\s*:\s*"([a-zA-Z0-9]{32})"/,
  /client_id=([a-zA-Z0-9]{32})/,
];

async function get(url, init = {}) {
  const res = await fetch(url, {
    ...init,
    headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9', ...(init.headers ?? {}) },
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res;
}

function findClientId(text) {
  for (const re of CLIENT_ID_PATTERNS) {
    const m = text.match(re);
    if (m) return m[1];
  }
  return null;
}

async function fromHtml() {
  const html = await (await get('https://soundcloud.com/')).text();

  const scripts = [...html.matchAll(/<script[^>]+src="(https:\/\/a-v2\.sndcdn\.com\/assets\/[^"]+\.js)"/g)].map(
    (m) => m[1],
  );

  // В самом HTML client_id тоже иногда лежит инлайном.
  const inline = findClientId(html);
  if (inline) return { id: inline, source: 'html' };

  // Гидрейшн-бандл обычно последний; проверяем с конца.
  for (const src of scripts.reverse().slice(0, 8)) {
    try {
      const body = await (await get(src)).text();
      const id = findClientId(body);
      if (id) return { id, source: src };
    } catch (err) {
      console.warn(`  пропуск ${path.basename(src)}: ${err.message}`);
    }
  }
  return null;
}

async function fromApiProbe() {
  // Иногда страница отдаёт только api-v2 URL без id — берём из захардкоженного
  // публичного эндпоинта плеера.
  const res = await fetch('https://api-v2.soundcloud.com/resolve?url=https://soundcloud.com/discover', {
    headers: { 'user-agent': UA },
    redirect: 'follow',
  });
  const text = await res.text();
  return findClientId(text);
}

async function upsertEnv(key, value) {
  let content = existsSync(ENV_PATH) ? await readFile(ENV_PATH, 'utf8') : '';
  const line = `${key}=${value}`;
  const re = new RegExp(`^${key}=.*$`, 'm');
  content = re.test(content) ? content.replace(re, line) : `${content.replace(/\s*$/, '')}\n${line}\n`;
  await writeFile(ENV_PATH, content, 'utf8');
}

async function main() {
  console.log('Ищу client_id на soundcloud.com…');
  let found = null;
  try {
    found = await fromHtml();
  } catch (err) {
    console.warn(`HTML-скрапинг не удался: ${err.message}`);
  }

  if (!found) {
    const id = await fromApiProbe().catch(() => null);
    if (id) found = { id, source: 'api probe' };
  }

  if (!found) {
    console.error(
      '\nНе нашёл client_id.\n' +
        'Ручной способ: открой soundcloud.com → DevTools → Network → любой запрос к api-v2.soundcloud.com →\n' +
        'скопируй значение параметра client_id и впиши в .env как EXPO_PUBLIC_SC_CLIENT_ID=<id>',
    );
    process.exit(1);
  }

  // Проверяем, что id живой.
  const probe = await fetch(
    `https://api-v2.soundcloud.com/search/tracks?q=lofi&limit=1&client_id=${found.id}`,
    { headers: { 'user-agent': UA } },
  );
  if (!probe.ok) {
    console.error(`client_id найден (${found.id.slice(0, 4)}…${found.id.slice(-4)}), но API ответил ${probe.status}.`);
    process.exit(2);
  }

  await upsertEnv('EXPO_PUBLIC_SC_CLIENT_ID', found.id);
  console.log(`OK: client_id ${found.id.slice(0, 4)}…${found.id.slice(-4)} (${found.source}) записан в .env`);
  console.log('Перезапусти Metro: npm run start -c');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

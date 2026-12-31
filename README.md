# Banana Front – Cloudflare Multiplayer

Сервер комнат на **Cloudflare Workers + Durable Objects**.  
Каждая комната — отдельный Durable Object (WebSocket). Игроки синхронизируют позиции, выстрелы и старт боя.

## Быстрый деплой

1. Установи [Node.js](https://nodejs.org/) и [Wrangler](https://developers.cloudflare.com/workers/wrangler/):

```bash
npm install -g wrangler
# или локально
cd cf-multiplayer
npm install
```

2. Войди в Cloudflare:

```bash
npx wrangler login
```

3. Задеплой:

```bash
npx wrangler deploy
```

После деплоя будет URL вида:

```
https://banana-front-mp.<твой-subdomain>.workers.dev
```

4. В игре в поле **«Сервер Cloudflare»** вставь этот URL (без `/` в конце).

## Как работает

| Путь | Назначение |
|------|------------|
| `GET /` | Проверка, что воркер жив |
| `GET /new` | Получить случайный код комнаты |
| `WS /room/КОД?team=0&name=Игрок` | Подключение игрока |

### Сообщения (JSON)

**Клиент → сервер**
- `{ t: "pos", x, y, z, yaw, hp, dead }` — позиция
- `{ t: "shot", fx, fy, fz, dx, dy, dz, len, dmg }` — выстрел
- `{ t: "start", city, map }` — хост начинает бой
- `{ t: "chat", text }` — чат
- `{ t: "ping", ts }` — пинг

**Сервер → клиент**
- `{ t: "welcome", id, host, players, ... }`
- `{ t: "join" / "leave", ... }`
- `{ t: "pos" / "shot" / "start" / "chat" }`

## Локальная разработка

```bash
npx wrangler dev
```

Откроется `http://localhost:8787`. В игре укажи `ws://localhost:8787` (браузер сам заменит на `wss`/`ws`).

## Примечания

- Durable Objects бесплатно дают достаточно для небольших комнат (до ~10–20 игроков).
- Для продакшена можно привязать свой домен в Cloudflare Dashboard.
- Код комнаты — любая строка 2–32 символа (A–Z, 0–9, `_`, `-`).

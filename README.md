# Banana Front — Multiplayer Server (Cloudflare)

WebSocket-сервер комнат для игры **«Банановый фронт»**.  
Работает на **Cloudflare Workers + Durable Objects**.

После деплоя получишь URL вида:
```text
https://banana-front-mp.твой-аккаунт.workers.dev
```
Его нужно вставить в поле **«Сервер Cloudflare»** в меню игры.

---

## Способ 1: Деплой через GitHub (рекомендуется)

Тебе не нужен компьютер с Node.js — всё через сайт.

### Шаг 1. Создай репозиторий на GitHub

1. Зайди на [github.com](https://github.com) → **New repository**
2. Название, например: `banana-front-mp`
3. Public или Private — на твой выбор
4. **Не** ставь галочки README / .gitignore (файлы уже есть)
5. Create repository

### Шаг 2. Залей эти файлы в репозиторий

В корне репозитория должны быть **ровно** такие файлы:

```text
banana-front-mp/
├── README.md
├── package.json
├── wrangler.toml
├── .gitignore
└── src/
    └── index.js
```

Как залить:

**Вариант A — через сайт GitHub**
1. В пустом репозитории нажми **uploading an existing file**
2. Перетащи папки/файлы: `package.json`, `wrangler.toml`, `src/index.js`, `README.md`, `.gitignore`
3. Commit changes

**Вариант B — через git (если есть терминал)**
```bash
git clone https://github.com/ТВОЙ_ЛОГИН/banana-front-mp.git
cd banana-front-mp
# скопируй сюда все файлы из этого проекта
git add .
git commit -m "Banana Front multiplayer server"
git push
```

### Шаг 3. Подключи репозиторий в Cloudflare

1. Открой [dash.cloudflare.com](https://dash.cloudflare.com)
2. Слева: **Workers & Pages** → **Create** → **Create Worker**  
   или **Workers & Pages** → **Overview** → **Create application**
3. Выбери **Import a repository** / **Connect to Git**
4. Авторизуй GitHub и выбери репозиторий `banana-front-mp`
5. Настройки:
   - **Project name**: `banana-front-mp` (или любое)
   - **Production branch**: `main` (или `master`)
   - Cloudflare сам подхватит `wrangler.toml`
6. **Save and Deploy**

Если спросит про **Durable Objects migration** — подтверди (в `wrangler.toml` уже есть `migrations`).

### Шаг 4. Возьми URL

После деплоя Cloudflare покажет адрес:
```text
https://banana-front-mp.XXXX.workers.dev
```

Скопируй его **без** `/` в конце.

### Шаг 5. В игре

1. Открой `banana_front.html`
2. В поле **Сервер Cloudflare** вставь URL
3. **Создать комнату** → появится код
4. Друг вводит тот же URL + код → **Присоединиться**
5. Хост выбирает город и жмёт **В бой**

---

## Способ 2: Деплой с компьютера (wrangler)

```bash
# 1. Клонируй репозиторий
git clone https://github.com/ТВОЙ_ЛОГИН/banana-front-mp.git
cd banana-front-mp

# 2. Установи зависимости
npm install

# 3. Войди в Cloudflare (откроется браузер)
npx wrangler login

# 4. Деплой
npx wrangler deploy
```

В конце терминал выведет URL воркера.

Локальный тест:
```bash
npx wrangler dev
# в игре укажи: http://localhost:8787
```

---

## Структура проекта

| Файл | Назначение |
|------|------------|
| `wrangler.toml` | Имя воркера, привязка Durable Object `ROOMS` |
| `src/index.js` | Worker + класс `GameRoom` (комнаты по WebSocket) |
| `package.json` | Скрипты `dev` / `deploy` |
| `.gitignore` | Игнор node_modules, .wrangler и логов |

### API

| Путь | Описание |
|------|----------|
| `GET /` | Проверка, что сервер жив |
| `GET /new` | Случайный код комнаты (JSON) |
| `WS /room/КОД?team=0&name=Игрок` | Подключение игрока |

Код комнаты: 2–32 символа (`A-Z`, `0-9`, `_`, `-`).

### Сообщения WebSocket (JSON)

**Клиент → сервер**
```json
{ "t": "pos", "x": 0, "y": 0, "z": 0, "yaw": 0, "hp": 100, "dead": 0 }
{ "t": "shot", "fx": 0, "fy": 1, "fz": 0, "dx": 0, "dy": 0, "dz": -1, "len": 40, "dmg": 20 }
{ "t": "start", "city": 0, "map": "city" }
{ "t": "chat", "text": "привет" }
{ "t": "ping", "ts": 123 }
```

**Сервер → клиент**
```json
{ "t": "welcome", "id": "...", "host": true, "players": [] }
{ "t": "join" / "leave", ... }
{ "t": "pos" / "shot" / "start" / "chat" }
```

---

## Важно

- Веб-загрузка файлов на dash.cloudflare.com **не подходит** (нужен Git или `wrangler deploy`).
- Durable Objects бесплатно хватает для небольших комнат (примерно до 10–20 игроков).
- Если поле сервера в игре **пустое** — используется P2P (PeerJS) без Cloudflare.

---

## Быстрая проверка после деплоя

Открой в браузере:
```text
https://ТВОЙ-ВОРКЕР.workers.dev/
```
Должно показать: `Banana Front Multiplayer OK`

Потом:
```text
https://ТВОЙ-ВОРКЕР.workers.dev/new
```
Должен вернуть JSON с кодом комнаты.

Готово — можно играть вдвоём.

---

# Все файлы проекта (единый README)

Ниже — полное содержимое каждого файла. Можно скопировать и создать структуру репозитория вручную.

---

## `.gitignore`

```gitignore
node_modules/
.wrangler/
.dev.vars
.DS_Store
*.log
dist/
```

---

## `package.json`

```json
{
  "name": "banana-front-mp",
  "version": "1.0.0",
  "private": true,
  "description": "Cloudflare Workers + Durable Objects multiplayer backend for Banana Front",
  "scripts": {
    "dev": "wrangler dev",
    "deploy": "wrangler deploy"
  },
  "devDependencies": {
    "wrangler": "^3.78.0"
  }
}
```

---

## `wrangler.toml`

```toml
name = "multiplervr"
main = "src/index.js"
compatibility_date = "2024-12-31"

[[durable_objects.bindings]]
name = "ROOMS"
class_name = "GameRoom"

[[migrations]]
tag = "v1"
new_classes = ["GameRoom"]
```

---

## `src/index.js`

```js
/**
 * Banana Front – Cloudflare Multiplayer
 * Worker + Durable Object rooms over WebSocket
 *
 * Deploy:  npx wrangler deploy
 * Then set the worker URL in the game (mp-server input).
 */

export class GameRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // id -> { ws, team, name }
    this.hostId = null;
    this.city = null;
    this.mapType = "city";
    this.started = false;
  }

  async fetch(request) {
    const url = new URL(request.url);

    // WebSocket upgrade
    if (request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      await this.handleSession(server, url);
      return new Response(null, { status: 101, webSocket: client });
    }

    // Simple status
    if (url.pathname === "/status") {
      return Response.json({
        players: this.sessions.size,
        started: this.started,
        city: this.city,
        map: this.mapType,
      });
    }

    return new Response("Banana Front Room – use WebSocket", { status: 200 });
  }

  async handleSession(ws, url) {
    ws.accept();
    const id = crypto.randomUUID().slice(0, 8);
    const team = url.searchParams.get("team") === "1" ? 1 : 0;
    const name = url.searchParams.get("name") || `Игрок-${id}`;

    this.sessions.set(id, { ws, team, name, lastPos: null });

    if (!this.hostId) this.hostId = id;

    // Welcome
    this.send(ws, {
      t: "welcome",
      id,
      host: this.hostId === id,
      players: this.listPlayers(),
      started: this.started,
      city: this.city,
      map: this.mapType,
    });

    this.broadcast({ t: "join", id, team, name, players: this.listPlayers() }, id);

    ws.addEventListener("message", (evt) => {
      let data;
      try {
        data = JSON.parse(evt.data);
      } catch {
        return;
      }
      this.onMessage(id, data);
    });

    ws.addEventListener("close", () => {
      this.sessions.delete(id);
      if (this.hostId === id) {
        // pass host to next player
        this.hostId = this.sessions.keys().next().value || null;
      }
      this.broadcast({ t: "leave", id, players: this.listPlayers() });
      if (this.sessions.size === 0) {
        this.started = false;
        this.city = null;
      }
    });
  }

  onMessage(id, data) {
    const session = this.sessions.get(id);
    if (!session) return;

    switch (data.t) {
      case "pos":
        session.lastPos = data;
        // relay to others (lightweight)
        this.broadcast(
          {
            t: "pos",
            id,
            x: data.x,
            y: data.y,
            z: data.z,
            yaw: data.yaw,
            hp: data.hp,
            dead: data.dead,
            team: session.team,
          },
          id
        );
        break;

      case "shot":
        this.broadcast(
          {
            t: "shot",
            id,
            fx: data.fx,
            fy: data.fy,
            fz: data.fz,
            dx: data.dx,
            dy: data.dy,
            dz: data.dz,
            len: data.len,
            dmg: data.dmg,
            team: session.team,
          },
          id
        );
        break;

      case "start":
        // only host can start
        if (id !== this.hostId) return;
        this.started = true;
        this.city = data.city ?? 0;
        this.mapType = data.map || "city";
        this.broadcast({
          t: "start",
          city: this.city,
          map: this.mapType,
          hostTeam: session.team,
        });
        break;

      case "chat":
        this.broadcast({ t: "chat", id, name: session.name, text: String(data.text || "").slice(0, 120) });
        break;

      case "ping":
        this.send(session.ws, { t: "pong", ts: data.ts });
        break;

      default:
        break;
    }
  }

  listPlayers() {
    return [...this.sessions.entries()].map(([id, s]) => ({
      id,
      team: s.team,
      name: s.name,
      host: id === this.hostId,
    }));
  }

  send(ws, obj) {
    try {
      ws.send(JSON.stringify(obj));
    } catch (_) {}
  }

  broadcast(obj, exceptId = null) {
    const msg = JSON.stringify(obj);
    for (const [id, s] of this.sessions) {
      if (id === exceptId) continue;
      try {
        s.ws.send(msg);
      } catch (_) {}
    }
  }
}

// ---------- Worker entry ----------
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // CORS for browser
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "*",
        },
      });
    }

    // Health
    if (url.pathname === "/" || url.pathname === "/health") {
      return new Response("Banana Front Multiplayer OK", {
        headers: { "Access-Control-Allow-Origin": "*" },
      });
    }

    // Room: /room/:code
    // WebSocket connects to /room/ABC123?team=0&name=Player
    const match = url.pathname.match(/^\/room\/([a-zA-Z0-9_-]{2,32})$/);
    if (match) {
      const roomCode = match[1].toUpperCase();
      const id = env.ROOMS.idFromName(roomCode);
      const stub = env.ROOMS.get(id);
      return stub.fetch(request);
    }

    // Create random room code helper
    if (url.pathname === "/new") {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      return Response.json(
        { code, url: `/room/${code}` },
        { headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    return new Response("Not found. Use /room/CODE for WebSocket", {
      status: 404,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  },
};
```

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

import { pilotStats, setupFor } from "./race/pilots.mjs";
import { defaultTrack, getTrack } from "./race/tracks.mjs";
import { createServer } from "node:http";
import { randomInt, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer, WebSocket } from "ws";
import { createAuthoritativeRace } from "./race/authoritative.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".wav": "audio/wav", ".png": "image/png", ".jpg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp",
  ".ico": "image/x-icon", ".svg": "image/svg+xml", ".map": "application/json",
  ".webmanifest": "application/manifest+json",
};
import { createLeaderboardApi } from "./server/api.mjs";
const leaderboard = createLeaderboardApi();
const server = createServer(async (request, response) => {
  if (request.url.startsWith("/api/")) return leaderboard(request, response, new URL(request.url, "http://localhost"));
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const requested = pathname === "/" ? "/index.html" : pathname;
    if (!/^\/(?:index\.html|classic\.html|main\.css|race\/[a-z.-]+|dist\/bundle\.js(?:\.map)?|images\/[\w./-]+)$/.test(requested) ||
      requested.split("/").some(part => part.startsWith("."))) {
      response.writeHead(404).end();
      return;
    }
    const file = resolve(root, "." + requested);
    const type = types[extname(file)];
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep) || !type) {
      response.writeHead(404).end();
      return;
    }
    const content = await readFile(file);
    response.writeHead(200, { "Content-Type": type, "Content-Length": content.length, "Cache-Control": "no-cache" });
    response.end(request.method === "HEAD" ? undefined : content);
  } catch {
    response.writeHead(404).end();
  }
});

const sockets = new WebSocketServer({ server, path: "/race-socket", maxPayload: 8192, perMessageDeflate: false });
const rooms = new Map();
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MAX_PLAYERS = 6;

function send(socket, message) {
  if (socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 128_000) {
    socket.send(typeof message === "string" ? message : JSON.stringify(message));
  }
}

function broadcast(room, message) {
  const payload = JSON.stringify(message);
  for (const player of room.players.values()) send(player.socket, payload);
}

function roster(room) {
  broadcast(room, {
    type: "roster", code: room.code, host: room.host, running: Boolean(room.race), track: room.track.id,
    players: Array.from(room.players.values(), ({ id, name, pilot, setup }) => ({ id, name, pilot, setup })),
  });
}

function leave(player) {
  const { room } = player;
  if (!room) return;
  player.room = null;
  room.players.delete(player.id);
  room.race?.remove(player.id);
  if (room.players.size === 0) {
    rooms.delete(room.code);
    return;
  }
  if (room.host === player.id) room.host = room.players.keys().next().value;
  if (!endIfFinished(room)) roster(room);
}

function endIfFinished(room) {
  if (!room.race?.finished()) return false;
  room.race = null;
  roster(room);
  return true;
}

function createRoom(track) {
  let code;
  do {
    code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join("");
  } while (rooms.has(code));
  const room = { code, players: new Map(), host: null, race: null, track };
  rooms.set(code, room);
  return room;
}

sockets.on("connection", socket => {
  const player = { id: randomUUID(), socket, room: null, alive: true };
  socket.on("error", () => socket.terminate());
  socket.on("pong", () => { player.alive = true; });
  socket.checkAlive = () => {
    if (!player.alive) return socket.terminate();
    player.alive = false;
    socket.ping();
  };
  socket.on("close", () => leave(player));

  socket.on("message", data => {
    let message;
    try { message = JSON.parse(data); } catch { return; }
    if (!message || typeof message !== "object") return;
    if (message.type === "ping") return send(socket, { type: "pong", serverTime: Date.now() });
    if (message.type === "leave") return leave(player);
    if (message.type === "create" || message.type === "join") {
      const existing = typeof message.code === "string" && rooms.get(message.code.toUpperCase());
      if (message.type === "join" && (!existing || existing.race || existing.players.size >= MAX_PLAYERS)) {
        const reason = !existing ? "Room code not found." : existing.race ? "That room is racing now." : "That room is full.";
        return send(socket, { type: "notice", text: reason });
      }
      if (existing && player.room === existing && message.type === "join") return;
      let track;
      if (message.type === "create") {
        track = message.track === undefined ? defaultTrack : getTrack(message.track);
        if (!track) return send(socket, { type: "notice", text: "Circuit not found." });
      }
      leave(player);
      const room = message.type === "create" ? createRoom(track) : existing;
      player.name = typeof message.name === "string" ? message.name.trim().slice(0, 16) || "Pilot" : "Pilot";
      player.pilot = Number.isInteger(message.pilot) && message.pilot >= 0 && message.pilot < pilotStats.length ? message.pilot : 0;
      player.setup = setupFor(player.pilot, message.setup);
      player.room = room;
      room.host ??= player.id;
      room.players.set(player.id, player);
      send(socket, { type: "joined", id: player.id });
      roster(room);
      return;
    }

    const { room } = player;
    if (!room) return;
    if (message.type === "start" && player.id === room.host && !room.race) {
      room.race = createAuthoritativeRace({
        id: randomUUID(), start: Date.now() + 3200, startAt: performance.now() + 3200,
        members: [...room.players.values()], course: room.track,
      });
      const { id, start, grid } = room.race;
      broadcast(room, { type: "start", id, start, grid, track: room.track.id });
      broadcast(room, room.race.snapshot());
      roster(room);
      return;
    }
    if (room.race && message.type === "inputs" && room.race.id === message.race) {
      room.race.receive(player.id, message.frames);
    }
  });
});

const racePump = setInterval(() => {
  const now = performance.now();
  for (const room of rooms.values()) {
    if (!room.race) continue;
    const snapshot = room.race.advance(now);
    if (snapshot) broadcast(room, snapshot);
    endIfFinished(room);
  }
}, 8);
racePump.unref();

const heartbeat = setInterval(() => {
  for (const socket of sockets.clients) socket.checkAlive();
}, 25_000);
heartbeat.unref();

const port = Number(process.env.PORT ?? 8000);
const host = process.env.HOST ?? "127.0.0.1";
server.listen(port, host, () => console.log("Space racing listening on http://" + host + ":" + server.address().port + "/"));

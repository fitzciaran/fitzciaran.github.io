import { Worker } from "node:worker_threads";
import { createHash } from "node:crypto";
import { getTrack } from "../race/tracks.mjs";

export function createLeaderboardApi() {
  let worker;
  let sequence = 0;
  const pending = new Map();
  const limits = new Map();
  setInterval(() => limits.clear(), 60000).unref();

  function dispatch(message) {
    if (!worker) {
      worker = new Worker(new URL("./leaderboard.mjs", import.meta.url), {
        execArgv: process.allowedNodeEnvironmentFlags.has("--experimental-sqlite") ? ["--experimental-sqlite"] : [],
        workerData: process.env.LEADERBOARD_DB || ".slipstream/records.sqlite",
      });
      worker.on("message", ({ id, data }) => {
        pending.get(id)?.(data);
        pending.delete(id);
      });
      worker.on("error", error => console.error("Leaderboard unavailable", error));
      worker.on("exit", () => {
        worker = undefined;
        for (const resolve of pending.values()) resolve({ error: "Leaderboard unavailable." });
        pending.clear();
      });
    }
    return new Promise(resolve => {
      const id = ++sequence;
      pending.set(id, resolve);
      worker.postMessage({ ...message, id });
    });
  }

  return async function api(request, response, url) {
    response.setHeader("Content-Type", "application/json");
    response.setHeader("Cache-Control", "no-store");
    const send = (status, data) => response.writeHead(status).end(JSON.stringify(data));
    if (process.env.GAME_ORIGIN && request.headers.origin === process.env.GAME_ORIGIN) {
      response.setHeader("Access-Control-Allow-Origin", process.env.GAME_ORIGIN);
      response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
      response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      response.setHeader("Vary", "Origin");
    }
    if (request.method === "OPTIONS") return response.writeHead(204).end();
    const token = request.headers.authorization?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
    const owner = token ? createHash("sha256").update(token).digest("hex") : null;
    const track = url.searchParams.get("track") || "overall";
    const page = Number(url.searchParams.get("page") || 0);
    const player = Number(url.searchParams.get("player"));
    try {
      let message;
      if (request.method === "GET" && url.pathname === "/api/board" && Number.isSafeInteger(page) && page >= 0 && page <= 100000) {
        message = { action: "board", track, owner, page };
      } else if (request.method === "GET" && url.pathname === "/api/ghost" && getTrack(track) && Number.isSafeInteger(player)) {
        message = { action: "ghost", track, player };
      } else if (request.method === "POST" && ["/api/runs", "/api/pilots"].includes(url.pathname)) {
        if (!owner) return send(401, { error: "Missing pilot key." });
        if (request.headers["content-type"] !== "application/json") return send(415, { error: "Expected JSON." });
        const ip = request.socket.remoteAddress;
        const count = (limits.get(ip) ?? 0) + 1;
        limits.set(ip, count);
        if (count > 40) return send(429, { error: "Too many submissions. Try again in a minute." });
        const chunks = [];
        let size = 0;
        for await (const chunk of request) {
          size += chunk.length;
          if (size > 600000) return send(413, { error: "Replay too large." });
          chunks.push(chunk);
        }
        const run = JSON.parse(Buffer.concat(chunks).toString());
        const register = url.pathname === "/api/pilots";
        if (!run || (!register && !getTrack(run.track))) return send(400, { error: "Unknown circuit." });
        message = { action: register ? "register" : "publish", owner, run };
      } else return send(404, { error: "Unknown leaderboard request." });
      if (pending.size >= 32) return send(503, { error: "Leaderboard busy. Try again." });
      const data = await dispatch(message);
      return send(data.error ? 400 : 200, data);
    } catch {
      return send(400, { error: "Invalid leaderboard request." });
    }
  };
}

import { parentPort, workerData } from "node:worker_threads";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { tracks, getTrack } from "../race/tracks.mjs";
import { verifyRun } from "./verify.mjs";

mkdirSync(dirname(workerData), { recursive: true });
const db = new DatabaseSync(workerData);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS pilots (
    id INTEGER PRIMARY KEY, owner TEXT UNIQUE NOT NULL, name TEXT UNIQUE COLLATE NOCASE NOT NULL
  );
  CREATE TABLE IF NOT EXISTS runs (
    player INTEGER REFERENCES pilots(id), track TEXT NOT NULL, ms INTEGER NOT NULL,
    pilot INTEGER NOT NULL, ghost TEXT NOT NULL, PRIMARY KEY(player, track)
  );
  CREATE INDEX IF NOT EXISTS fastest ON runs(track, ms);
`);

const active = tracks.map(() => "?").join(",");
const ids = tracks.map(t => t.id);
function board(track, owner, page = 0) {
  const overall = track === "overall";
  if (!overall && !getTrack(track)) return { error: "Unknown circuit" };
  const query = overall
    ? `SELECT player, SUM(ms) ms, NULL pilot FROM runs WHERE track IN (${active})
        GROUP BY player HAVING COUNT(*) = ${ids.length}`
    : "SELECT player, ms, pilot FROM runs WHERE track = ?";
  const args = overall ? ids : [track];
  const ranked = `WITH ranked AS (
    SELECT player, name, ms, pilot, rank() OVER (ORDER BY ms) place, count(*) OVER () total
    FROM (${query}) JOIN pilots ON id = player
  ) SELECT * FROM ranked`;
  const size = 25;
  const rows = db.prepare(ranked + " ORDER BY ms, player LIMIT ? OFFSET ?").all(...args, size, size * page);
  const me = owner ? db.prepare(ranked + " WHERE player = (SELECT id FROM pilots WHERE owner = ?)").get(...args, owner) : null;
  const ahead = me?.place > 1 ? db.prepare(ranked +
    " WHERE ms < ? ORDER BY ms DESC, player LIMIT 1").get(...args, me.ms) : null;
  // Read equipment only for the visible results, after ranking.
  const details = db.prepare("SELECT track, ms, pilot, json_extract(ghost, '$.setup') setup FROM runs WHERE player=? AND " +
    (overall ? "track IN (" + active + ")" : "track=?"));
  for (const row of overall ? rows : [...rows, me, ahead]) {
    if (!row) continue;
    const runs = details.all(row.player, ...args);
    for (const run of runs) run.setup = JSON.parse(run.setup);
    if (overall) row.runs = runs;
    else row.setup = runs[0].setup;
  }
  return { rows, me, ahead, page, size, total: rows[0]?.total ?? me?.total ?? 0 };
}

function publish(owner, run, register) {
  const name = typeof run.name === "string" ? run.name.trim().replace(/ +/g, " ") : "";
  if (!owner || !/^[a-z0-9][a-z0-9 _.\-]{0,15}$/i.test(name)) return { error: "Use 1–16 letters or numbers, starting with a letter or number." };
  if (register) {
    db.prepare("INSERT OR IGNORE INTO pilots(owner,name) VALUES (?,?)").run(owner, name);
    const me = db.prepare("SELECT id, name FROM pilots WHERE owner=?").get(owner);
    return me ? { me } : { error: "Name already taken. Choose another callsign." };
  }
  const verified = verifyRun(run);
  if (!verified) return { error: "Run could not be verified. Race again to submit a fresh time." };
  const { track, pilot } = run;
  const { ms, ghost } = verified;
  db.exec("BEGIN IMMEDIATE");
  let improved;
  try {
    db.prepare("INSERT OR IGNORE INTO pilots(owner,name) VALUES (?,?)").run(owner, name);
    const player = db.prepare("SELECT id FROM pilots WHERE owner=?").get(owner);
    if (!player) {
      db.exec("ROLLBACK");
      return { error: "Name already taken. Choose another callsign." };
    }
    improved = db.prepare(`INSERT INTO runs(player,track,ms,pilot,ghost) VALUES (?,?,?,?,?)
      ON CONFLICT(player,track) DO UPDATE SET ms=excluded.ms,pilot=excluded.pilot,ghost=excluded.ghost
      WHERE excluded.ms < runs.ms`).run(player.id, track, ms, pilot, JSON.stringify(ghost)).changes > 0;
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return { improved, me: board(track, owner).me, overall: board("overall", owner).me };
}

function handle({ action, owner, track, page, player, run }) {
  if (action === "board") {
    const profile = owner && db.prepare(`SELECT id, name FROM pilots WHERE owner=?`).get(owner);
    if (profile) {
      profile.completed = db.prepare("SELECT track FROM runs WHERE player=? AND track IN (" + active + ")")
        .all(profile.id, ...ids).map(r => r.track);
      profile.finished = profile.completed.length;
    }
    return { ...board(track, owner, page), profile };
  }
  if (action === "ghost") {
    const row = db.prepare("SELECT ghost, name FROM runs JOIN pilots ON id=player WHERE player=? AND track=?").get(player, track);
    return row ? { name: row.name, ghost: JSON.parse(row.ghost) } : { error: "Ghost unavailable. Refresh standings." };
  }
  return publish(owner, run, action === "register");
}

parentPort.on("message", message => {
  try {
    parentPort.postMessage({ id: message.id, data: handle(message) });
  } catch (error) {
    console.error("Leaderboard storage error", error);
    parentPort.postMessage({ id: message.id, data: { error: "Leaderboard temporarily unavailable." } });
  }
});

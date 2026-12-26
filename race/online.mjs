import { tracks, getTrack } from "./tracks.mjs";
import { displayMilliseconds } from "./timing.mjs";
import { setupLabel } from "./equipment.mjs";

const configuredOrigin = document.querySelector('meta[name="leaderboard-origin"]').content;
const origin = configuredOrigin || location.origin;
const offline = "Online standings unavailable. Check your connection or play on a Slipstream server.";

export function createOnlineBoards(el, preferences, raceRival, raceCourse, availableTracks) {
  if (!configuredOrigin && location.hostname.endsWith(".github.io")) {
    el("open-online").hidden = true;
    return { open() {}, finish() {}, clear() {} };
  }
  const panel = el("online");
  const picker = el("online-track");
  const status = el("online-status");
  const list = el("online-list");
  const result = el("online-result");
  const name = el("online-name");
  const submit = el("publish-run");
  const play = el("online-race");
  let key = preferences("slipstream-online-key");
  let alias = preferences("slipstream-online-name");
  let enabled = !!(key && alias && preferences("slipstream-sharing") === "on");
  let pending;
  let page = 0;
  let requestId = 0;
  let busy = false;

  async function request(path, run) {
    const headers = {};
    if (key) headers.Authorization = "Bearer " + key;
    if (run) headers["Content-Type"] = "application/json";
    let data;
    try {
      const response = await fetch(new URL("/api/" + path, origin), {
        headers, method: run ? "POST" : "GET", body: run && JSON.stringify(run),
        signal: AbortSignal.timeout(15000), redirect: "error",
      });
      data = await response.json();
      if (!response.ok && !data.error) throw Error();
    } catch { throw Error(offline); }
    if (data.error) throw Error(data.error);
    return data;
  }

  function sharingForm() {
    el("publish-form").hidden = enabled && !pending;
    el("stop-sharing").hidden = !enabled;
    name.readOnly = !!alias;
    if (alias) name.value = alias;
    submit.disabled = busy;
    el("stop-sharing").disabled = busy;
    submit.textContent = busy ? "Verifying…" : pending ? enabled ? "Retry upload" : "Publish time & enable sharing" : "Enable sharing";
  }

  async function publish(run) {
    result.textContent = "Verifying online time…";
    try {
      const data = await request("runs", { ...run, name: alias });
      alias = data.me.name;
      preferences("slipstream-online-name", alias);
      if (pending === run) {
        pending = null;
        result.textContent = "Online #" + data.me.place + " · " + displayMilliseconds(data.me.ms) +
          (data.overall ? " · Overall #" + data.overall.place : "") + " →";
      }
    } catch (error) {
      if (pending === run) {
        result.textContent = "Time saved locally · Retry online →";
        if (!preferences("slipstream-online-name")) {
          alias = null;
          enabled = false;
        }
      }
      throw error;
    }
  }

  function finish(run, course, time) {
    pending = run;
    result.hidden = !run;
    if (!run) return;
    result.textContent = "Publish " + displayMilliseconds(Math.floor(time * 1000)) + " · Online leaderboard →";
    result.onclick = () => open(course.id);
    if (!enabled) return;
    busy = true;
    publish(run).then(() => {
      if (panel.open) load();
    }).catch(error => {
      if (panel.open) status.textContent = error.message;
    }).finally(() => { busy = false; sharingForm(); });
  }

  el("publish-form").onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    const callsign = name.value.trim();
    if (!/^[a-z0-9][a-z0-9 _.\-]{0,15}$/i.test(callsign)) {
      status.textContent = "Start with a letter or number. Use letters A–Z, numbers, spaces, dots, underscores or dashes.";
      name.focus();
      return;
    }
    if (!key) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
      preferences("slipstream-online-key", key);
    }
    if (preferences("slipstream-online-key") !== key) {
      status.textContent = "Allow site storage to keep your pilot key before sharing.";
      return;
    }
    alias = callsign;
    busy = true;
    sharingForm();
    try {
      if (pending) await publish(pending);
      else alias = (await request("pilots", { name: alias })).me.name;
      enabled = true;
      preferences("slipstream-sharing", "on");
      preferences("slipstream-online-name", alias);
      await load();
    } catch (error) {
      alias = preferences("slipstream-online-name");
      status.textContent = error.message;
      status.scrollIntoView({ block: "nearest" });
    } finally {
      busy = false;
      sharingForm();
    }
  };
  el("stop-sharing").onclick = () => {
    enabled = false;
    preferences("slipstream-sharing", "off");
    sharingForm();
    status.textContent = "Future races stay local. Published times remain online.";
  };

  async function chase(course, player) {
    const id = ++requestId;
    status.textContent = "Loading ghost…";
    try {
      const { name, ghost } = await request("ghost?track=" + course.id + "&player=" + player);
      if (id !== requestId || !panel.open) return;
      panel.close();
      raceRival(course, { name, ms: ghost.finishMs, ghost });
    } catch (error) {
      if (id === requestId) status.textContent = error.message;
    }
  }

  function addRow(row, course, mine) {
    const button = document.createElement("button");
    button.className = "online-entry";
    button.classList.toggle("mine", mine);
    const values = ["#" + row.place, row.name + (mine ? " · You" : ""), displayMilliseconds(row.ms), course ? "Race ›" : "Tracks ›"];
    for (const value of values) {
      const span = document.createElement("span");
      span.textContent = value;
      button.append(span);
    }
    if (course) {
      const detail = document.createElement("small");
      detail.className = "online-setup";
      detail.textContent = setupLabel(row);
      button.children[1].append(detail);
    }
    button.onclick = () => {
      if (course) return chase(course, row.player);
      list.replaceChildren();
      el("online-pages").hidden = true;
      el("online-caption").textContent = row.name + " · Choose a ghost to race";
      for (const track of tracks) {
        const option = document.createElement("button");
        const run = row.runs?.find(entry => entry.track === track.id);
        option.textContent = track.name + (run ? " · " + displayMilliseconds(run.ms) + " · " + setupLabel(run) : "") + " →";
        option.onclick = () => chase(track, row.player);
        list.append(option);
      }
      panel.oncancel = event => {
        event.preventDefault();
        play.click();
      };
      list.firstElementChild?.focus();
      play.textContent = "Back to overall";
      play.onclick = () => { picker.focus(); load(); };
    };
    list.append(button);
  }

  async function load() {
    panel.oncancel = null;
    const id = ++requestId;
    const course = getTrack(picker.value);
    status.textContent = "Loading standings…";
    list.replaceChildren();
    el("online-pages").hidden = true;
    el("online-me").hidden = true;
    el("online-caption").textContent = course ? "Three laps · Select a time to race its ghost" :
      "Sum of your best times on all " + tracks.length + " original circuits. Select a player to race their ghosts.";
    play.hidden = true;
    try {
      const { rows, me, ahead, profile, total, size } = await request("board?track=" + picker.value + "&page=" + page);
      if (id !== requestId) return;
      status.textContent = total ? "" : course ? "No times yet. Set the first one!" : "No pilots have finished every circuit yet.";
      if (profile) {
        el("online-me").hidden = false;
        el("online-me").textContent = profile.name + "  ·  " + (me ? "#" + me.place + " of " + total +
          "  ·  " + displayMilliseconds(me.ms) : course ? "No time yet" : profile.finished + " / " + tracks.length + " circuits");
      }
      if (ahead) {
        const gain = ((me.ms - ahead.ms) / 1000).toFixed(3);
        el("online-me").append(" · " + gain + " s to #" + ahead.place);
      }
      for (const row of rows) addRow(row, course, row.player === profile?.id);
      list.scrollTop = 0;
      el("online-pages").hidden = total <= size;
      el("online-prev").disabled = page === 0;
      el("online-next").disabled = (page + 1) * size >= total;
      el("online-page").textContent = page + 1 + " / " + Math.ceil(total / size);
      const target = course ?? tracks.find(t => !profile?.completed.includes(t.id)) ?? tracks[0];
      play.hidden = false;
      if (course && ahead) {
        play.textContent = "Chase #" + ahead.place + " · " + ahead.name;
        play.onclick = () => chase(course, ahead.player);
      } else {
        play.textContent = "Race " + target.name;
        play.onclick = () => { panel.close(); raceCourse(target); };
      }
    } catch (error) {
      if (id === requestId) status.textContent = error.message;
    }
  }

  picker.onchange = () => { page = 0; load(); };
  el("refresh-board").onclick = () => load();
  el("online-prev").onclick = () => { page--; load(); };
  el("online-next").onclick = () => { page++; load(); };
  panel.onclose = () => { requestId++; };

  function open(track) {
    picker.replaceChildren(new Option("Overall standings", "overall"),
      ...availableTracks().map(t => new Option(t.name, t.id)));
    picker.value = track;
    page = 0;
    sharingForm();
    panel.showModal();
    panel.scrollTop = 0;
    load();
  }
  return { open, finish, clear: () => { pending = null; } };
}

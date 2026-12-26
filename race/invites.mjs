import { pilotStats, setupFor } from "./pilots.mjs";
import { getTrack } from "./tracks.mjs";

export function readInvite(href) {
  const { searchParams } = new URL(href);
  const code = searchParams.get("room")?.toUpperCase();
  if (code && /^[A-HJ-NP-Z2-9]{5}$/.test(code)) return { code };
  const course = getTrack(searchParams.get("track"));
  const time = searchParams.get("time");
  const pilot = searchParams.get("pilot");
  if (course && /^\d+$/.test(time ?? "") && /^[0-9]$/.test(pilot ?? "") &&
      Number.isSafeInteger(Number(time)) && Number(time) > 0 && pilotStats[Number(pilot)]) {
    const [hull, engine, core] = (searchParams.get("setup") ?? "").split("-").map(Number);
    return { course, targetMs: Number(time), pilot: Number(pilot),
      ...(searchParams.has("setup") && { setup: setupFor(Number(pilot), { hull, engine, core }) }) };
  }
  return null;
}

export function inviteLink(href, invite) {
  const url = new URL(href);
  url.search = "";
  url.hash = "";
  url.search = new URLSearchParams(invite.code ? { room: invite.code } :
    { track: invite.course.id, time: invite.targetMs, pilot: invite.pilot,
      ...(invite.setup && { setup: [invite.setup.hull, invite.setup.engine, invite.setup.core].join("-") }) });
  return url.href;
}

import { createArcadeRace } from "./arcade.mjs";
import { demoReel } from "./demo.mjs";
import { pilots, drawPortrait, drawSpeakingPortrait } from "./portraits.mjs";
import { hullNames } from "./hulls.mjs";

export const IDLE_MS = 25000;

export function createAttract(el, renderer, selectedTrack, reduced, availableTracks, audio) {
  const panel = el("exhibition");
  const strip = el("demo-strip");
  const face = el("demo-face");
  const title = el("title-screen");
  const names = pilots.map(p => p.name);
  let idleSince = performance.now();
  let requested = false;
  let sceneStart, session, previousFocus, reel, scene, line;
  let index = 0;
  let suppressClick = false;
  const held = new Set();

  function stop() {
    idleSince = performance.now();
    if (!session) return;
    session = null;
    audio.setScene("menu");
    panel.hidden = true;
    title.inert = false;
    title.style.visibility = "";
    renderer.setTrack(selectedTrack());
    renderer.snap();
    previousFocus?.focus({ preventScroll: true });
  }

  function input(event) {
    idleSince = performance.now();
    if (event.type === "pointermove") return;
    if (event.type === "keyup" && !held.has(event.code)) return;
    if (event.type === "pointerdown" || event.type === "keydown") suppressClick = false;
    const swallowed = event.type === "click" && suppressClick;
    if (event.type === "click") suppressClick = false;
    if (!session && !swallowed && !held.has(event.code)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.type === "keydown") held.add(event.code);
    if (event.type === "keyup") held.delete(event.code);
    if (event.type === "pointerdown") suppressClick = true;
    stop();
  }
  for (const type of ["keydown", "keyup", "pointerdown", "pointermove", "click", "wheel"]) {
    window.addEventListener(type, input, { capture: true, passive: false });
  }
  window.addEventListener("blur", () => { held.clear(); stop(); });
  document.addEventListener("visibilitychange", stop);

  function startScene(now) {
    if (!session) {
      reel = demoReel(availableTracks());
      previousFocus = document.activeElement;
      title.inert = true;
      title.style.visibility = "hidden";
      panel.hidden = false;
      el("demo-skip").focus({ preventScroll: true });
    }
    scene = reel[index++ % reel.length];
    const { cup, course } = scene;
    const pilot = scene.lines[0].pilot;
    line = null;
    sceneStart = now;
    session = createArcadeRace({ start: now, cup, course, pilot, names, difficulty: 2, exhibition: true });
    audio.beginRace(course);
    renderer.setTrack(course);
    renderer.snap();
    el("demo-track").textContent = cup.name + " / " + course.name;
    panel.style.setProperty("--accent", pilots[pilot].color);
  }

  function radio(age) {
    strip.hidden = age >= scene.end;
    if (strip.hidden) return;
    const current = scene.lines.findLast(cue => cue.start <= age);
    if (line !== current) {
      const previous = el("demo-previous");
      previous.hidden = !line;
      if (line) {
        el("demo-from").textContent = names[line.pilot];
        el("demo-from").style.color = pilots[line.pilot].color;
        el("demo-quote").textContent = line.text;
      }
      line = current;
      strip.style.setProperty("--accent", pilots[line.pilot].color);
      el("demo-pilot").textContent = names[line.pilot] + "  /  " + hullNames[line.pilot];
      el("demo-line").textContent = line.text;
      drawPortrait(face, line.pilot, null, line.mood);
    }
    if (!reduced.matches) drawSpeakingPortrait(face, line.pilot, age - line.start, line.mood, line.speech);
  }

  function frame(now, dt, onTitle, pads) {
    if (!onTitle || document.hidden || document.querySelector("dialog[open]")) {
      requested = false;
      stop();
      return false;
    }
    if (pads.some(pad =>
      pad?.buttons.some(button => button.pressed) || pad?.axes.some(axis => Math.abs(axis) > .4))) {
      stop();
      return false;
    }
    // A controller may still be holding the button that selected Start demo.
    if (!session && !requested && now - idleSince < IDLE_MS) return false;
    requested = false;
    if (!session || now - sceneStart >= scene.duration * 1000) startScene(now);
    radio((now - sceneStart) / 1000);
    const { player, rivals, elapsed, countdown, justEnded } = session.advance(reduced.matches ? sceneStart : now, dt);
    audio.updateRace(countdown, player, player, justEnded, rivals);
    renderer.draw(reduced.matches ? sceneStart : now, player, rivals, elapsed, dt);
    return true;
  }
  return { frame, start() { requested = true; } };
}

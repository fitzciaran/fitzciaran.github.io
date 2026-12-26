import { angleDelta, TOP_SPEED } from "./circuit.mjs";

import { defaultTrack } from "./tracks.mjs";

const PORTRAIT_BREAKPOINT = 740;

export function baseRaceZoom(width, height) {
  const targetWidth = width < PORTRAIT_BREAKPOINT ? 570 : 820;
  return Math.min(width / targetWidth, height / 555, 1.60);
}

export function createCamera() {
  const camera = { x: 930, y: 540, zoom: 1, screenX: 0, screenY: 0 };
  let following = false;

  function update(width, height, now, dt, racer, bounds = defaultTrack.bounds, lift = 0, bump = 0) {
    const portrait = width < PORTRAIT_BREAKPOINT;
    if (!racer) {
      following = false;
      camera.x = bounds.x + bounds.width / 2 + Math.sin(now * .00021) * 25;
      camera.y = bounds.y + bounds.height / 2 + Math.cos(now * .00018) * 18;
      camera.screenX = width * (portrait ? .55 : .733);
      camera.screenY = height * (portrait ? .58 : .318);
      camera.zoom = Math.min(width * (portrait ? .88 : .47) / bounds.width, height * (portrait ? .51 : .362) / bounds.height);
      return;
    }

    const speed = Math.hypot(racer.vx, racer.vy);
    const motionAngle = speed > 10 ? Math.atan2(racer.vy, racer.vx) : racer.angle;
    const heading = racer.angle + angleDelta(racer.angle, motionAngle) * .53;
    const zoom = baseRaceZoom(width, height) * (1 - Math.min(speed / TOP_SPEED, 1) * .10);
    const lead = Math.min(38 + speed * .35, Math.min(width, height) * .27 / zoom);
    const ease = following ? 1 - Math.exp(-dt * 6.5) : 1;
    camera.x += (racer.x + Math.cos(heading) * lead - camera.x) * ease;
    camera.y += (racer.y + Math.sin(heading) * lead - camera.y) * ease;
    camera.zoom += (zoom * (1 - .095 * lift) - camera.zoom) * ease;
    camera.screenX = width / 2;
    camera.screenY = height / 2 + (9 * lift - 5 * bump) * camera.zoom;
    following = true;
  }

  return { camera, update, snap: () => { following = false; } };
}

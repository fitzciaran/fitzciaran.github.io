const movement = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight", "Space", "KeyX", "KeyQ", "KeyE"]);

export function createControls(canvas, brakeButton, boostButton, hazardButton, polarityButton, phaseButton) {
  const keys = new Set();
  let pointer;
  let aim;
  let brake = false;
  let boost = false;
  let power = false;
  let reset = false;
  let polarity = false;
  let phase = false;
  let enabled = false;

  function clear() {
    keys.clear();
    if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    pointer = undefined;
    aim = undefined;
    brake = false;
    boost = false;
    power = false;
    reset = false;
    polarity = false;
    phase = false;
  }

  window.addEventListener("keydown", event => {
    if (!enabled || !movement.has(event.code) || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest?.("button,input,a") && event.code === "Space") return;
    event.preventDefault();
    keys.add(event.code);
    if (!event.repeat && event.code === "KeyX") power = true;
    if (!event.repeat && event.code === "KeyQ") polarity = true;
    if (!event.repeat && event.code === "KeyE") phase = true;
  });
  window.addEventListener("keyup", event => keys.delete(event.code));
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });

  canvas.addEventListener("pointerdown", event => {
    if (!enabled || event.pointerType === "mouse" || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== pointer?.id) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (Math.hypot(dx, dy) > 12) aim = Math.atan2(dy, dx);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === pointer?.id) {
        pointer = undefined;
        aim = undefined;
      }
    });
  }

  function bindHeldButton(button, held) {
    let pointerId;
    button.addEventListener("pointerdown", event => {
      if (!enabled || pointerId !== undefined) return;
      event.preventDefault();
      pointerId = event.pointerId;
      button.setPointerCapture(pointerId);
      held(true);
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(type, event => {
        if (event.pointerId !== pointerId) return;
        pointerId = undefined;
        held(false);
      });
    }
  }
  bindHeldButton(brakeButton, value => { brake = value; });
  bindHeldButton(boostButton, value => { boost = value; });
  hazardButton.addEventListener("click", () => { power = enabled; });
  polarityButton.addEventListener("click", () => { polarity = enabled; });
  phaseButton.addEventListener("click", () => { phase = enabled; });

  return {
    reset() { reset = enabled; },
    enable(value) { enabled = value; clear(); },
    read() {
      const left = keys.has("KeyA") || keys.has("ArrowLeft");
      const right = keys.has("KeyD") || keys.has("ArrowRight");
      const input = {
        turn: Number(right) - Number(left), aim,
        throttle: keys.has("KeyW") || keys.has("ArrowUp") || aim !== undefined,
        brake: brake || keys.has("KeyS") || keys.has("ArrowDown"),
        boost: boost || keys.has("Space"), power, reset, polarity, phase,
      };
      power = false;
      reset = false;
      polarity = false;
      phase = false;
      return input;
    },
  };
}

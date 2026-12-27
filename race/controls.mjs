import { actionFor, createBindings } from "./bindings.mjs";

export function createControls(canvas, brakeButton, boostButton, hazardButton, polarityButton, phaseButton,
  bindings = createBindings(), restartRace) {
  const steering = canvas.ownerDocument.getElementById("steering");
  const keys = new Set();
  let buttons = new Set();
  let previousButtons = new Set();
  function held(action) {
    return bindings.layouts.keyboard[action].some(code => keys.has(code)) ||
      bindings.layouts.gamepad[action].some(code => buttons.has(code));
  }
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
    buttons = new Set();
    if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    pointer = undefined;
    steering.hidden = true;
    aim = undefined;
    brake = false;
    boost = false;
    power = false;
    reset = false;
    polarity = false;
    phase = false;
  }

  function press(action) {
    if (action === "power") power = true;
    if (action === "polarity") polarity = true;
    if (action === "phase") phase = true;
    if (action === "reset") reset = true;
    if (action === "restart") restartRace?.();
  }

  window.addEventListener("keydown", event => {
    if (!enabled || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const action = actionFor(bindings.layouts.keyboard, event.code);
    if (!action) return;
    if (event.target.closest?.("button,input,a") && event.code === "Space") return;
    event.preventDefault();
    keys.add(event.code);
    if (!event.repeat) press(action);
  });
  window.addEventListener("keyup", event => keys.delete(event.code));
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", () => { if (document.hidden) clear(); });

  canvas.addEventListener("pointerdown", event => {
    if (!enabled || event.pointerType === "mouse" || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    steering.hidden = false;
    steering.style.left = pointer.x + "px";
    steering.style.top = pointer.y + "px";
    steering.firstElementChild.style.transform = "none";
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (event.pointerId !== pointer?.id) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    const distance = Math.hypot(dx, dy);
    // A smaller release radius prevents stuttering at the edge of the dead zone.
    aim = distance > (aim === undefined ? 12 : 7) ? Math.atan2(dy, dx) : undefined;
    const scale = 40 / Math.max(40, distance);
    steering.firstElementChild.style.transform = "translate(" + dx * scale + "px," + dy * scale + "px)";
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === pointer?.id) {
        pointer = undefined;
        steering.hidden = true;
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
    updatePad(inputs) {
      if (enabled) {
        buttons = inputs;
        for (const code of inputs) {
          if (!previousButtons.has(code)) press(actionFor(bindings.layouts.gamepad, code));
        }
      }
      previousButtons = inputs;
    },
    read() {
      const input = {
        turn: Number(held("right")) - Number(held("left")), aim,
        throttle: held("throttle") || aim !== undefined,
        brake: brake || held("brake"),
        boost: boost || held("boost"), power, reset, polarity, phase,
      };
      if (brake && aim !== undefined) input.throttle = false;
      power = false;
      reset = false;
      polarity = false;
      phase = false;
      return input;
    },
  };
}

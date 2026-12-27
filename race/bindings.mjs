// The first binding is always populated. The second is an optional alternative.
export const actions = {
  throttle: "Thrust", left: "Steer left", right: "Steer right", brake: "Brake",
  boost: "Boost", power: "Drop hazard", polarity: "Switch polarity", phase: "Phase",
  reset: "Checkpoint reset", restart: "Restart race",
};

const defaults = {
  keyboard: {
    throttle: ["KeyW", "ArrowUp"], left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"],
    brake: ["KeyS", "ArrowDown"], boost: ["Space"], power: ["KeyX"], polarity: ["KeyQ"],
    phase: ["KeyE"], reset: ["KeyC"], restart: ["KeyR"],
  },
  gamepad: {
    throttle: ["Pad7", "Pad12"], left: ["StickLeft", "Pad14"], right: ["StickRight", "Pad15"],
    brake: ["Pad6", "Pad13"], boost: ["Pad0"], power: ["Pad2"], polarity: ["Pad4"],
    phase: ["Pad5"], reset: ["Pad3"], restart: ["Pad8"],
  },
};

const buttons = ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Start", "L3", "R3",
  "D-pad ↑", "D-pad ↓", "D-pad ←", "D-pad →"];
const labels = {
  ArrowUp: "↑", ArrowLeft: "←", ArrowDown: "↓", ArrowRight: "→",
  StickUp: "Stick ↑", StickLeft: "Stick ←", StickDown: "Stick ↓", StickRight: "Stick →",
  ShiftLeft: "L Shift", ShiftRight: "R Shift", Backquote: "`", Semicolon: ";", Quote: "'",
  Comma: ",", Period: ".", Slash: "/", Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]", Backslash: "\\",
};

export function inputLabel(code) {
  if (code.startsWith("Pad")) return buttons[Number(code.slice(3))];
  return labels[code] ?? code.replace(/^(Key|Digit)/, "").replace("Numpad", "Num ");
}

export function assignable(device, code) {
  if (device === "gamepad") return /^(Pad([0-8]|1[0-5])|Stick(Up|Down|Left|Right))$/.test(code);
  return /^(Key[A-Z]|Digit\d|Space|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal))$/.test(code) ||
    (Object.hasOwn(labels, code) && !code.startsWith("Stick"));
}

export function padInputs(pads) {
  const held = new Set();
  for (const pad of pads) {
    if (!pad) continue;
    for (let i = 0; i < buttons.length; i++) {
      if (pad.buttons[i]?.pressed) held.add("Pad" + i);
    }
    const [x, y] = pad.axes;
    if (Math.abs(x) > .45) held.add(x < 0 ? "StickLeft" : "StickRight");
    if (Math.abs(y) > .45) held.add(y < 0 ? "StickUp" : "StickDown");
  }
  return held;
}

export function actionFor(layout, code) {
  return Object.keys(actions).find(action => layout[action].includes(code));
}

// Swapping keeps both actions usable. An empty alternate cannot replace another primary.
export function assign(layout, action, slot, code) {
  const previous = layout[action][slot];
  const other = actionFor(layout, code);
  if (other) {
    const index = layout[other].indexOf(code);
    if (!previous && index === 0) return false;
    if (previous) layout[other][index] = previous;
    else layout[other].pop();
  }
  layout[action][slot] = code;
  return true;
}

function valid(device, layout) {
  const seen = new Set();
  return Object.keys(actions).every(action => {
    const codes = layout?.[action];
    return Array.isArray(codes) && codes.length >= 1 && codes.length <= 2 &&
      codes.every(code => typeof code === "string" && assignable(device, code) && !seen.has(code) && seen.add(code));
  });
}

export function createBindings(preferences = () => {}) {
  const layouts = structuredClone(defaults);
  for (const device of Object.keys(layouts)) {
    try {
      const saved = JSON.parse(preferences("slipstream-" + device));
      if (valid(device, saved)) layouts[device] = saved;
    } catch { /* Keep defaults for unreadable settings. */ }
  }
  return {
    layouts,
    key: action => inputLabel(layouts.keyboard[action][0]),
    save(device, layout = defaults[device]) {
      layouts[device] = structuredClone(layout);
      preferences("slipstream-" + device, JSON.stringify(layout));
    },
  };
}

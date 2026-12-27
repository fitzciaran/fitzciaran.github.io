const directions = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right" };

// Prefer controls in the same row/column, including cards of unequal sizes.
export function neighbor(rects, index, direction) {
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "left" || direction === "up" ? -1 : 1;
  const [x, y, width, height] = horizontal ? ["x", "y", "width", "height"] : ["y", "x", "height", "width"];
  const from = rects[index];
  let best = Infinity, next, aligned = false;
  rects.forEach((to, i) => {
    const forward = sign * (to[x] - from[x] + (to[width] - from[width]) / 2);
    if (forward <= Math.min(from[width], to[width]) / 2) return;
    const cross = Math.abs(to[y] - from[y] + (to[height] - from[height]) / 2);
    const gap = Math.max(0, cross - (from[height] + to[height]) / 2);
    if (gap > forward || (aligned && gap > 0)) return;
    const score = forward + cross * .65 + gap * 3;
    if (score < best || (!aligned && gap === 0)) {
      aligned = gap === 0;
      best = score;
      next = i;
    }
  });
  return next ?? (index + sign + rects.length) % rects.length;
}

export function padAction(pad) {
  const pressed = i => pad.buttons[i]?.pressed;
  if (pressed(1)) return "back";
  if (pressed(9)) return "start";
  if (pressed(0)) return "accept";
  if (pressed(4)) return "previous";
  if (pressed(5)) return "next";
  const [x, y] = pad.axes;
  if (pressed(12)) return "up";
  if (pressed(13)) return "down";
  if (pressed(14)) return "left";
  if (pressed(15)) return "right";
  if (Math.max(Math.abs(x), Math.abs(y)) > .55)
    return Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : (y < 0 ? "up" : "down");
}

// Embedded pages can have Gamepad access disabled by the browser.
export function readGamepads() {
  try {
    return navigator.getGamepads?.() ?? [];
  } catch (error) {
    if (error.name !== "SecurityError") throw error;
    return [];
  }
}

export function createPadReader() {
  let held, repeatAt;
  return (now, pads) => {
    let action;
    for (const pad of pads) {
      if (pad && (action = padAction(pad))) break;
    }
    if (!action) { held = undefined; return; }
    const repeat = held === action;
    if (repeat && (now < repeatAt || ["accept", "back", "start"].includes(action))) return;
    held = action;
    repeatAt = now + (repeat ? 125 : 380);
    return action;
  };
}

function adjust(control, step) {
  if (control.matches("select")) {
    const options = [...control.options].filter(option => !option.matches(":disabled"));
    if (!options.length) return;
    const index = options.indexOf(control.selectedOptions[0]);
    control.selectedIndex = options[(index + step + options.length) % options.length].index;
  } else {
    control.stepUp(step * 5);
  }
  for (const type of ["input", "change"]) control.dispatchEvent(new Event(type, { bubbles: true }));
}

export function createMenuInput(el, back, pause) {
  const body = document.body;
  const screens = ["title-screen", "results", "mission-results", "shell"].map(el);
  const selector = 'button,select,input,a[href],summary,[tabindex="0"]';
  function scope() {
    return document.activeElement.closest("dialog[open]") || document.querySelector("dialog[open]") ||
      screens.find(screen => !screen.hidden && !screen.inert);
  }
  function focus(item) {
    item.focus({ preventScroll: true });
    item.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function navigate(root, action, pad) {
    body.classList.add("menu-focus");
    const items = [...root.querySelectorAll(selector)].filter(item =>
      !item.matches(":disabled") && (!item.closest("details:not([open])") || item.matches("summary")) &&
      !item.closest("[inert]") && item.getClientRects().length &&
      getComputedStyle(item).visibility === "visible");
    if (!items.length) return;
    const focused = document.activeElement;
    const current = items.includes(focused) ? focused :
      items.find(item => item.matches(".active,.primary")) || items[0];
    if (action === "accept") {
      focus(current);
      if (current.id === "finish-analysis") el("analysis-toggle").click();
      else if (pad && current.matches("select")) adjust(current, 1);
      else if (pad && current.matches("input:not([type=range],[readonly])")) editText(current);
      else current.click();
      return;
    }
    if (root.id === "circuits") {
      const controls = { left: "course-prev", right: "course-next", up: "cup-prev", down: "cup-next",
        previous: "cup-prev", next: "cup-next" };
      if (controls[action]) {
        el(controls[action]).click();
        const lock = el("choose-course");
        focus(lock.disabled ? root.querySelector("#cup-list [aria-pressed=true]") : lock);
        return;
      }
    }
    // Each tuning row behaves like a single control on a D-pad.
    if (root.id === "hangar") {
      const row = current.closest("#parts > div");
      const horizontal = action === "left" || action === "right";
      if (row && horizontal) {
        const arrow = action === "left" ? row.firstElementChild : row.lastElementChild;
        focus(arrow);
        arrow.click();
        return;
      }
      if (current.closest("#crew") && action === "down") return focus(el("parts").firstElementChild.lastElementChild);
      if (row && action === "up") return focus(row.previousElementSibling?.lastElementChild ??
        el("crew").querySelector('[aria-pressed="true"]'));
      if (row && action === "down") return focus(row.nextElementSibling?.lastElementChild ?? el("hangar-save"));
      if (current.closest("footer") && action === "up") return focus(el("parts").lastElementChild.lastElementChild);
    }
    const index = items.indexOf(current);
    // Consecutive fields can sit side by side. Left/right are reserved for their values.
    const vertical = action === "up" || action === "down";
    const step = action === "next" || action === "down" ? 1 : -1;
    const adjacent = items[(index + step + items.length) % items.length];
    if (action === "next" || action === "previous" ||
        (vertical && current.matches("select,input") && adjacent.matches("select,input"))) {
      focus(adjacent);
      return;
    }
    if (current !== focused && !current.matches(".active")) return focus(current);
    if ((action === "left" || action === "right") && current.matches("select,input[type=range]")) {
      adjust(current, action === "left" ? -1 : 1);
      return;
    }
    if (current.closest("#launch-options")) {
      if (action === "left" || action === "right") return focus(el("launch-controls"));
      const list = items.filter(item => item.closest("#launch-options"));
      focus(list[(list.indexOf(current) + (action === "up" ? -1 : 1) + list.length) % list.length]);
      return;
    }
    if (current.matches('[tabindex="0"]') && vertical && !items.some(item => item !== current && current.contains(item))) {
      const before = current.scrollTop;
      current.scrollTop += action === "up" ? -100 : 100;
      if (before !== current.scrollTop) return;
    }
    focus(items[neighbor(items.map(item => item.getBoundingClientRect()), index, action)]);
  }

  window.addEventListener("pointerdown", () => body.classList.remove("menu-focus"));
  window.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    const root = scope();
    if (!root) return;
    const target = event.target;
    if (event.code === "Escape" && event.repeat) return event.preventDefault();
    if (event.code === "Tab") body.classList.add("menu-focus");
    if (target.matches("input:not([type=range])") && !["ArrowUp", "ArrowDown"].includes(event.code)) return;
    const accept = ["Enter", "NumpadEnter", "Space"].includes(event.code);
    // Navigation already selects the pilot and adjusts parts.
    if (accept && root.id === "hangar" && target.matches("#crew button, #parts button")) {
      event.preventDefault();
      body.classList.add("menu-focus");
      if (!event.repeat) el("hangar-save").click();
      return;
    }
    if (accept && target.matches("button,select,input,summary") && !event.repeat) {
      body.classList.add("menu-focus");
      return; // Native activation, including select popups.
    }
    const action = accept ? "accept" : directions[event.code];
    if (!action) return;
    event.preventDefault();
    if (!accept || !event.repeat) navigate(root, action, false);
  });

  const read = createPadReader();
  return function poll(now, pads, captured = false) {
    const action = read(now, pads);
    if (captured || !action || !document.hasFocus() || !el("exhibition").hidden) return;
    const root = scope();
    if (!root) {
      if (action === "start") {
        body.classList.add("menu-focus");
        pause();
      }
      return;
    }
    body.classList.add("menu-focus");
    if (root.id === "circuits" && action === "start") {
      const cup = el("choose-cup");
      (cup.hidden ? el("choose-course") : cup).click();
      return;
    }
    if (action === "back" || (action === "start" && root.id === "pause-menu")) {
      if (root.matches("dialog")) {
        if (root.dispatchEvent(new Event("cancel", { cancelable: true }))) root.close();
      } else back();
    } else if (action !== "start") navigate(root, action, true);
  };
}

// Controller users can edit the same fields as keyboard users without a system keyboard.
function editText(input) {
  const panel = document.createElement("dialog");
  panel.className = "menu-dialog text-entry";
  const label = input.placeholder;
  panel.setAttribute("aria-label", label);
  const preview = document.createElement("output");
  const keys = document.createElement("div");
  let value = input.value;
  const render = () => { preview.textContent = value || label; };
  function add(text, click) {
    const button = document.createElement("button");
    button.textContent = text;
    button.onclick = () => { click(); render(); };
    keys.append(button);
  }
  for (const char of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") {
    add(char, () => { if (value.length < input.maxLength) value += char; });
  }
  if (input.id !== "room-code") add("Space", () => { if (value.length < input.maxLength) value += " "; });
  add("Delete", () => { value = value.slice(0, -1); });
  add("Clear", () => { value = ""; });
  add("Done", () => {
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    panel.close();
  });
  render();
  panel.append(preview, keys);
  panel.onclose = () => panel.remove();
  document.body.append(panel);
  panel.showModal();
}

import { actions, actionFor, assign, assignable, inputLabel } from "./bindings.mjs";

const order = Object.keys(actions);
const shortNames = ["Thrust", "Left", "Right", "Brake", "Boost", "Hazard", "Polarity", "Phase", "Reset", "Restart"];

export function createControlEditor(el, bindings, changed) {
  const panel = el("controls-card");
  const status = el("binding-status");
  const keys = new Set();
  let buttons = new Set();
  let device = "keyboard";
  let edit, testing = false, confirming = false;
  const rows = order.map((action, index) => {
    const row = document.createElement("div");
    row.className = "binding-row";
    const name = document.createElement("span");
    name.textContent = actions[action];
    row.append(name);
    const slots = [0, 1].map(slot => {
      const button = document.createElement("button");
      button.onclick = () => begin(index, slot, false, button);
      row.append(button);
      return button;
    });
    el("bindings").append(row);
    const lamp = document.createElement("div");
    const cap = document.createElement("b");
    lamp.append(cap, shortNames[index]);
    el("input-display").append(lamp);
    return { action, slots, lamp, cap, row };
  });

  function preview() {
    const held = device === "keyboard" ? keys : buttons;
    const layout = edit?.layout ?? bindings.layouts[device];
    for (const { action, slots, lamp, cap } of rows) {
      const codes = layout[action];
      const active = codes.find(code => held.has(code));
      lamp.classList.toggle("pressed", Boolean(active));
      cap.textContent = inputLabel(active ?? codes[0]);
      slots.forEach((button, i) => button.classList.toggle("pressed", held.has(codes[i])));
    }
    el("input-readout").textContent = [...held].map(inputLabel).join(" + ") ||
      (device === "keyboard" ? "Press a key" : "Press a button on your gamepad");
  }

  function render(message) {
    const layout = edit?.layout ?? bindings.layouts[device];
    const keyboard = device === "keyboard";
    el("bind-keyboard").setAttribute("aria-pressed", keyboard);
    el("bind-gamepad").setAttribute("aria-pressed", !keyboard);
    el("input-devices").inert = el("controls-done").disabled = Boolean(edit || testing);
    el("bindings").inert = Boolean(edit || testing);
    el("driving-help").hidden = Boolean(edit || testing);
    el("test-toggle").disabled = Boolean(edit);
    el("test-toggle").textContent = testing ? "Stop test" : "Start test";
    el("test-toggle").setAttribute("aria-pressed", testing);
    el("binding-actions").hidden = testing;
    el("bind-all").hidden = el("bind-defaults").hidden = Boolean(edit || testing);
    el("bind-defaults").textContent = confirming ? "Confirm reset" : "Restore defaults";
    el("bind-clear").hidden = !(edit?.slot && layout[order[edit.index]][1]);
    el("bind-skip").hidden = el("bind-finish").hidden = !edit?.all;
    el("bind-cancel").hidden = !edit && !confirming;
    for (const { action, slots } of rows) {
      slots.forEach((button, slot) => {
        const code = layout[action][slot];
        const waiting = edit && order[edit.index] === action && edit.slot === slot;
        button.classList.toggle("waiting", Boolean(waiting));
        button.textContent = waiting ? "…" : code ? inputLabel(code) : "+";
        button.setAttribute("aria-label", actions[action] + ", " + (slot ? "alternate" : "primary") +
          ", " + (code ? inputLabel(code) : "unassigned"));
      });
    }
    if (edit) {
      const step = edit.all ? (edit.index + 1) + " / " + order.length + " · " : "";
      const prompt = keyboard ? "Press a key" : "Press a button or move the stick";
      status.textContent = step + actions[order[edit.index]] + " — " + (message || prompt) +
        (keyboard ? " · Esc cancels" : " · Start cancels");
      rows[edit.index].row.scrollIntoView({ block: "nearest" });
    } else if (testing) {
      status.textContent = "Testing inputs · Press Esc or Start to stop.";
    } else if (confirming) {
      status.textContent = "Restore all " + device + " defaults?";
    } else {
      status.textContent = message || "Select one input or use Assign all to change several. Choosing an occupied input swaps the two.";
    }
    preview();
  }

  function begin(index, slot, all, origin) {
    confirming = false;
    edit = { index, slot, all, origin, layout: structuredClone(bindings.layouts[device]) };
    render();
    el(all ? "bind-skip" : "bind-cancel").focus({ preventScroll: true });
  }

  function end(save, message) {
    const origin = edit?.origin ?? el("bind-defaults");
    if (save) {
      bindings.save(device, edit?.layout);
      changed();
    }
    edit = undefined;
    confirming = false;
    render(message);
    origin.focus({ preventScroll: true });
  }

  function advance() {
    if (edit.all && edit.index < order.length - 1) {
      edit.index++;
      render();
    } else end(true, "Bindings saved. Select another input or start a test.");
  }

  function capture(code) {
    if (!assignable(device, code)) return render("Reserved input. Try another");
    const action = order[edit.index];
    const other = actionFor(edit.layout, code);
    if (!assign(edit.layout, action, edit.slot, code)) {
      return render("Already assigned to " + actions[other] + ". Choose another");
    }
    if (edit.all) return advance();
    const swap = other && other !== action ? " · Swapped with " + actions[other] : "";
    end(true, actions[action] + " — " + inputLabel(code) + swap);
  }

  for (const name of ["keyboard", "gamepad"]) {
    el("bind-" + name).onclick = () => {
      device = name;
      confirming = false;
      render();
    };
  }
  el("bind-all").onclick = () => begin(0, 0, true, el("bind-all"));
  el("bind-clear").onclick = () => {
    edit.layout[order[edit.index]].pop();
    end(true, "Alternate cleared.");
  };
  el("bind-skip").onclick = advance;
  el("bind-finish").onclick = () => end(true, "Bindings saved.");
  el("bind-cancel").onclick = () => end(false);
  el("bind-defaults").onclick = () => {
    if (confirming) return end(true, "Defaults restored.");
    confirming = true;
    render();
  };
  el("test-toggle").onclick = () => {
    testing = !testing;
    confirming = false;
    render();
  };
  el("controls-done").onclick = () => panel.close();
  panel.oncancel = event => {
    if (!edit && !testing && !confirming) return;
    event.preventDefault();
    if (testing) el("test-toggle").click();
    else end(false);
  };
  function active() {
    return panel.open && !el("boost-lesson").open;
  }
  window.addEventListener("keydown", event => {
    if (!active() || event.altKey || event.metaKey || event.ctrlKey) return;
    if (!event.repeat) keys.add(event.code);
    if (device === "keyboard" && !event.repeat) preview();
    if (!edit && !testing) return;
    if (event.code === "Tab") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.repeat) return;
    if (event.code === "Escape") {
      if (testing) el("test-toggle").click();
      else end(false);
    } else if (event.code === "Enter" || event.code === "NumpadEnter") {
      if (event.target.matches("button")) event.target.click();
    } else if (edit && device === "keyboard") capture(event.code);
  }, true);
  window.addEventListener("keyup", event => {
    if (keys.delete(event.code) && active()) preview();
  });
  window.addEventListener("blur", () => {
    keys.clear();
    if (active()) preview();
  });

  return {
    open() {
      keys.clear();
      edit = undefined;
      testing = confirming = false;
      el("driving-help").open = false;
      render();
      panel.showModal();
      panel.scrollTop = el("input-test").scrollTop = 0;
      el("bindings").scrollTop = 0;
    },
    poll(inputs) {
      const previous = buttons;
      buttons = inputs;
      if (!active()) return false;
      const captured = Boolean(edit || testing);
      if (inputs.size === previous.size && [...inputs].every(code => previous.has(code))) return captured;
      if (captured && inputs.has("Pad9") && !previous.has("Pad9")) {
        if (testing) el("test-toggle").click();
        else end(false);
      } else if (device === "gamepad") {
        const code = [...inputs].find(input => !previous.has(input));
        if (edit && code) capture(code);
        else preview();
      }
      return captured;
    },
  };
}

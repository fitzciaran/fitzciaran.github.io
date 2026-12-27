export function createTitle(el, audio) {
  const title = el("title-screen");
  const options = [...el("launch-options").children];
  let index = 0;
  function select(button, hover = false) {
    if ((hover || button !== options[index]) && !title.hidden) audio.play("browse");
    options[index].classList.remove("active");
    index = options.indexOf(button);
    button.classList.add("active");
  }
  for (const button of options) {
    button.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") {
        if (options.includes(document.activeElement)) document.activeElement.blur();
        select(button, true);
      }
    });
    button.addEventListener("click", () => { audio.unlock(); audio.play("open"); });
    button.addEventListener("focus", () => select(button));
  }
  const fullscreen = el("fullscreen");
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { fullscreen.hidden = true; }
  };
  document.addEventListener("fullscreenchange", () => {
    const label = document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen";
    fullscreen.title = label;
    fullscreen.setAttribute("aria-label", label);
  });

  function show(medals) {
    el("launch-medals").textContent = medals + " medals";
    el("shell").hidden = true;
    title.hidden = false;
    if (document.body.classList.contains("menu-focus")) options[index].focus({ preventScroll: true });
  }

  return { show, hide: () => { title.hidden = true; }, visible: () => !title.hidden };
}

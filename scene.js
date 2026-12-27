// The film on the big window: slides on once by itself, then the visitor can drag it.
(function () {
  const view = document.getElementById("view");
  const edge = document.getElementById("edge");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let covered = 0; // percent of the window behind the film, measured from the right
  let frame = 0;
  let notify = () => {};

  function set(value) {
    covered = Math.min(Math.max(value, 0), 100);
    view.style.setProperty("--edge", `${100 - covered}%`);
    edge.setAttribute("aria-valuenow", Math.round(covered));
    notify(covered);
  }
  const take = (value) => {
    cancelAnimationFrame(frame);
    set(value);
  };

  edge.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    edge.setPointerCapture(event.pointerId);
    // Keep the film under the finger: remember where on the handle it was picked up.
    const box = view.getBoundingClientRect();
    const offset = event.clientX - (box.right - (covered / 100) * box.width);
    const move = (e) => take(((box.right - e.clientX + offset) / box.width) * 100);
    const drop = () => edge.removeEventListener("pointermove", move);
    cancelAnimationFrame(frame);
    edge.addEventListener("pointermove", move);
    edge.addEventListener("lostpointercapture", drop, { once: true });
  });

  const KEYS = { ArrowLeft: 5, ArrowUp: 5, ArrowRight: -5, ArrowDown: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100 };
  edge.addEventListener("keydown", (event) => {
    if (!(event.key in KEYS)) return;
    event.preventDefault();
    take(covered + KEYS[event.key]);
  });

  function start(rest, onChange) {
    notify = onChange;
    if (still.matches) return set(rest);
    set(0);
    const slide = () => {
      let began;
      const step = (time) => {
        began ??= time;
        const t = Math.min(Math.max((time - began - 700) / 2600, 0), 1);
        set(rest * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };
    view.querySelector("img").decode().then(slide, slide);
  }

  window.Film = { start };
})();

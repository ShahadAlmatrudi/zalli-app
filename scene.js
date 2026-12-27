// The film on the big window. It slides on once by itself, then covers the rest as the page
// scrolls. When the visitor drags it, it stays where they leave it.
(function () {
  const view = document.getElementById("view");
  const edge = document.getElementById("edge");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const between = (low, value, high) => Math.min(Math.max(value, low), high);

  // All positions are the percent of the window behind the film, measured from the right.
  let shown = 0; // where the film is drawn
  let held = null; // where the visitor put it, or null while it follows the page
  let rest = 0; // where it stops before the page scrolls
  let intro = 0; // how far the first slide has come
  let introEnds = Infinity;
  let scrollRoom = 1; // px of scrolling that finish covering the window
  const look = { x: 0, y: 0, nearX: 0, nearY: 0 };
  let notify = () => {};
  let frame = 0;
  let last = 0;

  function draw() {
    view.style.setProperty("--edge", `${(100 - shown).toFixed(2)}%`);
    edge.setAttribute("aria-valuenow", Math.round(shown));
    notify(shown);
  }

  const SLIDE = 2400;
  function goal(now) {
    if (held !== null) return held;
    const t = between(0, 1 - (introEnds - now) / SLIDE, 1);
    intro = rest * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
    return intro + (100 - rest) * between(0, scrollY / scrollRoom, 1);
  }

  // Everything is followed a little late, so the film feels like it has some weight.
  function step(now) {
    const passed = Math.min(now - last, 50);
    last = now;
    const near = (from, to, lag) => (Math.abs(to - from) < 0.02 ? to : from + (to - from) * (1 - Math.exp(-passed / lag)));

    const target = goal(now);
    const next = near(shown, target, held === null ? 170 : 80);
    if (next !== shown) {
      shown = next;
      draw();
    }
    const [x, y] = [look.nearX, look.nearY];
    look.nearX = near(x, look.x, 320);
    look.nearY = near(y, look.y, 320);
    if (look.nearX !== x || look.nearY !== y) {
      view.style.setProperty("--look-x", look.nearX.toFixed(3));
      view.style.setProperty("--look-y", look.nearY.toFixed(3));
    }

    const sliding = held === null && now < introEnds && introEnds !== Infinity;
    const moving = sliding || shown !== target || look.nearX !== look.x || look.nearY !== look.y;
    frame = moving ? requestAnimationFrame(step) : 0;
  }
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function hold(value) {
    held = between(0, value, 100);
    if (!still) return wake();
    shown = held;
    draw();
  }

  edge.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    edge.setPointerCapture(event.pointerId);
    // Remember where on the handle it was picked up, so the film does not jump.
    const box = view.getBoundingClientRect();
    const offset = event.clientX - (box.right - (shown / 100) * box.width);
    const move = (e) => hold(((box.right - e.clientX + offset) / box.width) * 100);
    edge.classList.add("isHeld");
    hold(shown);
    edge.addEventListener("pointermove", move);
    edge.addEventListener(
      "lostpointercapture",
      () => {
        edge.classList.remove("isHeld");
        edge.removeEventListener("pointermove", move);
      },
      { once: true }
    );
  });

  const KEYS = { ArrowLeft: 5, ArrowUp: 5, ArrowRight: -5, ArrowDown: -5, PageUp: 20, PageDown: -20, Home: -100, End: 100 };
  edge.addEventListener("keydown", (event) => {
    if (!(event.key in KEYS)) return;
    event.preventDefault();
    hold((held ?? shown) + KEYS[event.key]);
  });

  function start(stop, onChange) {
    rest = stop;
    notify = onChange;
    if (still) {
      shown = rest;
      return draw();
    }
    draw();

    const measure = () => {
      scrollRoom = Math.max((view.getBoundingClientRect().bottom + scrollY) * 0.6, 1);
      wake();
    };
    measure();
    addEventListener("resize", measure);
    addEventListener("scroll", wake, { passive: true });

    // A mouse shifts the view a little, as if the visitor moved their head. Touch does not.
    if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const hero = view.closest("section");
      hero.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        look.x = (event.clientX / innerWidth) * 2 - 1;
        look.y = between(-1, (event.clientY / innerHeight) * 2 - 1, 1);
        wake();
      });
      hero.addEventListener("pointerleave", () => {
        look.x = look.y = 0;
        wake();
      });
    }

    const slide = () => {
      introEnds = performance.now() + 500 + SLIDE;
      wake();
    };
    view.querySelector("img").decode().then(slide, slide);
  }

  window.Film = { start };
})();

// Sections that rise into place, and numbers that count to their new value.
// Without this file, or with reduced motion, everything is simply there.
(function () {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COUNT = 900;
  const counts = new Map(); // element -> { value, goal, format, frame }

  function count(element, goal, format, from) {
    const now = counts.get(element);
    if (now && now.goal === goal && from === undefined) return;
    if (now) cancelAnimationFrame(now.frame);
    const state = { value: from ?? now?.value ?? goal, goal, format, frame: 0 };
    counts.set(element, state);
    const begin = state.value;
    if (still || begin === goal) {
      state.value = goal;
      element.textContent = format(goal);
      return;
    }
    let began;
    const step = (time) => {
      began ??= time;
      const t = Math.min((time - began) / COUNT, 1);
      state.value = t === 1 ? goal : begin + (goal - begin) * (1 - (1 - t) ** 3);
      element.textContent = format(state.value);
      if (t < 1) state.frame = requestAnimationFrame(step);
    };
    element.textContent = format(begin);
    state.frame = requestAnimationFrame(step);
  }

  // Shows plain text in place of a number, and forgets the number.
  function clear(element, text) {
    cancelAnimationFrame(counts.get(element)?.frame);
    counts.delete(element);
    element.textContent = text;
  }

  if (!still && "IntersectionObserver" in window) {
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, boundingClientRect, target } of entries) {
          if (!isIntersecting && boundingClientRect.top > 0) continue; // still below the screen
          watch.unobserve(target);
          target.classList.add("isSeen");
          if (!isIntersecting) continue; // already scrolled past
          for (const number of target.querySelectorAll("[data-count]")) {
            const state = counts.get(number);
            if (state) count(number, state.goal, state.format, 0);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.1 }
    );
    document.querySelectorAll(".rise, .grow").forEach((element) => watch.observe(element));
    document.documentElement.classList.add("moves");
  }

  window.Motion = { count, clear };
})();

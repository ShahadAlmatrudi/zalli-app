// Draws the room. The light on the floor comes from the same numbers as the results.
(function () {
  const svg = document.getElementById("view");
  const FLOOR = 432;

  const mix = (from, to, t) => {
    const part = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    const k = Math.min(Math.max(t, 0), 1);
    return `rgb(${[0, 1, 2].map((i) => Math.round(part(from, i) + (part(to, i) - part(from, i)) * k)).join(",")})`;
  };
  const poly = (points, attrs) => `<polygon points="${points.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")}" ${attrs}/>`;

  // Seen through the glass: low city blocks, palms and the sun.
  function outsideView(sky, haze, sun, sunX) {
    const blocks = [[-10, 90, 60], [84, 60, 96], [150, 74, 48], [232, 44, 128], [282, 92, 66], [384, 52, 104], [442, 80, 52], [530, 56, 90], [592, 120, 58]];
    const palm = (x, h) =>
      `<g transform="translate(${x} 372)" fill="none" stroke="#3f7d62" stroke-linecap="round">
        <path d="M0 0Q5 ${-h / 2} 1 ${-h}" stroke-width="5"/>
        <path d="M1 ${-h}q-14-14-30-3M1 ${-h}q-10-20-24-20M1 ${-h}q0-18 8-26M1 ${-h}q12-18 27-14M1 ${-h}q16-8 29 6" stroke-width="5"/>
      </g>`;
    return `<rect x="-20" y="0" width="800" height="420" fill="${sky}"/>
      <circle cx="${sunX}" cy="104" r="${22 + sun * 12}" fill="#ffd76a"/>
      <g fill="${haze}">${blocks.map(([x, w, h]) => `<rect x="${x}" y="${372 - h}" width="${w}" height="${h + 60}"/>`).join("")}</g>
      <rect x="-20" y="366" width="800" height="60" fill="#d8bd88"/>
      ${palm(206, 92)}${palm(356, 66)}${palm(500, 100)}`;
  }

  const FURNITURE = {
    dorm: `<g>
      <path d="M604 344h190v13H604z" fill="#8a5a3b"/>
      <path d="M616 357h9v118h-9zM772 357h9v118h-9z" fill="#6f452c"/>
      <path d="M650 300h11v44h-11z" fill="#1f6b52"/><path d="M662 292h14v52h-14z" fill="#c8553a"/><path d="M677 304h10v40h-10z" fill="#e9e4d6"/><path d="M690 296l10-2 9 48-10 2z" fill="#2f4f6b"/>
      <path d="M652 398h92v11h-92z" fill="#1f4d3e"/><path d="M660 409h7v78h-7zM729 409h7v78h-7z" fill="#17392e"/>
    </g>`,
    home: `<g>
      <path d="M712 470V214" stroke="#17392e" stroke-width="6"/><path d="M676 216l14-54h44l14 54z" fill="#f4ead0"/><path d="M686 468h52v8h-52z" fill="#17392e"/>
      <path d="M560 372q0-26 26-26h100q26 0 26 26v60H560z" fill="#1f6b52"/>
      <path d="M540 402q0-14 16-14t16 14v24h128v-24q0-14 16-14t16 14v66H540z" fill="#17543f"/>
      <path d="M552 468h10v16h-10zM710 468h10v16h-10z" fill="#5d3a25"/>
    </g>`,
  };

  function draw({ room, covered, sun, outside, inside, filmEffect, windowArea }) {
    const heat = (inside - 25) / 14; // 0 comfortable, 1 very hot
    const sky = mix("#9fd6ec", "#fbe3b0", (outside - 28) / 22);
    const haze = mix("#86b3ab", "#cfae7d", (outside - 28) / 22);
    const isCar = room === "car";
    document.getElementById("room").style.setProperty("--wall", mix("#dbe8e4", "#f5c878", heat));

    const w = isCar ? 660 : 150 + windowArea * 21;
    const x = isCar ? 50 : 318 - w / 2;
    const y = isCar ? 84 : 44;
    const h = isCar ? 254 : 306;
    const columns = isCar ? 1 : Math.max(2, Math.round(w / 130));

    const glass = isCar
      ? `<path d="M${x + 74} ${y}Q380 ${y - 16} ${x + w - 74} ${y}Q${x + w - 62} ${y} ${x + w - 54} ${y + 18}L${x + w} ${y + h}Q380 ${y + h - 26} ${x} ${y + h}L${x + 54} ${y + 18}Q${x + 62} ${y} ${x + 74} ${y}Z"/>`
      : `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;

    // The film's edge leans and curls, like the corner in the logo.
    const edge = x - 40 + (w + 80) * covered;
    const film = `M${x - 60} ${y - 30}H${edge + 26}C${edge + 20} ${y + h * 0.4} ${edge - 4} ${y + h * 0.7} ${edge - 30} ${y + h + 10}H${x - 60}Z`;
    const curl = `M${edge + 26} ${y - 30}C${edge + 20} ${y + h * 0.4} ${edge - 4} ${y + h * 0.7} ${edge - 30} ${y + h + 10}C${edge + 6} ${y + h * 0.82} ${edge + 34} ${y + h * 0.45} ${edge + 26} ${y - 30}Z`;

    // Each pane throws its own patch of light, dimmer where the film covers it.
    const landing = isCar ? { top: 372, depth: 60, shift: 30, lean: 60 } : { top: 448, depth: 92, shift: 70, lean: 130 };
    const at = (u, v) => [x + w * u - landing.shift - landing.lean * v, landing.top + landing.depth * v];
    const strength = 0.2 + sun * 0.7;
    const patch = (u1, u2, v1, v2, opacity) =>
      u2 > u1 ? poly([at(u1, v1), at(u2, v1), at(u2, v2), at(u1, v2)], `fill="#ffe9a8" opacity="${opacity.toFixed(2)}"`) : "";
    let light = "";
    const gap = isCar ? 0 : 6 / w;
    for (let c = 0; c < columns; c++) {
      const from = c / columns + gap;
      const to = (c + 1) / columns - gap;
      const split = Math.min(Math.max(covered, from), to);
      for (const [v1, v2] of isCar ? [[0, 1]] : [[0, 0.34], [0.4, 1]]) {
        light += patch(from, split, v1, v2, strength * (1 - filmEffect) * 0.6) + patch(split, to, v1, v2, strength);
      }
    }

    const bars = Array.from({ length: columns - 1 }, (_, i) => {
      const bx = x + (w / columns) * (i + 1);
      return `<path d="M${bx} ${y}V${y + h}"/>`;
    }).join("");
    const frame = isCar
      ? `<g fill="none" stroke="#17392e" stroke-width="12">${glass}</g>
         <path d="M344 52h72q10 0 10 10v18q0 14-14 14h-64q-14 0-14-14V62q0-10 10-10z" fill="#17392e"/>`
      : `<g fill="none" stroke="#fff" stroke-width="13"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><g stroke-width="8">${bars}<path d="M${x} ${y + h * 0.34}H${x + w}"/></g></g>
         <path d="M${x - 24} ${y + h + 6}h${w + 48}v13h-${w + 48}z" fill="#fff"/><path d="M${x - 24} ${y + h + 19}h${w + 48}v5h-${w + 48}z" fill="#17392e" opacity=".16"/>`;

    const ground = isCar
      ? `<path d="M-3000 340H0Q380 296 760 340H4000V900H-3000z" fill="#274b40"/>`
      : `<rect x="-3000" y="${FLOOR}" width="8000" height="500" fill="#b98352"/>
         <path d="M-3000 ${FLOOR + 40}H5000M-3000 ${FLOOR + 88}H5000" stroke="#a87345" stroke-width="2"/>
         <rect x="-3000" y="${FLOOR - 13}" width="8000" height="13" fill="#fff"/>`;
    const wheel = `<g fill="none" stroke="#10271f"><path d="M118 560a104 104 0 0 1 208 0" stroke-width="20"/><path d="M128 545h188" stroke-width="16"/></g>
      <rect x="420" y="420" width="150" height="66" rx="8" fill="#17392e"/><path d="M440 440h110M440 453h110M440 466h110" stroke="#3b6456" stroke-width="4"/>`;

    const gripX = Math.min(Math.max(edge, x + 6), x + w - 6);
    const gripY = y + h * 0.52;
    svg.innerHTML = `<defs>
        <clipPath id="glass">${glass}</clipPath>
        <pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.5" fill="#d7efe4" opacity=".55"/></pattern>
      </defs>
      ${ground}
      <g clip-path="url(#glass)">
        ${outsideView(sky, haze, sun, isCar ? 560 : x + w - 46)}
        <path d="${film}" fill="#1f6b52" opacity="${(0.3 + filmEffect * 0.75).toFixed(2)}"/><path d="${film}" fill="url(#dots)"/>
        ${covered > 0.01 && covered < 0.99 ? `<path d="${curl}" fill="#e6f2ec"/>` : ""}
      </g>
      ${frame}
      ${light}
      ${isCar ? wheel : FURNITURE[room]}
      <g class="grip" transform="translate(${gripX.toFixed(1)} ${gripY.toFixed(1)})">
        <circle r="25" fill="#fff"/><path d="M-6-8l-8 8 8 8M6-8l8 8-8 8" fill="none" stroke="#17392e" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`;
    svg.dataset.x = x;
    svg.dataset.w = w;
  }

  // Dragging anywhere on the window moves the film.
  function onDrag(move) {
    const toCovered = (event) => {
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      const x = Number(svg.dataset.x);
      const w = Number(svg.dataset.w);
      return { covered: Math.min(Math.max((point.x - x + 40) / (w + 80), 0), 1), inside: point.x > x - 50 && point.x < x + w + 50 && point.y < 360 };
    };
    let dragging = false;
    svg.addEventListener("pointerdown", (event) => {
      const { covered, inside } = toCovered(event);
      if (!inside) return;
      dragging = true;
      svg.setPointerCapture(event.pointerId);
      move(covered);
    });
    svg.addEventListener("pointermove", (event) => dragging && move(toCovered(event).covered));
    ["pointerup", "pointercancel"].forEach((name) => svg.addEventListener(name, () => (dragging = false)));
  }

  // A measured drawing of the visitor's own window, to scale.
  function drawPlan(width, height) {
    const scale = Math.min(300 / width, 180 / height);
    const w = width * scale;
    const h = height * scale;
    const x = 60;
    const y = 12;
    document.getElementById("plan").innerHTML = `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1f6b52" fill-opacity=".22" stroke="currentColor" stroke-width="3"/>
      <path d="M${x + w / 2} ${y}V${y + h}" stroke="currentColor" stroke-width="2"/>
      <g stroke="currentColor" stroke-width="1.5"><path d="M${x} ${y + h + 20}H${x + w}M${x} ${y + h + 13}v14M${x + w} ${y + h + 13}v14M${x - 20} ${y}V${y + h}M${x - 27} ${y}h14M${x - 27} ${y + h}h14"/></g>
      <g fill="currentColor" font-size="15"><text x="${x + w / 2}" y="${y + h + 42}" text-anchor="middle">${width} m</text><text transform="translate(${x - 32} ${y + h / 2}) rotate(-90)" text-anchor="middle">${height} m</text></g>`;
  }

  window.Scene = { draw, onDrag, drawPlan };
})();

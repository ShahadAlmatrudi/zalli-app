const { ASSUMPTIONS, simulate, recommend, planService, SERVICES } = window.Zalli;
const $ = (id) => document.getElementById(id);
const set = (id, text) => ($(id).textContent = text);

const degrees = (value) => `${value.toFixed(1)}°C`;
const number = (value) => Math.round(value).toLocaleString("en-US");
const money = (value) => `${value.toLocaleString("en-US", { maximumFractionDigits: value < 100 ? 1 : 0 })} SAR`;

// Fills a <dl>. Uses textContent, so typed text is never read as HTML.
function setLines(id, lines) {
  $(id).replaceChildren(
    ...lines.map(([label, value, detail]) => {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const amount = document.createElement("dd");
      term.textContent = label;
      amount.textContent = value;
      if (detail) {
        const small = document.createElement("small");
        small.textContent = detail;
        term.append(small);
      }
      row.append(term, amount);
      return row;
    })
  );
}

/* The room */
const START = { room: "dorm", covered: 60, sun: 85, outside: 43, windowArea: 6, hours: 9 };
let state = { ...START };

const SLIDERS = [
  { key: "covered", id: "covered", format: (v) => `${v}%` },
  { key: "sun", id: "sun", format: (v) => `${v}%` },
  { key: "outside", id: "outside", format: (v) => `${v}°C` },
  { key: "windowArea", id: "window", format: (v) => `${v} m²` },
  { key: "hours", id: "hours", format: (v) => `${v} h` },
];
const NAMES = { dorm: "dorm room", home: "living room", car: "parked car" };
const roomButtons = [...document.querySelectorAll("[data-room]")];

function showRoom() {
  const now = simulate({ ...state, covered: state.covered / 100 });
  const full = simulate({ ...state, covered: 1 });
  const { profile } = full;
  const hasBill = full.kwh !== null;

  roomButtons.forEach((button) => button.setAttribute("aria-pressed", button.dataset.room === state.room));
  SLIDERS.forEach(({ key, id, format }) => {
    $(`${id}Input`).value = state[key];
    set(`${id}Output`, format(state[key]));
  });
  $("hoursInput").disabled = !hasBill;
  if (!hasBill) set("hoursOutput", "Not used");

  set("insideTemp", degrees(now.after));
  set("insideNote", `${degrees(now.before)} with no film`);

  const saving = hasBill
    ? `The AC uses ${number(full.kwh)} kWh less each month, about ${money(full.cost)}.`
    : "A car's AC runs on fuel, so there is no electricity bill to cut.";
  set("answer", `Cover the whole window and this ${NAMES[state.room]} is ${degrees(full.drop)} cooler. ${saving}`);

  const { peakSun, glassLetsIn, sunnyHours, daysPerMonth, acEfficiency, pricePerKwh } = ASSUMPTIONS;
  const lines = [
    ["Sun on the glass", `${number(full.heat / glassLetsIn)} W`, `${state.windowArea} m² × ${peakSun} W × ${state.sun}%`],
    ["Gets through plain glass", `${number(full.heat)} W`, `${glassLetsIn * 100}% of it`],
    ["Stopped by the film", `${number(full.blocked)} W`, `${Math.round(profile.filmEffect * 100)}% in a ${NAMES[state.room]}`],
  ];
  if (hasBill) {
    const hours = Math.min(state.hours, sunnyHours);
    lines.push(
      ["Electricity saved", `${number(full.kwh)} kWh`, `${number(full.blocked)} W × ${hours} sunny h × ${daysPerMonth} days ÷ ${acEfficiency}`],
      ["Money saved each month", money(full.cost), `${pricePerKwh} SAR per kWh`]
    );
  }
  lines.push(["Comfort", `${full.comfortBefore}% to ${full.comfortAfter}%`, "100% is a room at 24°C"]);
  setLines("working", lines);

  Scene.draw({
    room: state.room,
    covered: state.covered / 100,
    sun: state.sun / 100,
    outside: state.outside,
    windowArea: state.windowArea,
    inside: now.after,
    filmEffect: profile.filmEffect,
  });
}

let intro = 0;
const change = (values) => {
  cancelAnimationFrame(intro);
  state = { ...state, ...values };
  showRoom();
};
roomButtons.forEach((button) => button.addEventListener("click", () => change({ room: button.dataset.room })));
SLIDERS.forEach(({ key, id }) =>
  $(`${id}Input`).addEventListener("input", (event) => change({ [key]: Number(event.target.value) }))
);
$("resetBtn").addEventListener("click", () => change(START));
Scene.onDrag((covered) => change({ covered: Math.round(covered * 100) }));

// On arrival the film slides on once, to show that it moves.
function playIntro() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return showRoom();
  let began;
  const step = (time) => {
    began ??= time;
    const t = Math.min((time - began) / 1100, 1);
    state.covered = Math.round(START.covered * (1 - (1 - t) ** 3));
    showRoom();
    if (t < 1) intro = requestAnimationFrame(step);
  };
  state.covered = 0;
  showRoom();
  intro = requestAnimationFrame(step);
}

/* The visitor's own window */
const VERDICTS = {
  "Strong fit": ["Worth it", "A clear drop in heat, and it pays for itself in about two years or less."],
  "Good fit": ["Probably worth it", "It helps, but the drop is smaller or it takes longer to pay for itself."],
  "Weak fit": ["Hard to justify", "The saving is small next to the cost. A bigger, sunnier window gains more."],
  "Not needed": ["You don't need it", "The room is already at the temperature you want."],
};

function showRecommendation() {
  const form = $("caseForm");
  const wrong = [...form.querySelectorAll("input[type=number]")].find((input) => !input.value || !input.checkValidity());
  form.querySelectorAll("input").forEach((input) => input.setAttribute("aria-invalid", input === wrong));
  if (wrong) {
    set("fit", "Check one number");
    set("fitReason", `${wrong.getAttribute("aria-label")} should be from ${wrong.min} to ${wrong.max}.`);
    return setLines("fitLines", []);
  }

  const value = (id) => Number($(id).value);
  const result = recommend({
    width: value("calcWidth"),
    height: value("calcHeight"),
    currentTemp: value("currentTemp"),
    targetTemp: value("targetTemp"),
    hours: value("calcHours"),
    price: value("priceKwh"),
    coverage: $("coverageLevel").value,
  });
  const [title, reason] = VERDICTS[result.fit];
  set("fit", title);
  set("fitReason", reason);
  Scene.drawPlan(value("calcWidth"), value("calcHeight"));
  setLines(
    "fitLines",
    result.drop > 0
      ? [
          [`Your ${$("placeName").value.trim() || "room"} with film`, degrees(result.newTemp)],
          [`${result.area.toFixed(1)} m² of film`, money(result.filmCost)],
          ["Saved each month", money(result.saving)],
          ["Pays for itself in", `${result.paybackMonths} months`],
        ]
      : []
  );
}
$("caseForm").addEventListener("input", showRecommendation);
$("caseForm").addEventListener("submit", (event) => event.preventDefault());

/* The quote. A demo: nothing is sent or stored. */
const CITIES = "Riyadh,Jeddah,Dammam,Khobar,Dhahran,Makkah,Madinah,Taif,Abha,Khamis Mushait,Tabuk,Hail,Buraidah,Unaizah,Al Ahsa,Jubail,Yanbu,Najran,Jazan,Al Baha,Sakaka,Arar";
CITIES.split(",").forEach((city) => $("serviceCity").add(new Option(city, city)));

const phone = $("servicePhone");
const delivery = $("deliveryOption");
const latinDigits = (text) => text.replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));

function checkService() {
  const digits = latinDigits(phone.value).replace(/[\s-]/g, "");
  phone.setCustomValidity(!digits || /^05\d{8}$/.test(digits) ? "" : "Enter 10 digits starting with 05.");

  const service = SERVICES[$("serviceType").value];
  $("packageSize").disabled = Boolean(service && !service.film);
  delivery.setCustomValidity(
    service?.delivery && delivery.value === "none" ? "This service includes delivery. Choose how to receive it." : ""
  );
}
$("serviceForm").addEventListener("input", checkService);

function visitTime(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ");
}

$("serviceForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const plan = planService({
    type: $("serviceType").value,
    windows: Number($("serviceWindows").value),
    area: Number($("serviceArea").value),
    speed: $("serviceSpeed").value,
    delivery: delivery.value,
    size: $("packageSize").value,
    careKit: $("serviceWarranty").checked,
  });

  const date = new Date();
  date.setDate(date.getDate() + plan.days);
  const day = date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const rolls = plan.rolls ? ` ${plan.rolls} ${plan.packageLabel.toLowerCase()}${plan.rolls > 1 ? "s" : ""}.` : "";
  const visit = plan.minutes ? ` The visit takes about ${visitTime(plan.minutes)}.` : "";

  set("slipTitle", plan.service.label);
  set("slipText", `For ${$("serviceName").value.trim()} in ${$("serviceAddress").value.trim()}, ${$("serviceCity").value}, by ${day}.`);
  setLines("slipLines", [...plan.lines.map(([label, amount]) => [label, money(amount)]), ["Total", money(plan.quote)]]);
  $("slipLines").classList.add("filled");
  set("slipFoot", `${plan.totalArea.toFixed(1)} m² of glass.${rolls}${visit} No order was placed.`);
  if (matchMedia("(max-width: 860px)").matches) $("slipTitle").scrollIntoView({ block: "center" });
});

playIntro();
showRecommendation();

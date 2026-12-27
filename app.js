const { ASSUMPTIONS, simulate, recommend, planService } = window.Zelli;
const $ = (id) => document.getElementById(id);
const set = (id, text) => ($(id).textContent = text);
const value = (id) => Number($(id).value);

const degrees = (n) => `${n.toFixed(1)}°`;
const whole = (n) => Math.round(n).toLocaleString("en-US");

const watts = (n) => `${whole(n)} W`;

/* The big window: a dorm room on a hot day */
const EXAMPLE = { room: "dorm", sun: 85, outside: 43, windowArea: 6, hours: 9 };
const example = simulate(EXAMPLE);
set(
  "exampleNote",
  `The window at the top is a dorm room with ${EXAMPLE.windowArea} m² of glass on a ${EXAMPLE.outside}° day. It reaches ${degrees(example.before)} with no film and ${degrees(example.after)} with the whole window covered.`
);

Film.start(52, (covered) => {
  const { after, drop } = simulate({ ...EXAMPLE, covered: covered / 100 });
  const cooler = degrees(drop);
  const note = cooler === "0.0°" ? "Without film. Estimated." : `${cooler} cooler. Estimated.`;
  if ($("insideTemp").textContent !== degrees(after)) set("insideTemp", degrees(after));
  if ($("insideNote").textContent !== note) set("insideNote", note);
  $("edge").setAttribute("aria-valuetext", `${Math.round(covered)}% covered, ${degrees(after)} inside`);
});

/* The visitor's own window */
const FIELDS = {
  calcWidth: "The width",
  calcHeight: "The height",
  currentTemp: "The temperature now",
  calcHours: "AC hours",
  priceKwh: "The electricity price",
  targetTemp: "The AC temperature",
};

const isWrong = (id) => !$(id).value || $(id).validity.rangeUnderflow || $(id).validity.rangeOverflow;

// The first number that is missing or out of range, marked so it shows.
function findWrong(ids) {
  const wrong = ids.find(isWrong);
  ids.forEach((id) => $(id).setAttribute("aria-invalid", id === wrong));
  return wrong;
}

function outcome({ drop, saving, fit }) {
  if (drop === 0) return "Already cool enough without film.";
  return `Saves about ${whole(saving)} SAR a month. ${fit === "Weak fit" ? "Hard to justify." : "Estimated."}`;
}

function showWindow() {
  const wrong = findWrong(Object.keys(FIELDS));
  if (wrong) {
    Motion.clear($("newTemp"), "–");
    set("costNote", "");
    set("answer", `${FIELDS[wrong]} should be from ${$(wrong).min} to ${$(wrong).max}.`);
    return showPrice();
  }
  const coverage = value("coverageLevel");
  const result = recommend({
    width: value("calcWidth"),
    height: value("calcHeight"),
    currentTemp: value("currentTemp"),
    targetTemp: value("targetTemp"),
    hours: value("calcHours"),
    price: value("priceKwh"),
    coverage: $("coverageLevel").value,
  });
  Motion.count($("newTemp"), result.newTemp, degrees);
  set("answer", outcome(result));
  const payback = result.paybackMonths ? ` and pays for itself in about ${result.paybackMonths} months, before fitting and delivery` : "";
  set("costNote", `The film costs about ${whole(result.filmCost)} SAR${payback}.`);
  // Very narrow or very wide windows are drawn a little less so, to leave room for the numbers.
  $("pane").style.setProperty("--shape", Math.min(Math.max(value("calcWidth") / value("calcHeight"), 1), 2.2));

  const sun = result.area * ASSUMPTIONS.peakSun * ASSUMPTIONS.typicalSun;
  const glass = sun * ASSUMPTIONS.glassLetsIn;
  const room = glass * (1 - coverage * ASSUMPTIONS.blockedAtFullCoverage);
  set("heatTitle", `${Math.round((1 - room / glass) * 100)}% less heat gets in.`);
  Motion.count($("heatSun"), sun, watts);
  Motion.count($("heatGlass"), glass, watts);
  Motion.count($("heatRoom"), room, watts);
  $("heat").style.setProperty("--glass", glass / sun);
  $("heat").style.setProperty("--room", room / sun);
  showPrice();
}

/* An example price for that window. Nothing is sent or stored. */
function noPrice(reason) {
  Motion.clear($("total"), "–");
  set("priceNote", reason);
  set("priceLines", "");
}

function showPrice() {
  const windows = value("windows");
  set("windowsWord", windows === 1 ? "window," : "windows,");
  if (findWrong(["windows"])) return noPrice("Choose from 1 to 30 windows.");
  if (isWrong("calcWidth") || isWrong("calcHeight")) return noPrice("Enter the size of your window above.");

  const type = $("service").value;
  const plan = planService({
    type,
    windows,
    area: value("calcWidth") * value("calcHeight"),
    speed: $("speed").value,
    delivery: type === "measure" ? "none" : "standard",
    size: "medium",
  });
  const lines = plan.lines.map(([label, amount], i) => `${i ? label.toLowerCase() : label} ${whole(amount)}`);
  const film = plan.service.film ? ` The film is ${plan.totalArea.toFixed(1)} m² of smart film.` : "";
  Motion.count($("total"), plan.quote, whole);
  set("priceNote", "Example price. Nothing is ordered.");
  set("priceLines", `${lines.join(", ")} SAR.${film}`);
}

$("window").addEventListener("input", showWindow);
$("price").addEventListener("input", showPrice);
for (const id of ["window", "price"]) $(id).addEventListener("submit", (event) => event.preventDefault());
showWindow();

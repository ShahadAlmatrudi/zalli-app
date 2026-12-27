const { ASSUMPTIONS, simulate, recommend, planService } = window.Zelli;
const $ = (id) => document.getElementById(id);
const set = (id, text) => ($(id).textContent = text);
const value = (id) => Number($(id).value);

const degrees = (n) => `${n.toFixed(1)}°`;
const whole = (n) => Math.round(n).toLocaleString("en-US");

/* The big window: a dorm room on a 43° day */
const EXAMPLE = { room: "dorm", sun: 85, outside: 43, windowArea: 6, hours: 9 };

Film.start(52, (covered) => {
  const { before, after } = simulate({ ...EXAMPLE, covered: covered / 100 });
  set("insideTemp", degrees(after));
  set("insideNote", `inside, with film on ${Math.round(covered)}% of the window. ${degrees(before)} with none. Estimated for a dorm room on a ${EXAMPLE.outside}° day.`);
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

function outcome({ drop, filmCost, saving, paybackMonths, fit }) {
  if (drop === 0) return `The AC already keeps this room at ${value("targetTemp")}°, so the film has nothing to do.`;
  const verdict = fit === "Weak fit" ? " That is hard to justify. A bigger, sunnier window gains more." : "";
  return `The film costs about ${whole(filmCost)} SAR and takes about ${whole(saving)} SAR a month off the electricity. It pays for itself in about ${paybackMonths} months, not counting fitting or delivery.${verdict}`;
}

function showWindow() {
  const wrong = findWrong(Object.keys(FIELDS));
  if (wrong) {
    set("newTemp", "–");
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
  set("newTemp", degrees(result.newTemp));
  set("answer", outcome(result));
  // Very narrow or very wide windows are drawn a little less so, to leave room for the numbers.
  $("pane").style.setProperty("--shape", Math.min(Math.max(value("calcWidth") / value("calcHeight"), 1), 2.2));

  const sun = result.area * ASSUMPTIONS.peakSun * ASSUMPTIONS.typicalSun;
  const glass = sun * ASSUMPTIONS.glassLetsIn;
  const room = glass * (1 - coverage * ASSUMPTIONS.blockedAtFullCoverage);
  set("heatTitle", `The film stops ${whole(glass - room)} of the ${whole(glass)} watts that plain glass lets in.`);
  set("heatSun", `${whole(sun)} W`);
  set("heatGlass", `${whole(glass)} W`);
  set("heatRoom", `${whole(room)} W`);
  $("heat").style.setProperty("--glass", glass / sun);
  $("heat").style.setProperty("--room", room / sun);
  showPrice();
}

/* An example price for that window. Nothing is sent or stored. */
function showPrice() {
  const windows = value("windows");
  set("windowsWord", windows === 1 ? "window," : "windows,");
  if (findWrong(["windows"])) {
    set("total", "–");
    return set("priceLines", "Choose from 1 to 30 windows.");
  }
  if (isWrong("calcWidth") || isWrong("calcHeight")) {
    set("total", "–");
    return set("priceLines", "Enter the size of your window above to see a price.");
  }
  const type = $("service").value;
  const plan = planService({
    type,
    windows,
    area: value("calcWidth") * value("calcHeight"),
    speed: $("speed").value,
    delivery: type === "measure" ? "none" : "standard",
    size: "medium",
  });
  const film = plan.service.film ? ` For ${plan.totalArea.toFixed(1)} m² of smart film.` : "";
  set("total", whole(plan.quote));
  const lines = plan.lines.map(([label, amount], i) => `${i ? label.toLowerCase() : label} ${whole(amount)}`);
  set("priceLines", `${lines.join(", ")}.${film} Example prices, nothing is ordered.`);
}

$("window").addEventListener("input", showWindow);
$("price").addEventListener("input", showPrice);
for (const id of ["window", "price"]) $(id).addEventListener("submit", (event) => event.preventDefault());
showWindow();

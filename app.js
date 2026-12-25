const { simulate, recommend, planService, SERVICES } = window.Zalli;
const $ = (id) => document.getElementById(id);
const set = (id, text) => ($(id).textContent = text);

const degrees = (value) => `${value.toFixed(1)}°C`;
const money = (value) => `${value.toLocaleString("en-US", { maximumFractionDigits: value < 100 ? 1 : 0 })} SAR`;

/* Live simulation */
const START = { room: "dorm", sun: 85, outside: 43, windowArea: 6, hours: 9 };
let state = { ...START };

const SLIDERS = [
  { key: "sun", input: "sunInput", output: "sunOutput", format: (v) => `${v}%` },
  { key: "outside", input: "outsideInput", output: "outsideOutput", format: (v) => `${v}°C` },
  { key: "windowArea", input: "windowInput", output: "windowOutput", format: (v) => `${v} m²` },
  { key: "hours", input: "hoursInput", output: "hoursOutput", format: (v) => `${v} h` },
];
const chips = [...document.querySelectorAll("[data-room]")];

function showSimulation() {
  const result = simulate(state);
  const { profile } = result;

  chips.forEach((chip) => {
    const active = chip.dataset.room === state.room;
    chip.classList.toggle("active", active);
    chip.setAttribute("aria-pressed", active);
  });
  SLIDERS.forEach(({ key, input, output, format }) => {
    $(input).value = state[key];
    set(output, format(state[key]));
  });

  set("scenarioLabel", profile.label);
  set("beforeTemp", degrees(result.before));
  set("afterTemp", degrees(result.after));
  set("tempDrop", degrees(result.drop));
  set("comfortScore", `${result.comfortAfter}%`);
  set("comfortNote", `${result.comfortBefore}% without the film`);

  const hasBill = result.kwh !== null;
  set("kwhSaved", hasBill ? `${Math.round(result.kwh)} kWh` : "Not estimated");
  set("costSaved", hasBill ? money(result.cost) : "Not estimated");
  set("kwhNote", hasBill ? "Each month" : "A car's AC runs on fuel");
  set("costNote", hasBill ? "At 0.18 SAR per kWh" : "A car has no electricity bill");
  $("hoursInput").disabled = !hasBill;

  set("gaugeValue", `${result.comfortAfter}%`);
  set("heatBlocked", `${Math.round(profile.filmEffect * 100)}%`);
  set("phoneCost", hasBill ? money(result.cost) : "None");
  set("bestPlace", profile.bestPlace);

  // The drawings follow the numbers: stronger sun, more heat inside.
  document.documentElement.style.setProperty("--sun", state.sun / 100);
  $("gauge").style.setProperty("--comfort", result.comfortAfter);
}

chips.forEach((chip) =>
  chip.addEventListener("click", () => {
    state.room = chip.dataset.room;
    showSimulation();
  })
);
SLIDERS.forEach(({ key, input }) =>
  $(input).addEventListener("input", (event) => {
    state[key] = Number(event.target.value);
    showSimulation();
  })
);
$("resetBtn").addEventListener("click", () => {
  state = { ...START };
  showSimulation();
});

/* Recommendation */
const REASONS = {
  "Strong fit": "The film cools this room noticeably and pays for itself in about two years or less.",
  "Good fit": "The film helps here, but the drop is smaller or it takes longer to pay for itself.",
  "Weak fit": "The saving is small compared with the cost. A bigger, sunnier window would gain more.",
  "Not needed": "The room is already at or below the target temperature, so the film has nothing to improve.",
};

function showRecommendation() {
  const number = (id) => Number($(id).value);
  const name = $("placeName").value.trim() || "This room";
  const result = recommend({
    width: number("calcWidth"),
    height: number("calcHeight"),
    currentTemp: number("currentTemp"),
    targetTemp: number("targetTemp"),
    hours: number("calcHours"),
    price: number("priceKwh"),
    coverage: $("coverageLevel").value,
  });

  set("reportStatus", result.fit);
  set("reportTitle", name);
  set("reportSummary", REASONS[result.fit]);
  set("filmArea", `${result.area.toFixed(1)} m²`);
  set("newTemp", degrees(result.newTemp));
  set("monthlySaving", money(result.saving));
  set("payback", result.paybackMonths ? `${result.paybackMonths} months` : "None");
  $("recommendationFill").style.width = `${result.score}%`;
  set(
    "talkingPoint",
    result.drop > 0
      ? `${name} needs ${result.area.toFixed(1)} m² of film, about ${money(result.filmCost)}. It could be ${result.drop.toFixed(1)}°C cooler and save about ${money(result.saving)} on electricity each month.`
      : `${name} does not need the film at these temperatures.`
  );
}

$("caseForm").addEventListener("submit", (event) => {
  event.preventDefault();
  showRecommendation();
});
$("clearCaseBtn").addEventListener("click", () => {
  $("caseForm").querySelectorAll("input").forEach((input) => (input.value = ""));
  set("reportStatus", "Waiting");
  set("reportTitle", "Enter the room details");
  set("reportSummary", "Fill in the form, then choose Generate report.");
  ["filmArea", "newTemp", "monthlySaving", "payback"].forEach((id) => set(id, "--"));
  $("recommendationFill").style.width = "0%";
  set("talkingPoint", "The explanation will appear here.");
  $("placeName").focus();
});

/* Service plan. A demo: nothing is sent or stored. */
const serviceForm = $("serviceForm");
const phone = $("servicePhone");
const delivery = $("deliveryOption");

const latinDigits = (text) => text.replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit));

function checkService() {
  const digits = latinDigits(phone.value).replace(/[\s-]/g, "");
  phone.setCustomValidity(!digits || /^05\d{8}$/.test(digits) ? "" : "Enter 10 digits starting with 05.");

  const needsDelivery = SERVICES[$("serviceType").value]?.delivery;
  delivery.setCustomValidity(
    needsDelivery && delivery.value === "none" ? "This service includes delivery. Choose how to receive it." : ""
  );
}
serviceForm.addEventListener("input", checkService);

function visitTime(minutes) {
  if (minutes === 0) return "No visit";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, rest && `${rest} min`].filter(Boolean).join(" ");
}

serviceForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = $("serviceName").value.trim();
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
  const day = date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  set("serviceBadge", "Ready");
  set("serviceTitle", plan.service.label);
  set("serviceSummary", `For ${name}, ${$("serviceAddress").value.trim()}, ${$("serviceCity").value}.`);
  set("serviceTotalArea", `${plan.totalArea.toFixed(1)} m²`);
  set("serviceTime", visitTime(plan.minutes));
  set("deliveryFee", plan.deliveryFee ? money(plan.deliveryFee) : "Free");
  set("serviceQuote", money(plan.quote));
  set("serviceDate", day);
  set("packageLabel", plan.rolls ? `${plan.rolls} × ${plan.packageLabel}` : "No film");
  set(
    "serviceTalkingPoint",
    plan.rolls
      ? `${plan.totalArea.toFixed(1)} m² of glass needs ${plan.rolls} ${plan.packageLabel.toLowerCase()}${plan.rolls > 1 ? "s" : ""}. Planned for ${day}.`
      : `A visit to measure ${$("serviceWindows").value} windows, planned for ${day}.`
  );
  set("serviceOrderId", `ZL-${Math.floor(10000 + Math.random() * 90000)}`);
  $("serviceConfirmation").hidden = false;
  $("serviceNextSteps").hidden = false;
});

showSimulation();
showRecommendation();

// ZALLI estimates. A simplified model, not a measurement.
//
// 1. Sun heat entering = window area x sunlight x share the glass lets in
// 2. The film blocks part of that heat
// 3. Less heat in means a cooler room and less work for the AC
(function (root) {
  const ASSUMPTIONS = {
    peakSun: 500, // W per m2 on a window, averaged over sunny hours at 100% sunlight
    glassLetsIn: 0.8, // share of sun heat that passes plain glass
    acEfficiency: 2.8, // units of heat an AC removes per unit of electricity
    sunnyHours: 9, // the film saves nothing after sunset
    daysPerMonth: 30,
    maxRise: 30, // °C, the most the sun can add on its own
    comfortTemp: 24, // °C
    pricePerKwh: 0.18, // SAR
    typicalSun: 0.8, // sunlight used where the form does not ask for it
    blockedAtFullCoverage: 0.55, // share of heat blocked if the film covered 100%
  };

  const ROOMS = {
    dorm: {
      label: "Dorm room",
      bestPlace: "Dorm windows",
      baseTemp: 25, // °C with no sun
      outsideShare: 0.1, // how much of the outside heat gets in
      heatLoss: 220, // W the room loses per °C, higher for bigger rooms
      filmEffect: 0.42, // share of sun heat the film blocks
      hasElectricBill: true,
    },
    car: {
      label: "Parked car",
      bestPlace: "Car glass",
      baseTemp: 30,
      outsideShare: 1, // a parked car starts at the outside temperature
      heatLoss: 60,
      filmEffect: 0.48,
      hasElectricBill: false, // a car's AC runs on fuel
    },
    home: {
      label: "Home room",
      bestPlace: "Living room",
      baseTemp: 24,
      outsideShare: 0.08,
      heatLoss: 350,
      filmEffect: 0.38,
      hasElectricBill: true,
    },
  };

  // Heat through the glass, in watts. sun goes from 0 to 1.
  const sunHeat = (area, sun) => area * sun * ASSUMPTIONS.peakSun * ASSUMPTIONS.glassLetsIn;

  // How much that heat warms the room. It levels off: a hot room also loses heat faster.
  const warming = (watts, heatLoss) =>
    ASSUMPTIONS.maxRise * (1 - Math.exp(-watts / (heatLoss * ASSUMPTIONS.maxRise)));

  // Electricity the AC no longer needs each month.
  const monthlyKwh = (blockedWatts, acHours) =>
    (blockedWatts * Math.min(acHours, ASSUMPTIONS.sunnyHours) * ASSUMPTIONS.daysPerMonth) /
    ASSUMPTIONS.acEfficiency /
    1000;

  // 100 at 24°C, falling as the room gets warmer.
  const comfort = (temp) => {
    const above = Math.max(temp - ASSUMPTIONS.comfortTemp, 0);
    return Math.round(100 * Math.exp(-((above / 14) ** 2)));
  };

  // covered is how much of the window has film on it, from 0 to 1.
  function simulate({ room, sun, outside, windowArea, hours, covered = 1 }) {
    const profile = ROOMS[room];
    const heat = sunHeat(windowArea, sun / 100);
    const blocked = heat * profile.filmEffect * covered;
    const noSun = profile.baseTemp + Math.max(outside - profile.baseTemp, 0) * profile.outsideShare;

    const before = noSun + warming(heat, profile.heatLoss);
    const after = noSun + warming(heat - blocked, profile.heatLoss);
    const kwh = profile.hasElectricBill ? monthlyKwh(blocked, hours) : null;

    return {
      profile,
      heat,
      blocked,
      before,
      after,
      drop: before - after,
      kwh,
      cost: kwh === null ? null : kwh * ASSUMPTIONS.pricePerKwh,
      comfortBefore: comfort(before),
      comfortAfter: comfort(after),
    };
  }

  // Demo prices in SAR.
  const FILM_PRICE = { "0.65": 45, "0.78": 56, "0.88": 75 };

  function recommend({ width, height, currentTemp, targetTemp, hours, price, coverage }) {
    const area = width * height;
    const heat = sunHeat(area, ASSUMPTIONS.typicalSun);
    const blocked = Number(coverage) * ASSUMPTIONS.blockedAtFullCoverage;
    const loss = ROOMS.dorm.heatLoss;

    const possibleDrop = warming(heat, loss) - warming(heat * (1 - blocked), loss);
    // The AC stops at the target, so the film cannot take the room below it.
    const drop = Math.min(possibleDrop, Math.max(currentTemp - targetTemp, 0));

    const saving = drop > 0 ? monthlyKwh(heat * blocked, hours) * price : 0;
    const filmCost = area * FILM_PRICE[coverage];
    const paybackMonths = saving > 0 ? Math.ceil(filmCost / saving) : null;

    // Half for the temperature drop, half for paying back within two years.
    const score = Math.round(
      50 * Math.min(drop / 4, 1) + (paybackMonths ? 50 * Math.min(24 / paybackMonths, 1) : 0)
    );
    const fit = drop === 0 ? "Not needed" : score >= 70 ? "Strong fit" : score >= 45 ? "Good fit" : "Weak fit";

    return { area, drop, newTemp: currentTemp - drop, saving, filmCost, paybackMonths, score, fit };
  }

  const SERVICES = {
    delivery: { label: "Product delivery", film: true, delivery: true },
    deliveryInstall: { label: "Delivery and installation", film: true, install: true, delivery: true },
    measure: { label: "Measurement visit", visitFee: 50 },
    install: { label: "Film installation", film: true, install: true },
    replace: { label: "Film replacement", film: true, install: true, extraPerM2: 10 },
    protect: { label: "Film and window protection", film: true, install: true, extraPerM2: 20 },
  };
  const SPEEDS = { standard: { days: 3, fee: 0 }, fast: { days: 1, fee: 60 }, urgent: { days: 0, fee: 120 } };
  const DELIVERY_FEES = { none: 0, pickup: 0, standard: 25, express: 45 };
  const PACKAGES = {
    small: { label: "Small roll", covers: 5 },
    medium: { label: "Medium roll", covers: 15 },
    large: { label: "Large roll", covers: 40 },
  };
  const INSTALL_PER_M2 = 25;
  const CARE_KIT = 40;

  function planService({ type, windows, area, speed, delivery, size, careKit }) {
    const service = SERVICES[type];
    const totalArea = windows * area;
    const rolls = service.film ? Math.ceil(totalArea / PACKAGES[size].covers) : 0;

    const lines = [
      ["Film", service.film ? totalArea * FILM_PRICE["0.78"] : 0],
      ["Installation", service.install ? totalArea * INSTALL_PER_M2 : 0],
      [type === "replace" ? "Removing old film" : "Window protection", totalArea * (service.extraPerM2 || 0)],
      ["Measuring visit", service.visitFee || 0],
      ["Faster visit", SPEEDS[speed].fee],
      ["Delivery", DELIVERY_FEES[delivery]],
      ["Cleaning kit and care check", careKit ? CARE_KIT : 0],
    ].filter(([, amount]) => amount > 0);
    const quote = lines.reduce((sum, [, amount]) => sum + amount, 0);

    let minutes = 0;
    if (type === "measure") minutes = 20 + windows * 5;
    else if (service.install) minutes = 30 + Math.ceil(totalArea * 15);

    return {
      service,
      totalArea,
      rolls,
      lines,
      quote,
      minutes,
      deliveryFee: DELIVERY_FEES[delivery],
      days: SPEEDS[speed].days,
      packageLabel: PACKAGES[size].label,
    };
  }

  const api = { ASSUMPTIONS, ROOMS, SERVICES, simulate, recommend, planService };
  if (typeof module !== "undefined") module.exports = api;
  else root.Zalli = api;
})(typeof window === "undefined" ? globalThis : window);

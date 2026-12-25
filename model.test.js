const test = require("node:test");
const assert = require("node:assert/strict");
const { simulate, recommend, planService } = require("./model.js");

const dorm = { room: "dorm", sun: 85, outside: 43, windowArea: 6, hours: 9 };
const room = { width: 2.4, height: 1.8, currentTemp: 34, targetTemp: 25, hours: 10, price: 0.18, coverage: "0.78" };

test("the film always lowers the temperature and raises comfort", () => {
  for (const name of ["dorm", "car", "home"])
    for (const sun of [40, 70, 100])
      for (const outside of [28, 40, 50])
        for (const windowArea of [1, 6, 14]) {
          const r = simulate({ ...dorm, room: name, sun, outside, windowArea });
          assert.ok(r.after < r.before && r.drop > 0 && r.drop < 15);
          assert.ok(r.comfortAfter >= r.comfortBefore && r.comfortAfter <= 100);
          assert.ok(r.before < 81 && r.after >= 24);
        }
});

test("more sun, glass or AC time saves more, up to the sunny hours", () => {
  const base = simulate(dorm).kwh;
  assert.ok(simulate({ ...dorm, sun: 100 }).kwh > base);
  assert.ok(simulate({ ...dorm, windowArea: 8 }).kwh > base);
  assert.ok(simulate({ ...dorm, hours: 5 }).kwh < base);
  assert.equal(simulate({ ...dorm, hours: 18 }).kwh, base);
});

test("monthly electricity matches a calculation by hand", () => {
  // 6 m2 x 0.85 x 500 W x 0.8 x 42% x 9 h x 30 days / 2.8 / 1000
  assert.ok(Math.abs(simulate(dorm).kwh - 82.62) < 0.01);
});

test("a car has no electricity bill", () => assert.equal(simulate({ ...dorm, room: "car" }).cost, null));

test("the recommendation never cools below the target", () => {
  assert.equal(recommend({ ...room, currentTemp: 26 }).newTemp >= 25, true);
  const cool = recommend({ ...room, currentTemp: 24 });
  assert.equal(cool.fit, "Not needed");
  assert.equal(cool.saving, 0);
  assert.equal(cool.paybackMonths, null);
});

test("a service quote adds up", () => {
  const plan = planService({ type: "deliveryInstall", windows: 4, area: 2, speed: "fast", delivery: "standard", size: "small", careKit: true });
  assert.equal(plan.quote, 8 * 56 + 8 * 25 + 60 + 25 + 40);
  assert.equal(plan.rolls, 2);
  assert.equal(planService({ type: "measure", windows: 4, area: 2, speed: "standard", delivery: "none", size: "small" }).quote, 50);
});

test("half the window covered gives part of the drop", () => {
  const half = simulate({ ...dorm, covered: 0.5 });
  const full = simulate(dorm);
  assert.ok(half.drop > 0 && half.drop < full.drop);
  assert.equal(simulate({ ...dorm, covered: 0 }).drop, 0);
});

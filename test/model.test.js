import test from "node:test";
import assert from "node:assert/strict";
import {
  affixSlots,
  analyse,
  buildPool,
  gearPower,
  reforgeCost,
  scoreSet,
} from "../src/engine/model.js";

const DEFAULTS = {
  kind: "weapon",
  tags: [],
  level: 7,
  quality: "Plus",
  basePrice: 2000,
  rerolls: 0,
  budget: 20000,
  goldValue: 1,
  majorChance: 0.3,
  current: ["back_damage", "poison_damage", "slow_damage"],
  coverage: {
    fire: 0.65,
    oilfire: 0,
    bleed: 0.2,
    poison: 0.15,
    shock: 0,
    freeze: 0,
    slow: 0.1,
    root: 0,
    stun: 0.1,
  },
  weights: { dotWeight: 0.6, utilWeight: 1, riskAversion: 1 },
  variant: "additive",
};

const near = (actual, expected, eps = 1e-9) =>
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${actual} is not within ${eps} of ${expected}`
  );

test("reforge cost rounds the product down to tens", () => {
  assert.equal(reforgeCost("Plus", 2000, 7, 1), 1220);
  assert.equal(reforgeCost("Plus", 2000, 7, 2), 2040);
});

test("gear power maps to the affix slot table", () => {
  assert.equal(gearPower(7, "Plus"), 9);
  assert.equal(affixSlots(9), 3);
  assert.equal(affixSlots(1), 0);
  assert.equal(affixSlots(21), 6);
});

test("default roll sits below the threshold", () => {
  const result = analyse(DEFAULTS);
  near(result.u, 1.45);
  assert.equal(result.slots, 3);
  assert.equal(result.affordable, 6);
  assert.equal(result.nextCost, 1220);
  assert.equal(result.totalCost, 16660);
  assert.ok(result.tau > result.u);
  assert.ok(result.tau > 2.7 && result.tau < 2.9);
});

test("an unaffordable reforge removes the threshold", () => {
  const result = analyse({ ...DEFAULTS, budget: 0 });
  assert.equal(result.affordable, 0);
  assert.equal(result.tau, -Infinity);
  assert.equal(result.surplus, null);
});

test("gold value lowers the threshold", () => {
  const cheap = analyse({ ...DEFAULTS, budget: 1e6, goldValue: 0 });
  const dear = analyse({ ...DEFAULTS, budget: 1e6, goldValue: 3 });
  assert.ok(dear.tau < cheap.tau);
});

test("multiplicative stacking scores amplifiers differently", () => {
  const additive = analyse({ ...DEFAULTS, variant: "additive" });
  const multiplicative = analyse({ ...DEFAULTS, variant: "multiplicative" });
  assert.ok(multiplicative.u > additive.u);
});

test("scoreSet keeps uncovered amplifiers at zero", () => {
  const coverage = { ...DEFAULTS.coverage, poison: 0 };
  const score = scoreSet(
    ["poison_damage"],
    coverage,
    DEFAULTS.weights,
    "additive"
  );
  near(score, 1);
});

test("scoreSet ignores off-model modifiers", () => {
  const base = scoreSet(
    ["back_damage", "poison_damage"],
    DEFAULTS.coverage,
    DEFAULTS.weights,
    "additive"
  );
  const withExtra = scoreSet(
    ["back_damage", "poison_damage", "x:Biters crawl from the dead"],
    DEFAULTS.coverage,
    DEFAULTS.weights,
    "additive"
  );
  near(withExtra, base);
});

test("tags gate the pool both ways", () => {
  const pool = buildPool("weapon", ["Shield"]);
  const ids = new Set(pool.minors.map((a) => a.id));
  assert.ok(ids.has("bleed_on_parry"));
  assert.ok(!ids.has("back_damage"));
});
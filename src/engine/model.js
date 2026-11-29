import { MULTIPLIERS } from "./multipliers.js";
import { AFFIXES, AFFIX_BY_ID } from "./affixes.js";

export const QUALITIES = [
  { id: "Basic", label: "Basic", bonus: 0 },
  { id: "Plus", label: "+", bonus: 2 },
  { id: "PlusPlus", label: "++", bonus: 4 },
  { id: "S", label: "S", bonus: 6 },
  { id: "L", label: "L", bonus: 6 },
];

export const STATUSES = [
  { id: "fire", label: "Burning" },
  { id: "oilfire", label: "Burning oil" },
  { id: "bleed", label: "Bleeding" },
  { id: "poison", label: "Poisoned" },
  { id: "shock", label: "Electrified" },
  { id: "freeze", label: "Frozen" },
  { id: "slow", label: "Slowed" },
  { id: "root", label: "Rooted" },
  { id: "stun", label: "Stunned" },
];

const SLOTS = {
  1: 0, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 3, 9: 3, 10: 3,
  11: 4, 12: 4, 13: 4, 14: 5, 15: 5, 16: 5, 17: 6, 18: 6, 19: 6, 20: 6, 21: 6,
};

export function gearPower(level, qualityId) {
  const q = QUALITIES.find((x) => x.id === qualityId);
  return level + (q ? q.bonus : 0);
}

export function affixSlots(gp) {
  return SLOTS[Math.min(21, Math.max(1, gp))] ?? 6;
}

export function reforgeBasePrice(basePrice, level) {
  return basePrice + 100 * (level - 1);
}

const harmonic = (n) => {
  let h = 0;
  for (let i = 1; i <= n; i++) h += 1 / i;
  return h;
};
const H30 = harmonic(30);

export function multiplierAt(qualityId, n) {
  const arr = MULTIPLIERS[qualityId] || MULTIPLIERS.Basic;
  if (n <= 30) return arr[n - 1];
  return arr[29] + 0.9 * (harmonic(n) - H30);
}

export function reforgeCost(qualityId, basePrice, level, n) {
  const price = reforgeBasePrice(basePrice, level);
  return Math.floor((price * multiplierAt(qualityId, n)) / 10) * 10;
}

export function classAllowed(affix, kind) {
  if (affix.cls == null) return false;
  if (kind === "weapon") return affix.cls === 0 || affix.cls === 2;
  return affix.cls === 1 || affix.cls === 2;
}

export function buildPool(kind, tags) {
  const tagSet = new Set(tags);
  const legal = (a) =>
    a.weight > 0 &&
    classAllowed(a, kind) &&
    a.req.every((t) => tagSet.has(t)) &&
    a.forb.every((t) => !tagSet.has(t));
  const minors = AFFIXES.filter((a) => legal(a) && a.tier === "minor");
  const majors = AFFIXES.filter((a) => legal(a) && a.tier === "major");
  const key = `${kind}|${[...tags].sort().join(",")}`;
  return { minors, majors, key };
}

const conflict = (a, b) =>
  a.forbAffix.includes(b.id) || b.forbAffix.includes(a.id);

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted(list, weights, rng) {
  let total = 0;
  for (const w of weights) total += w;
  let r = rng() * total;
  for (let i = 0; i < list.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return list.length - 1;
}

const sampleCache = new Map();

export function getSamples(pool, slots, majorChance, count = 15000) {
  const chance = Math.min(1, Math.max(0, majorChance || 0));
  const key = `${pool.key}|${slots}|${Math.round(chance * 100)}|${count}`;
  const hit = sampleCache.get(key);
  if (hit) return hit;

  const { minors, majors } = pool;
  const rng = mulberry32(hashSeed(key));
  const sets = new Array(count);
  const minorWeights = minors.map((a) => a.weight);
  const majorWeights = majors.map((a) => a.weight);

  for (let s = 0; s < count; s++) {
    const chosen = [];
    const taken = new Set();

    // Major pass: at most one, drawn from its own Weight column.
    if (slots > 0 && majors.length && rng() < chance) {
      const pick = pickWeighted(majors, majorWeights, rng);
      chosen.push(majors[pick].id);
    }

    // Minor pass fills the remaining slots.
    while (chosen.length < slots) {
      const eligible = [];
      const weights = [];
      for (let i = 0; i < minors.length; i++) {
        if (taken.has(i)) continue;
        const a = minors[i];
        if (chosen.some((id) => conflict(a, AFFIX_BY_ID.get(id)))) continue;
        eligible.push(i);
        weights.push(minorWeights[i]);
      }
      if (!eligible.length) break;
      const pick = eligible[pickWeighted(eligible, weights, rng)];
      taken.add(pick);
      chosen.push(minors[pick].id);
    }

    sets[s] = chosen;
  }

  if (sampleCache.size > 24) sampleCache.clear();
  sampleCache.set(key, sets);
  return sets;
}

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export function affixValue(a, coverage, weights) {
  if (a.type === "amp") {
    const c = a.status ? coverage[a.status] ?? 0 : 1;
    return { c, value: (a.amp / 100) * c, inert: c <= 0 };
  }
  if (a.type === "dot") {
    return {
      c: 1,
      value:
        weights.dotWeight * (a.dps / 30) * clamp(a.dur / 3, 0.5, 1.5),
      inert: false,
    };
  }
  if (a.type === "risk") {
    return {
      c: 1,
      value:
        weights.utilWeight * (a.util ?? 0) -
        weights.riskAversion * (a.risk ?? 0),
      inert: false,
    };
  }
  return { c: 1, value: weights.utilWeight * (a.util ?? 1), inert: false };
}

export function affixContribution(a, coverage, weights) {
  switch (a.type) {
    case "amp": {
      const c = a.status ? coverage[a.status] ?? 0 : 1;
      return { kind: "amp", value: (a.amp / 100) * c, coverage: c };
    }
    case "dot": {
      const v =
        weights.dotWeight * (a.dps / 30) * clamp(a.dur / 3, 0.5, 1.5);
      return { kind: "dot", value: v };
    }
    case "util":
      return { kind: "util", value: weights.utilWeight * (a.util ?? 1) };
    case "risk":
      return { kind: "util", value: weights.utilWeight * (a.util ?? 0) };
    default:
      return { kind: "util", value: 0 };
  }
}

export function scoreSet(ids, coverage, weights, variant) {
  let ampSum = 0;
  let prod = 1;
  let dotSum = 0;
  let utilSum = 0;
  let risk = 0;

  for (const id of ids) {
    const a = AFFIX_BY_ID.get(id);
    if (!a) continue;
    if (a.risk) risk += a.risk;
    const c = affixContribution(a, coverage, weights);
    if (a.type === "amp") {
      ampSum += c.value;
      prod *= 1 + c.value;
    } else if (a.type === "dot") {
      dotSum += c.value;
    } else if (a.type === "util" || a.type === "risk") {
      utilSum += c.value;
    }
  }
  const base = variant === "multiplicative" ? prod : 1 + ampSum;
  return base + dotSum + utilSum - weights.riskAversion * risk;
}

function prefixSums(sorted) {
  const pre = new Float64Array(sorted.length + 1);
  for (let i = 0; i < sorted.length; i++) pre[i + 1] = pre[i] + sorted[i];
  return pre;
}

function upperBound(sorted, x) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function makeExcess(sorted, pre, total) {
  const n = sorted.length;
  return (tau) => {
    const idx = upperBound(sorted, tau);
    const sum = total - pre[idx];
    return (sum - tau * (n - idx)) / n;
  };
}

export function analyse(input) {
  const {
    kind, tags, level, quality, basePrice, rerolls, budget, goldValue,
    majorChance, current, coverage, weights, variant,
  } = input;

  const gp = gearPower(level, quality);
  const slots = affixSlots(gp);
  const pool = buildPool(kind, tags);
  const samples = getSamples(pool, slots, majorChance ?? 0.3);

  const scores = new Float64Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    scores[i] = scoreSet(samples[i], coverage, weights, variant);
  }
  const sorted = Float64Array.from(scores).sort();
  const pre = prefixSums(sorted);
  const total = pre[sorted.length];
  const mean = total / sorted.length;
  const excess = makeExcess(sorted, pre, total);

  const price = reforgeBasePrice(basePrice, level);
  const costs = [];
  let spend = 0;
  for (let k = 1; k <= 80; k++) {
    const c = reforgeCost(quality, basePrice, level, rerolls + k);
    if (spend + c > budget) break;
    spend += c;
    costs.push(c);
  }

  const lambda = goldValue / 10000;
  let tau = -Infinity;
  if (costs.length) {
    // Backward from the last affordable reforge: tau_{N-1} = mean - lambda*C_N,
    // then unwind costs in reverse (largest/last first) down to the next one.
    const last = costs.length - 1;
    tau = mean - lambda * costs[last];
    for (let j = last - 1; j >= 0; j--) {
      tau = tau + excess(tau) - lambda * costs[j];
    }
  }

  const u = scoreSet(current, coverage, weights, variant);
  const below = upperBound(sorted, u - 1e-12);
  const percentile = below / sorted.length;
  const improveShare = 1 - upperBound(sorted, u) / sorted.length;

  return {
    gp, slots, pool, samples, scores, sorted,
    mean, u, tau, percentile, improveShare,
    surplus: tau === -Infinity ? null : tau - u,
    costs, affordable: costs.length, totalCost: spend,
    nextCost: reforgeCost(quality, basePrice, level, rerolls + 1),
    price, lambda,
    tauPercentile: tau === -Infinity ? null : upperBound(sorted, tau) / sorted.length,
    minScore: sorted[0],
    maxScore: sorted[sorted.length - 1],
    p10: quantile(sorted, 0.1),
    p50: quantile(sorted, 0.5),
    p90: quantile(sorted, 0.9),
  };
}

export function quantile(sorted, q) {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.min(sorted.length - 1, lo + 1);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function contributionList(ids, coverage, weights) {
  return ids.map((id) => {
    const a = AFFIX_BY_ID.get(id);
    return { affix: a, ...affixContribution(a, coverage, weights) };
  });
}
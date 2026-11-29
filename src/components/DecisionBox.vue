<script setup>
import { computed } from "vue";
import { reforgeCost } from "../engine/model.js";
import { fmt, gold, pct } from "../format.js";

const props = defineProps({
  result: { type: Object, required: true },
  quality: { type: String, required: true },
  level: { type: Number, required: true },
  basePrice: { type: Number, required: true },
  rerolls: { type: Number, required: true },
});

const mode = computed(() => {
  if (props.result.affordable === 0) return "none";
  return props.result.u < props.result.tau ? "reforge" : "keep";
});

const WORD = { reforge: "Reforge", keep: "Keep", none: "No budget" };

const why = computed(() => {
  if (mode.value === "none") return "No reforge fits the budget.";
  if (mode.value === "reforge") {
    return `Roll is ${fmt(props.result.tau - props.result.u)} under the threshold.`;
  }
  return "Roll is at or above the threshold.";
});

const costs = computed(() => {
  const out = [];
  let total = 0;
  const count = Math.min(5, props.result.affordable);
  for (let k = 1; k <= count; k++) {
    const cost = reforgeCost(
      props.quality,
      props.basePrice,
      props.level,
      props.rerolls + k
    );
    total += cost;
    out.push({ n: props.rerolls + k, cost, total });
  }
  return out;
});
</script>

<template>
  <aside class="decision" :class="mode">
    <span class="verdict-label">Verdict</span>
    <strong class="verdict-word">{{ WORD[mode] }}</strong>
    <p class="why">{{ why }}</p>

    <dl class="facts">
      <div>
        <dt>Your roll</dt>
        <dd>{{ fmt(result.u) }}</dd>
      </div>
      <div>
        <dt>Threshold</dt>
        <dd>{{ result.affordable ? fmt(result.tau) : "—" }}</dd>
      </div>
      <div>
        <dt>Next reforge</dt>
        <dd>{{ gold(result.nextCost) }} g</dd>
      </div>
      <div>
        <dt>Budget covers</dt>
        <dd>
          {{ result.affordable }} reforge{{ result.affordable === 1 ? "" : "s" }}
        </dd>
      </div>
      <div>
        <dt>Better rolls</dt>
        <dd>{{ pct(result.improveShare) }}</dd>
      </div>
    </dl>

    <div v-if="costs.length" class="costs">
      <div class="cost-row head">
        <span>#</span><span>Cost</span><span>Total</span>
      </div>
      <div v-for="row in costs" :key="row.n" class="cost-row">
        <span>#{{ row.n }}</span>
        <span>{{ gold(row.cost) }}</span>
        <span>{{ gold(row.total) }}</span>
      </div>
    </div>
  </aside>
</template>
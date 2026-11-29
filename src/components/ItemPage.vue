<script setup>
import { computed } from "vue";
import { QUALITIES, STATUSES, analyse } from "../engine/model.js";
import { TAGS } from "../engine/affixes.js";
import Segmented from "./Segmented.vue";
import ModifierList from "./ModifierList.vue";
import DecisionBox from "./DecisionBox.vue";

const props = defineProps({
  item: { type: Object, required: true },
  settings: { type: Object, required: true },
});

const KINDS = [
  { value: "weapon", label: "Weapon" },
  { value: "skill", label: "Skill" },
];

const basePrice = computed(() =>
  Math.max(0, Number(props.item.basePrice) || 0)
);
const budget = computed(() => Math.max(0, Number(props.item.budget) || 0));
const level = computed(() =>
  Math.min(21, Math.max(1, Math.round(Number(props.item.level) || 1)))
);
const rerolls = computed(() =>
  Math.max(0, Math.round(Number(props.item.rerolls) || 0))
);

const coverage = computed(() => {
  const factor = props.settings.boss ? 0.8 : 1;
  const out = {};
  for (const status of STATUSES) {
    out[status.id] = ((props.settings.coverage[status.id] ?? 0) / 100) * factor;
  }
  return out;
});

const result = computed(() =>
  analyse({
    kind: props.item.kind,
    tags: props.item.tags,
    level: level.value,
    quality: props.item.quality,
    basePrice: basePrice.value,
    rerolls: rerolls.value,
    budget: budget.value,
    goldValue: props.settings.goldValue,
    majorChance: props.settings.majorChance / 100,
    current: props.item.current,
    coverage: coverage.value,
    weights: {
      dotWeight: props.settings.dotWeight,
      utilWeight: props.settings.utilWeight,
      riskAversion: props.settings.riskAversion,
    },
    variant: props.settings.variant,
  })
);

function toggleTag(tag) {
  const index = props.item.tags.indexOf(tag);
  if (index >= 0) props.item.tags.splice(index, 1);
  else props.item.tags.push(tag);
}
</script>

<template>
  <article class="page">
    <header class="item-head">
      <input
        v-model="item.name"
        class="name-input"
        aria-label="Item name"
        spellcheck="false"
      />
      <Segmented v-model="item.kind" :options="KINDS" />
    </header>

    <div class="stats">
      <label class="stat">
        <span>Level</span>
        <input type="number" min="1" max="21" v-model.number="item.level" />
      </label>
      <label class="stat">
        <span>Quality</span>
        <select v-model="item.quality">
          <option v-for="q in QUALITIES" :key="q.id" :value="q.id">
            {{ q.label }}
          </option>
        </select>
      </label>
      <label class="stat">
        <span>Base price</span>
        <input type="number" min="0" step="10" v-model.number="item.basePrice" />
      </label>
      <label class="stat">
        <span>Reforges</span>
        <input type="number" min="0" step="1" v-model.number="item.rerolls" />
      </label>
      <label class="stat">
        <span>Budget</span>
        <input type="number" min="0" step="100" v-model.number="item.budget" />
      </label>
      <div class="stat">
        <span>Gear power</span>
        <b>{{ result.gp }} · {{ result.slots }} slots</b>
      </div>
    </div>

    <details class="tags">
      <summary>
        <span>Tags</span>
        <span class="tags-value">{{
          item.tags.length ? item.tags.join(" · ") : "none"
        }}</span>
      </summary>
      <div class="chips">
        <button
          v-for="tag in TAGS"
          :key="tag"
          type="button"
          class="chip"
          :class="{ on: item.tags.includes(tag) }"
          @click="toggleTag(tag)"
        >
          {{ tag }}
        </button>
      </div>
    </details>

    <div class="work">
      <ModifierList
        :item="item"
        :result="result"
        :coverage="coverage"
        :settings="settings"
      />
      <DecisionBox
        :result="result"
        :quality="item.quality"
        :level="level"
        :base-price="basePrice"
        :rerolls="rerolls"
      />
    </div>
  </article>
</template>
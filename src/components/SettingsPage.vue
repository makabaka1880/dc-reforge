<script setup>
import { STATUSES } from "../engine/model.js";
import Segmented from "./Segmented.vue";
import SliderRow from "./SliderRow.vue";

const props = defineProps({
  settings: { type: Object, required: true },
});

const VARIANTS = [
  { value: "additive", label: "Additive" },
  { value: "multiplicative", label: "Multiplicative" },
];

const STATUS_COLORS = {
  fire: "#c2452d",
  oilfire: "#8a5a1f",
  bleed: "#b02a37",
  poison: "#4d7a2a",
  shock: "#a87f12",
  freeze: "#3b7a9e",
  slow: "#5d6f8f",
  root: "#6b5a35",
  stun: "#7a5fa0",
};

const PRESETS = [
  { name: "Bare", coverage: {} },
  { name: "Burning", coverage: { fire: 85, oilfire: 60 } },
  { name: "Toxic", coverage: { poison: 85, bleed: 45 } },
  { name: "Control", coverage: { slow: 80, stun: 60, root: 50, freeze: 35 } },
];

function applyPreset(preset) {
  for (const status of STATUSES) {
    props.settings.coverage[status.id] = preset.coverage[status.id] ?? 0;
  }
}
</script>

<template>
  <article class="page">
    <header class="item-head">
      <h2 class="page-title">Model settings</h2>
    </header>

    <section class="set-group">
      <h3>Roll pool</h3>
      <div class="set-narrow">
        <SliderRow
          v-model="settings.majorChance"
          :min="0"
          :max="100"
          :step="5"
          label="Major affix chance"
          :format="(v) => v + '%'"
        />
      </div>
    </section>

    <section class="set-group">
      <h3>Valuation</h3>
      <div class="set-cols">
        <div>
          <div class="field-label">Damage stacking</div>
          <Segmented v-model="settings.variant" :options="VARIANTS" />
          <SliderRow
            v-model="settings.goldValue"
            :min="0"
            :max="3"
            :step="0.05"
            label="10,000 gold is worth"
            :format="(v) => v.toFixed(2)"
          />
        </div>
        <div>
          <SliderRow
            v-model="settings.dotWeight"
            :min="0"
            :max="2"
            :step="0.05"
            label="Status damage weight"
            :format="(v) => v.toFixed(2)"
          />
          <SliderRow
            v-model="settings.utilWeight"
            :min="0"
            :max="3"
            :step="0.05"
            label="Utility weight"
            :format="(v) => v.toFixed(2)"
          />
          <SliderRow
            v-model="settings.riskAversion"
            :min="0"
            :max="3"
            :step="0.05"
            label="Risk aversion"
            :format="(v) => v.toFixed(2)"
          />
        </div>
      </div>
    </section>

    <section class="set-group">
      <h3>Kit coverage</h3>
      <div class="presets">
        <button
          v-for="preset in PRESETS"
          :key="preset.name"
          type="button"
          class="btn ghost"
          @click="applyPreset(preset)"
        >
          {{ preset.name }}
        </button>
      </div>
      <div class="cov-grid">
        <SliderRow
          v-for="status in STATUSES"
          :key="status.id"
          v-model="settings.coverage[status.id]"
          :min="0"
          :max="100"
          :step="5"
          :accent="STATUS_COLORS[status.id]"
          :label="status.label"
          :format="(v) => Math.round(v) + '%'"
        />
      </div>
      <label class="check">
        <input type="checkbox" v-model="settings.boss" />
        Boss or elite
        <span class="muted">— uptime ×0.8</span>
      </label>
    </section>
  </article>
</template>
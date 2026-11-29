<script setup>
import { computed } from "vue";

const props = defineProps({
  modelValue: { type: Number, required: true },
  label: String,
  hint: String,
  min: { type: Number, default: 0 },
  max: { type: Number, default: 100 },
  step: { type: Number, default: 1 },
  accent: { type: String, default: "" },
  format: { type: Function, default: null },
});

const emit = defineEmits(["update:modelValue"]);

const pctValue = computed(() => {
  const span = props.max - props.min || 1;
  return Math.min(100, Math.max(0, ((props.modelValue - props.min) / span) * 100));
});

const display = computed(() =>
  props.format ? props.format(props.modelValue) : String(props.modelValue)
);
</script>

<template>
  <label class="slider-row">
    <span class="slider-top">
      <span class="slider-label">{{ label }}</span>
      <span class="slider-val mono">{{ display }}</span>
    </span>
    <input
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="modelValue"
      :style="{ '--pct': pctValue + '%', '--fill': accent || 'var(--ink-2)' }"
      @input="emit('update:modelValue', Number($event.target.value))"
    />
    <span v-if="hint" class="slider-hint">{{ hint }}</span>
  </label>
</template>
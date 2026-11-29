<script setup>
defineProps({
  modelValue: [String, Number],
  options: { type: Array, required: true },
});
const emit = defineEmits(["update:modelValue"]);
</script>

<template>
  <div class="segmented">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      :class="{ active: modelValue === o.value }"
      @click="emit('update:modelValue', o.value)"
    >
      {{ o.label }}
    </button>
  </div>
</template>
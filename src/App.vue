<script setup>
import { computed, reactive, ref } from "vue";
import ItemPage from "./components/ItemPage.vue";
import SettingsPage from "./components/SettingsPage.vue";
import AboutPage from "./components/AboutPage.vue";

const settings = reactive({
  majorChance: 30,
  goldValue: 1,
  dotWeight: 0.6,
  utilWeight: 1,
  riskAversion: 1,
  variant: "additive",
  boss: false,
  coverage: {
    fire: 65,
    oilfire: 0,
    bleed: 20,
    poison: 15,
    shock: 0,
    freeze: 0,
    slow: 10,
    root: 0,
    stun: 10,
  },
});

let nextId = 2;

const items = reactive([
  {
    id: 1,
    name: "Item 1",
    kind: "weapon",
    tags: [],
    level: 7,
    quality: "Plus",
    basePrice: 2000,
    rerolls: 0,
    budget: 20000,
    current: ["back_damage", "poison_damage", "slow_damage"],
  },
]);

const active = ref(1);
const currentItem = computed(
  () => items.find((item) => item.id === active.value) ?? null
);

function addItem() {
  const item = {
    id: nextId,
    name: `Item ${nextId}`,
    kind: "weapon",
    tags: [],
    level: 7,
    quality: "Plus",
    basePrice: 2000,
    rerolls: 0,
    budget: 20000,
    current: [],
  };
  nextId += 1;
  items.push(item);
  active.value = item.id;
}

function removeItem(item) {
  if (items.length <= 1) return;
  const index = items.indexOf(item);
  items.splice(index, 1);
  if (active.value === item.id) {
    active.value = items[Math.max(0, index - 1)].id;
  }
}
</script>

<template>
  <div class="app">
    <header class="chrome">
      <div class="shell chrome-row">
        <span class="brand">Reforge</span>
        <span class="chrome-note">Dead Cells 3.5 · Blacksmith's Apprentice</span>
      </div>
      <nav class="shell tabs" aria-label="Items">
        <button
          v-for="item in items"
          :key="item.id"
          type="button"
          class="tab"
          :class="{ active: item.id === active }"
          @click="active = item.id"
        >
          <span class="tab-kind">{{ item.kind === "weapon" ? "W" : "S" }}</span>
          <span class="tab-name">{{ item.name }}</span>
          <span
            v-if="item.id === active && items.length > 1"
            class="tab-close"
            role="button"
            aria-label="Remove item"
            @click.stop="removeItem(item)"
            >×</span
          >
        </button>
        <button type="button" class="tab add" @click="addItem">+ Item</button>
        <button
          type="button"
          class="tab about"
          :class="{ active: active === 'about' }"
          @click="active = 'about'"
        >
          About
        </button>
        <button
          type="button"
          class="tab settings"
          :class="{ active: active === 'settings' }"
          @click="active = 'settings'"
        >
          Settings
        </button>
      </nav>
    </header>

    <main class="shell">
      <ItemPage
        v-if="currentItem"
        :key="currentItem.id"
        :item="currentItem"
        :settings="settings"
      />
      <AboutPage v-else-if="active === 'about'" />
      <SettingsPage v-else :settings="settings" />
    </main>

    <footer class="shell footer">
      <span>Data: deadcells.wiki.gg (3.5) · CC BY-NC-SA 4.0</span>
      <span>Unofficial · model values are estimates</span>
    </footer>
  </div>
</template>
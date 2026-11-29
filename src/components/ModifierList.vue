<script setup>
import { computed, ref } from "vue";
import { AFFIX_BY_ID } from "../engine/affixes.js";
import { affixValue } from "../engine/model.js";
import { signed } from "../format.js";

const props = defineProps({
  item: { type: Object, required: true },
  result: { type: Object, required: true },
  coverage: { type: Object, required: true },
  settings: { type: Object, required: true },
});

const OTHER = "__other";
const pick = ref("");
const other = ref("");

const weights = computed(() => ({
  dotWeight: props.settings.dotWeight,
  utilWeight: props.settings.utilWeight,
  riskAversion: props.settings.riskAversion,
}));

const modelledCount = computed(
  () => props.item.current.filter((id) => AFFIX_BY_ID.has(id)).length
);

const rows = computed(() => {
  const total = Math.max(props.result.slots, props.item.current.length);
  const out = [];
  for (let i = 0; i < total; i++) {
    const id = props.item.current[i];
    if (!id) {
      out.push({ affix: null });
      continue;
    }
    const affix = AFFIX_BY_ID.get(id);
    if (!affix) {
      out.push({
        affix: null,
        custom: id.startsWith("x:") ? id.slice(2) : id.split("_").join(" "),
      });
      continue;
    }
    const value = affixValue(affix, props.coverage, weights.value);
    const offPool =
      !props.result.pool.minors.some((a) => a.id === id) &&
      !props.result.pool.majors.some((a) => a.id === id);
    let display;
    let valueTitle;
    if (affix.type === "amp") {
      display = value.inert ? "—" : `+${Math.round(affix.amp * value.c)}%`;
      valueTitle = affix.status
        ? `${affix.amp}% × ${Math.round(value.c * 100)}% uptime`
        : `${affix.amp}% damage`;
    } else {
      display = signed(value.value);
      valueTitle = `Model value ${display}`;
    }
    out.push({
      affix,
      offPool,
      inert: value.inert,
      display,
      valueTitle,
    });
  }
  return out;
});

const majorsOnRoll = computed(
  () =>
    props.item.current.filter((id) => AFFIX_BY_ID.get(id)?.tier === "major")
      .length
);

function blocked(affix) {
  if (props.item.current.includes(affix.id)) return "on roll";
  if (affix.tier === "major" && majorsOnRoll.value > 0) return "major used";
  if (affix.tier === "major" && props.settings.majorChance <= 0)
    return "majors off";
  const clash = props.item.current.some((id) => {
    const other = AFFIX_BY_ID.get(id);
    return (
      other &&
      (affix.forbAffix.includes(id) || other.forbAffix.includes(affix.id))
    );
  });
  if (clash) return "conflict";
  return "";
}

function optionLabel(affix) {
  const reason = blocked(affix);
  return reason ? `${affix.name} — ${reason}` : affix.name;
}

const canAdd = computed(() =>
  pick.value === OTHER ? !!other.value.trim() : !!pick.value
);

function add() {
  if (pick.value === OTHER) {
    const name = other.value.trim();
    if (name) props.item.current.push(`x:${name}`);
    other.value = "";
    pick.value = "";
    return;
  }
  const affix = [...props.result.pool.minors, ...props.result.pool.majors].find(
    (a) => a.id === pick.value
  );
  if (affix && !blocked(affix)) {
    props.item.current.push(affix.id);
  }
  pick.value = "";
}

function remove(index) {
  props.item.current.splice(index, 1);
}
</script>

<template>
  <section class="mods">
    <header class="mod-head">
      <span>Modifiers</span>
      <span class="count">{{ modelledCount }}/{{ result.slots }}</span>
    </header>

    <table v-if="rows.length" class="mod-table">
      <thead>
        <tr>
          <th>Modifier</th>
          <th class="mod-text">Effect</th>
          <th class="num">Value</th>
          <th class="num"><span class="sr-only">Remove</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, i) in rows" :key="i">
          <template v-if="row.affix">
            <td class="mod-name" :title="row.affix.text">
              <span v-if="row.affix.tier === 'major'" class="star" title="Major affix">★</span>
              {{ row.affix.name }}
              <span
                v-if="row.offPool"
                class="flag warn"
                title="Not in the pool under the item's tags"
                >!</span
              >
              <span
                v-if="row.inert"
                class="flag"
                title="Condition not met at current kit coverage"
                >0</span
              >
              <span class="mod-sub">{{ row.affix.text }}</span>
            </td>
            <td class="mod-text">{{ row.affix.text }}</td>
            <td class="num mono" :title="row.valueTitle">{{ row.display }}</td>
            <td class="num">
              <button
                type="button"
                class="icon-btn"
                :aria-label="'Remove ' + row.affix.name"
                @click="remove(i)"
              >
                ×
              </button>
            </td>
          </template>
          <template v-else-if="row.custom">
            <td class="mod-name">
              {{ row.custom }}
              <span
                class="flag"
                title="Off-model modifier: kept for reference, ignored in scoring"
                >off-model</span
              >
            </td>
            <td class="mod-text">—</td>
            <td class="num mono">—</td>
            <td class="num">
              <button
                type="button"
                class="icon-btn"
                :aria-label="'Remove ' + row.custom"
                @click="remove(i)"
              >
                ×
              </button>
            </td>
          </template>
          <template v-else>
            <td class="slot-empty" colspan="4">empty</td>
          </template>
        </tr>
      </tbody>
    </table>
    <p v-else class="line">No modifier slots at this gear power.</p>

    <div v-if="result.slots" class="add-row">
      <select v-model="pick" aria-label="Add modifier">
        <option value="">Add a modifier…</option>
        <optgroup v-if="result.pool.minors.length" label="Minor">
          <option
            v-for="affix in result.pool.minors"
            :key="affix.id"
            :value="affix.id"
            :disabled="!!blocked(affix)"
          >
            {{ optionLabel(affix) }}
          </option>
        </optgroup>
        <optgroup v-if="result.pool.majors.length" label="Major">
          <option
            v-for="affix in result.pool.majors"
            :key="affix.id"
            :value="affix.id"
            :disabled="!!blocked(affix)"
          >
            {{ optionLabel(affix) }}
          </option>
        </optgroup>
        <option :value="OTHER">Other modifier (off-model)…</option>
      </select>
      <input
        v-if="pick === OTHER"
        v-model="other"
        class="other-input"
        placeholder="Modifier name"
        aria-label="Off-model modifier name"
        spellcheck="false"
        @keydown.enter.prevent="add"
      />
      <button type="button" class="btn" :disabled="!canAdd" @click="add">
        Add
      </button>
    </div>
  </section>
</template>
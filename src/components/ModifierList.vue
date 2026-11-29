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

const pick = ref("");

const weights = computed(() => ({
  dotWeight: props.settings.dotWeight,
  utilWeight: props.settings.utilWeight,
  riskAversion: props.settings.riskAversion,
}));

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
      out.push({ affix: null });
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
  if (props.item.current.length >= props.result.slots) return "full";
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

function add() {
  const affix = [...props.result.pool.minors, ...props.result.pool.majors].find(
    (a) => a.id === pick.value
  );
  if (
    affix &&
    !blocked(affix) &&
    props.item.current.length < props.result.slots
  ) {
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
      <span class="count">{{ item.current.length }}/{{ result.slots }}</span>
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
        <tr v-for="(row, i) in rows" :key="row.affix ? row.affix.id : 'e' + i">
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
          <template v-else>
            <td class="slot-empty" colspan="4">empty</td>
          </template>
        </tr>
      </tbody>
    </table>
    <p v-else class="line">No modifier slots at this gear power.</p>

    <p v-if="item.current.length > result.slots" class="warn">
      {{ item.current.length }} modifiers on {{ result.slots }} slot{{
        result.slots === 1 ? "" : "s"
      }} — remove {{ item.current.length - result.slots }} or raise level/quality.
    </p>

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
      </select>
      <button type="button" class="btn" :disabled="!pick" @click="add">
        Add
      </button>
    </div>
  </section>
</template>
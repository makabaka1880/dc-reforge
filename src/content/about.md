An unofficial decision desk for reforging gear at Dead Cells' Blacksmith's Apprentice. It answers one question: **is the next reroll worth the gold?**

## The model

Reforging is treated as a sequential-search problem (McCall's optimal stopping), not as a simulation of a run. The state is deliberately small: the current reforge price and the modifiers on the item. Everything else — level, quality, tags, kit status coverage, valuation weights — only shapes where the next roll can land and what it is worth.

**Score.** Each affix set gets a utility `u` from three sources: damage amplifiers weighted by how often the kit actually applies the status, damage over time weighted by DPS and duration, and utility affixes. Risk affixes such as Double Damage and Quad Damage subtract a risk penalty. Percentages stack additively by default; multiplicative stacking is available in Settings.

**Pool.** Minor affixes are drawn by their wiki weight, without replacement, subject to forbidden pairs. Major affixes use their own weight column and appear with the configured major chance, at most one per roll. Item class and tags decide which affixes are eligible at all.

**Cost.** The n-th reforge costs `round10((base price + 100 × (level − 1)) × multiplier(n, quality))`. The first thirty multipliers are the published values; beyond that they are extended harmonically. The item's shop price never enters the calculation.

**Verdict.** The desk samples 15,000 legal rolls, then solves the backward recursion for a reservation threshold τ from the last affordable reforge. Reforge when `u < τ`; the gap `τ − u` is the option value of another roll. If the budget cannot pay for one reforge, no threshold exists and the verdict is "No budget".

## Assumptions and limits

- Dealt-damage percentages are treated as additive (30% + 100% = 130%). The wiki documents additivity only for damage taken; use the multiplicative mode if you disagree.
- Status coverage and the DoT, utility and risk weights are judgement calls, not datamined values. They are sliders because they are guesses.
- Boss and elite resistance is modelled as a flat ×0.8 on status uptime.
- The model does not simulate enemy health, weapon base damage, scrolls or the rest of the build. It compares modifier sets, not full loadouts.
- Weights, tag rules and costs are pinned to the final 3.5 update and should not be applied to other versions.

## Using the desk

Each tab is one item. Set its class, level, quality, base price and reforge budget, pick tags if the item has any, then describe the roll in hand. The verdict panel compares it with the threshold and lists the next reforge costs. Modifiers the model does not cover — flavour effects such as "Biters crawl from the dead" — can be added as off-model rows: they are listed for reference and ignored by the scoring. The **Settings** tab holds the pool chance, valuation weights and kit status coverage; they apply to every item.

## Sources and credit

Affix weights, forbidden lists, tag rules, status behaviour and the reforge schedule come from the [Dead Cells Wiki](https://deadcells.wiki.gg/): [Affixes](https://deadcells.wiki.gg/wiki/Affixes), [The Blacksmith's Apprentice](https://deadcells.wiki.gg/wiki/The_Blacksmith%27s_Apprentice), [Gear](https://deadcells.wiki.gg/wiki/Gear) and [Status effects](https://deadcells.wiki.gg/wiki/Status_effects). Wiki content is CC BY-NC-SA 4.0. Values were transcribed on 29 November 2026.

The model and this interface were designed and built by **Qoder**, an AI coding agent, together with [makabaka1880](https://github.com/makabaka1880), who framed the question and set the modelling assumptions. Source code lives at [makabaka1880/dc-reforge](https://github.com/makabaka1880/dc-reforge).

Dead Cells is a game by Motion Twin and Evil Empire. This is an unofficial fan tool, not affiliated with either studio.
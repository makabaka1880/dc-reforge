<script setup>
import aboutHtml from "../content/about.md";
</script>

<template>
  <article class="page">
    <header class="item-head">
      <h2 class="page-title">About</h2>
      <span class="page-meta">Dead Cells 3.5 · unofficial</span>
    </header>
    <div class="prose" v-html="aboutHtml"></div>
  </article>
</template>
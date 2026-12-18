<script setup lang="ts">
// "WPM" with a short explanation on hover, keyboard focus or tap. Shown by CSS alone,
// so it needs no hydration and works without JS; the script in Base.astro adds
// closing with Escape or a tap elsewhere. `id` must be unique on the page.
withDefaults(defineProps<{ id?: string }>(), { id: 'wpm-tip' });
</script>

<template>
  <span class="tip" data-tip><button type="button" class="tip-btn" :aria-describedby="id">WPM</button><span :id="id" class="tip-box" role="tooltip"><span class="tip-text"><strong>WPM</strong> (words per minute) znamená <strong>slova za minutu</strong> a udává se v něm rychlost telegrafie. Jedno slovo se počítá jako pět znaků, takže 18 WPM je asi 90 znaků za minutu.</span></span></span>
</template>

<style scoped>
  .tip { position: relative; display: inline-block; }
  .tip-btn {
    font: inherit; color: inherit; letter-spacing: inherit; background: none; border: 0; padding: 0; margin: 0;
    cursor: help; text-decoration: underline dotted var(--accent); text-decoration-thickness: 2px; text-underline-offset: .2em;
  }
  /* The box touches the word (padding, not margin), so the pointer can move onto it. */
  .tip-box { display: none; position: absolute; left: -.5rem; bottom: 100%; z-index: 20; width: 19rem; padding-bottom: .45rem; }
  .tip:hover .tip-box, .tip:focus-within .tip-box { display: block; }
  .tip[data-closed] .tip-box { display: none; }
  .tip-text {
    display: block; padding: .7rem .9rem; background: var(--bg); color: var(--text);
    border: 1px solid var(--accent); border-radius: var(--radius); box-shadow: 0 6px 20px rgb(0 0 0 / .18);
    font-family: var(--font-sans); font-size: .95rem; font-weight: 400; line-height: 1.5; letter-spacing: 0; text-align: left;
  }
  /* Phones and tablets: pinned to the bottom of the screen, so it never runs off the side. */
  @media (max-width: 64rem) {
    .tip-box { position: fixed; left: 1rem; right: 1rem; bottom: 1rem; width: auto; max-width: 30rem; margin: 0 auto; padding: 0; }
  }
</style>

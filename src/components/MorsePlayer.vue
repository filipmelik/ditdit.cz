<script setup lang="ts">
// Mini tool: plays any text as Morse code via Web Audio.
// Rendered on the server as a working form; becomes interactive on hydration.
// Letters appear one by one as they sound, with no dots and dashes shown,
// because we learn Morse by ear.
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import { MORSE } from '../scripts/morse';
import WpmTip from './WpmTip.vue';

// title: the heading inside the box. labelledby: id of a heading on the page to use
// instead; the box then has none of its own. hint: visible label of the text field. Anything passed inside the tag shows
// at the bottom of the box.
// spacing: Farnsworth timing, the gaps between letters and words are stretched
// to this overall speed (WPM) while the letters keep their own speed. It is the
// starting position of the spacing slider; leave it out for standard spacing.
const props = withDefaults(
  defineProps<{ initialText?: string; title?: string; labelledby?: string; hint?: string; initialWpm?: number; spacing?: number }>(),
  { initialText: 'CQ CQ DE DITDIT', title: 'Přehrát text v morseovce', initialWpm: 18 },
);

const text = ref(props.initialText);
const wpm = ref(props.initialWpm);
// Overall speed used for the gaps; null = standard spacing, which then follows the letter speed.
const gaps = ref<number | null>(props.spacing ?? null);
// Never faster than the letters themselves.
const effective = computed(() => Math.min(gaps.value ?? wpm.value, wpm.value));
const gapsText = computed(() => (effective.value < wpm.value ? `jako ${effective.value} WPM` : 'standardní'));
// In the template, the slider's max comes before its value: the browser clamps the value to the current max.
function setGaps(e: Event) {
  const v = Number((e.target as HTMLInputElement).value);
  gaps.value = v < wpm.value ? v : null; // the right end means standard spacing
}
// Only characters that exist in Morse can be typed. Accented letters are fine and
// sound like the plain ones (Jiří → JIRI); phones type curly quotes and long dashes.
const toMorse = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/\s/g, ' ').toUpperCase();
const allowed = (c: string) => [...toMorse(c)].every((m) => m === ' ' || MORSE[m]);
const clean = (s: string) => [...s.normalize('NFC')].filter(allowed).join('');
const error = ref('');
function onText(e: Event) {
  const el = e.target as HTMLInputElement;
  // A dead key (´ before a letter) is not finished yet; compositionend comes after it.
  if ((e as InputEvent).isComposing) return;
  const bad = [...new Set([...el.value.normalize('NFC')].filter((c) => !allowed(c)))];
  if (bad.length) {
    // Drop them and keep the cursor where it was.
    const caret = clean(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
    el.value = clean(el.value);
    el.setSelectionRange(caret, caret);
    const shown = bad.slice(0, 5).map((c) => `„${c}“`).join(', ') + (bad.length > 5 ? '…' : '');
    error.value = `${bad.length > 1 ? 'Znaky' : 'Znak'} ${shown} v morseovce zahrát neumíme. Použij písmena, číslice, mezeru nebo ${PUNCTUATION}`;
  } else if (e.type === 'input') {
    error.value = '';
  }
  text.value = el.value;
}
const PUNCTUATION = Object.keys(MORSE).filter((c) => !/[A-Z0-9]/.test(c)).join(' ');
const tone = ref(600);
const playing = ref(false);
const status = ref('');
// Letters heard so far; a null entry is a gap between words.
const letters = ref<(string | null)[]>([]);
const current = ref(-1);

let ctx: AudioContext | null = null;
let osc: OscillatorNode | null = null;
let gain: GainNode | null = null;
let loop: number | undefined;
let timers: number[] = [];

// Sound is scheduled a little ahead as it plays, not all at once, so moving the
// speed or tone slider changes what you hear right away.
const AHEAD = 0.15; // seconds scheduled in advance
const RAMP = 0.005;

watch(tone, (hz) => {
  if (ctx && osc) osc.frequency.setTargetAtTime(hz, ctx.currentTime, 0.01);
});

function play() {
  stop();
  letters.value = [];
  const chars = [...toMorse(text.value)].filter((c) => c === ' ' || MORSE[c]);
  if (!chars.some((c) => c !== ' ')) { error.value = 'Nejdřív napiš, co chceš přehrát.'; return; }
  error.value = '';

  ctx = new AudioContext();
  osc = ctx.createOscillator();
  gain = ctx.createGain();
  osc.frequency.value = tone.value;
  gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  playing.value = true;
  status.value = 'Přehrávám…';

  let i = 0; // character
  let j = 0; // element within the character
  let gap = false; // a word gap comes before the next letter
  let sawLetter = false;
  let t = ctx.currentTime + 0.1;

  const tick = () => {
    if (!ctx || !gain) return;
    while (t < ctx.currentTime + AHEAD) {
      const unit = 1.2 / wpm.value;
      // Standard gaps are 3 units between letters and 7 between words; with
      // Farnsworth spacing they come from the slower overall speed.
      const c = wpm.value, e = effective.value;
      const ta = (60 * c - 37.2 * e) / (c * e);
      const letterGap = e < c ? (3 * ta) / 19 : 3 * unit;
      const wordGap = e < c ? (7 * ta) / 19 : 7 * unit;
      if (i >= chars.length) {
        // All scheduled: finish once the last element has sounded.
        window.clearInterval(loop);
        timers.push(window.setTimeout(() => {
          stop();
          status.value = 'Přehrávání skončilo.';
        }, (t - ctx.currentTime) * 1000 + 100));
        return;
      }
      const ch = chars[i];
      if (ch === ' ') {
        t += wordGap - letterGap; // the letter gap is already in
        gap = sawLetter;
        i++;
        continue;
      }
      if (j === 0) {
        const withGap = gap;
        gap = false;
        sawLetter = true;
        timers.push(window.setTimeout(() => {
          if (withGap) letters.value.push(null);
          letters.value.push(ch);
          current.value = letters.value.length - 1;
        }, Math.max(0, t - ctx.currentTime) * 1000));
      }
      const len = MORSE[ch][j] === '.' ? unit : unit * 3;
      const g = gain.gain;
      g.setValueAtTime(0, t);
      g.linearRampToValueAtTime(0.5, t + RAMP);
      g.setValueAtTime(0.5, t + len - RAMP);
      g.linearRampToValueAtTime(0, t + len);
      t += len + unit;
      j++;
      if (j >= MORSE[ch].length) {
        t += letterGap - unit; // one unit already follows each element
        j = 0;
        i++;
      }
    }
  };
  tick();
  loop = window.setInterval(tick, 25);
}

function stop() {
  window.clearInterval(loop);
  timers.forEach((id) => window.clearTimeout(id));
  timers = [];
  current.value = -1;
  if (ctx) { ctx.close(); ctx = null; osc = null; gain = null; }
  if (playing.value) status.value = 'Zastaveno.';
  playing.value = false;
}

onBeforeUnmount(stop);
</script>

<template>
  <form class="mp" @submit.prevent="playing ? stop() : play()" :aria-labelledby="labelledby ?? 'mp-heading'">
    <h2 v-if="!labelledby" id="mp-heading" class="mp-title">{{ title }}</h2>
    <label :class="hint ? 'mp-hint' : 'sr-only'" for="mp-text">{{ hint ?? 'Text' }}</label>
    <div class="mp-text">
      <input id="mp-text" :value="text" type="text" aria-describedby="mp-error" @input="onText" @compositionend="onText" autocomplete="off" spellcheck="false" />
      <button class="btn btn-primary" type="submit"><span aria-hidden="true">{{ playing ? '■' : '▶' }}</span> {{ playing ? 'Zastavit' : 'Přehrát' }}</button>
    </div>
    <p id="mp-error" class="mp-error" role="alert">{{ error }}</p>
    <p class="mp-letters" aria-hidden="true">
      <template v-for="(l, i) in letters" :key="i">
        <span v-if="l === null" class="gap"></span>
        <span v-else class="ch" :class="{ on: i === current }">{{ l }}</span>
      </template>
    </p>
    <div class="mp-row">
      <div class="mp-field">
        <span class="mp-label"><label for="mp-speed">Rychlost: {{ wpm }}</label> <WpmTip id="wpm-tip-player" /></span>
        <input id="mp-speed" v-model.number="wpm" type="range" min="5" max="40" step="1" :aria-valuetext="`${wpm} WPM`" />
      </div>
      <label class="mp-field">
        <span class="mp-label">Mezery: {{ gapsText }}</span>
        <input type="range" min="5" :max="wpm" step="1" :value="effective" :aria-valuetext="gapsText" @input="setGaps" />
      </label>
      <label class="mp-field">
        <span class="mp-label">Tón: {{ tone }} Hz</span>
        <input v-model.number="tone" type="range" min="400" max="900" step="10" />
      </label>
    </div>
    <p class="mp-status" role="status" aria-live="polite">{{ status }}</p>
    <div v-if="$slots.default" class="mp-more"><slot /></div>
  </form>
</template>

<style scoped>
  .mp { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: 1rem 1.1rem; margin: 0 0 1.5rem; }
  .mp-title { font-size: 1.1rem; font-weight: 700; margin: 0 0 .75rem; }
  .mp-hint { display: block; margin-bottom: .4rem; color: var(--muted); }
  .mp-more { margin-top: .4rem; font-size: .95rem; color: var(--muted); }
  .mp-more :deep(p) { margin: 0; }
  .mp-field { display: flex; flex-direction: column; gap: .25rem; margin-bottom: .75rem; flex: 1 1 11rem; min-width: 0; }
  .mp-label { font-weight: 700; font-size: .95rem; }
  .mp-row { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
  .mp-text { display: flex; gap: .5rem; flex-wrap: wrap; }
  .mp-text input { flex: 1 1 10rem; min-width: 0; }
  .mp-error { margin: .5rem 0 0; color: var(--error); font-weight: 700; font-size: .95rem; }
  .mp-error:empty { display: none; }
  .mp-letters { display: flex; flex-wrap: wrap; gap: .15rem .5rem; margin: .8rem 0 .9rem; min-height: 2.2rem; font-size: 1.7rem; font-weight: 700; letter-spacing: .05em; }
  .mp-letters .ch { color: var(--muted); transition: color .1s; }
  .mp-letters .ch.on { color: var(--accent); }
  .mp-letters .gap { width: .8rem; }
  input[type="text"] { font: inherit; font-family: var(--font-mono); padding: .45rem .6rem; border: 1px solid var(--muted); border-radius: 6px; background: var(--bg); color: var(--text); }
  input[type="range"] { accent-color: var(--accent); }
  .mp-status { min-height: 1.6em; margin: .5rem 0 0; color: var(--muted); font-size: .9rem; }
</style>

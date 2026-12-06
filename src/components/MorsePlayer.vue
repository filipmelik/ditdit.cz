<script setup lang="ts">
// Mini tool: plays any text as Morse code via Web Audio.
// Rendered on the server as a working form; becomes interactive on hydration.
import { ref, onBeforeUnmount } from 'vue';
import { MORSE } from '../scripts/morse';

const props = withDefaults(defineProps<{ initialText?: string }>(), { initialText: 'CQ CQ DE OK1GOD' });

const text = ref(props.initialText);
const wpm = ref(18);
const tone = ref(600);
const playing = ref(false);
const status = ref('');

let ctx: AudioContext | null = null;
let stopTimer: number | undefined;

function schedule(): number {
  if (!ctx) ctx = new AudioContext();
  const unit = 1.2 / wpm.value;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = tone.value;
  gain.gain.value = 0;
  osc.connect(gain).connect(ctx.destination);
  let t = ctx.currentTime + 0.1;
  const ramp = 0.005;
  for (const ch of text.value.toUpperCase()) {
    if (ch === ' ') { t += unit * 4; continue; } // 7 total with the 3 after each char
    const code = MORSE[ch];
    if (!code) continue;
    for (const el of code) {
      const len = el === '.' ? unit : unit * 3;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.5, t + ramp);
      gain.gain.setValueAtTime(0.5, t + len - ramp);
      gain.gain.linearRampToValueAtTime(0, t + len);
      t += len + unit;
    }
    t += unit * 2;
  }
  osc.start();
  osc.stop(t);
  osc.onended = () => { playing.value = false; status.value = 'Přehrávání skončilo.'; };
  return t - ctx.currentTime;
}

function play() {
  stop();
  playing.value = true;
  status.value = 'Přehrávám…';
  const seconds = schedule();
  stopTimer = window.setTimeout(() => { playing.value = false; }, seconds * 1000 + 200);
}

function stop() {
  window.clearTimeout(stopTimer);
  if (ctx) { ctx.close(); ctx = null; }
  if (playing.value) status.value = 'Zastaveno.';
  playing.value = false;
}

onBeforeUnmount(stop);
</script>

<template>
  <form class="mp" @submit.prevent="playing ? stop() : play()" aria-labelledby="mp-heading">
    <h2 id="mp-heading" class="mp-title">Přehrát text v morseovce</h2>
    <label class="mp-field">
      <span>Text</span>
      <input v-model="text" type="text" autocomplete="off" spellcheck="false" />
    </label>
    <div class="mp-row">
      <label class="mp-field">
        <span>Rychlost: {{ wpm }} WPM</span>
        <input v-model.number="wpm" type="range" min="5" max="40" step="1" />
      </label>
      <label class="mp-field">
        <span>Tón: {{ tone }} Hz</span>
        <input v-model.number="tone" type="range" min="400" max="900" step="10" />
      </label>
    </div>
    <button class="btn btn-primary" type="submit">{{ playing ? 'Zastavit' : 'Přehrát' }}</button>
    <p class="mp-status" role="status" aria-live="polite">{{ status }}</p>
  </form>
</template>

<style scoped>
  .mp { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: 1rem 1.1rem; margin: 0 0 1.5rem; }
  .mp-title { font-size: 1.1rem; margin: 0 0 .75rem; }
  .mp-field { display: flex; flex-direction: column; gap: .25rem; margin-bottom: .75rem; flex: 1; }
  .mp-field span { font-weight: 700; font-size: .95rem; }
  .mp-row { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
  input[type="text"] { font: inherit; font-family: var(--font-mono); padding: .45rem .6rem; border: 1px solid var(--muted); border-radius: 6px; background: var(--bg); color: var(--text); }
  input[type="range"] { accent-color: var(--accent); }
  .mp-status { min-height: 1.6em; margin: .5rem 0 0; color: var(--muted); font-size: .9rem; }
</style>

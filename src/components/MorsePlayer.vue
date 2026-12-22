<script setup lang="ts">
// Mini tool: plays any text as Morse code via Web Audio.
// Rendered on the server as a working form; becomes interactive on hydration.
// Letters appear one by one as they sound, with no dots and dashes shown,
// because we learn Morse by ear.
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { MORSE } from '../scripts/morse';
import WpmTip from './WpmTip.vue';

// title: the heading inside the box. labelledby: id of a heading on the page to use
// instead; the box then has none of its own. hint: visible label of the text field. Anything passed inside the tag shows
// at the bottom of the box.
// spacing: Farnsworth timing, the gaps between letters and words are stretched
// to this overall speed (WPM) while the letters keep their own speed. It is the
// starting position of the spacing slider; leave it out for standard spacing.
// fromLink: take the text from a shared link (/?m=…). Homepage only.
const props = withDefaults(
  defineProps<{ initialText?: string; title?: string; labelledby?: string; hint?: string; initialWpm?: number; spacing?: number; fromLink?: boolean }>(),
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
const shared = ref(false); // the text came from a shared link
const hidden = ref(false); // … and stays secret until it has played to the end
// Cleans the field the event came from and returns the error to show ('' = fine).
function check(e: Event, before: string) {
  const el = e.target as HTMLInputElement;
  const bad = [...new Set([...el.value.normalize('NFC')].filter((c) => !allowed(c)))];
  if (bad.length) {
    // Drop them and keep the cursor where it was.
    const caret = clean(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
    el.value = clean(el.value);
    el.setSelectionRange(caret, caret);
    const shown = bad.slice(0, 5).map((c) => `„${c}“`).join(', ') + (bad.length > 5 ? '…' : '');
    return `${bad.length > 1 ? 'Znaky' : 'Znak'} ${shown} v morseovce zahrát neumíme. Použij písmena, číslice, mezeru nebo ${PUNCTUATION}`;
  }
  return e.type === 'input' ? '' : before;
}
function onText(e: Event) {
  // A dead key (´ before a letter) is not finished yet; compositionend comes after it.
  if ((e as InputEvent).isComposing) return;
  error.value = check(e, error.value);
  text.value = (e.target as HTMLInputElement).value;
  shared.value = false; // it's their own text now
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
          status.value = hidden.value ? `Přehrávání skončilo. Zpráva: ${text.value}` : 'Přehrávání skončilo.';
          hidden.value = false;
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

// "Poslat kamarádovi": a dialog to write a message, which becomes a link to the homepage
// with the text filled in. Phones open their share menu; elsewhere the link is copied.
// The text is encoded (base64url), so it can't be read from the link before it's played.
// That only hides it from view; it is no encryption.
const encode = (t: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function decode(m: string) {
  try {
    const bytes = Uint8Array.from(atob(m.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return ''; // damaged link
  }
}
const dialog = ref<HTMLDialogElement>();
const message = ref('');
const messageError = ref('');
const shareStatus = ref('');
const canShare = ref(false);
function openShare() {
  stop();
  canShare.value = !!navigator.share && window.matchMedia('(pointer: coarse)').matches;
  // Offer what they wrote in the player, but not our own sample text.
  message.value = hidden.value || text.value === props.initialText ? '' : text.value.trim();
  messageError.value = '';
  shareStatus.value = '';
  dialog.value?.showModal();
}
function onMessage(e: Event) {
  if ((e as InputEvent).isComposing) return;
  messageError.value = check(e, messageError.value);
  message.value = (e.target as HTMLInputElement).value;
  shareStatus.value = '';
}
async function share() {
  const t = message.value.trim();
  if (!t) { messageError.value = 'Nejdřív napiš, co chceš poslat.'; return; }
  messageError.value = '';
  const url = `${location.origin}/?m=${encode(t)}`;
  if (canShare.value) {
    try {
      await navigator.share({ text: 'Poslechni si, co ti posílám v morseovce:', url });
      dialog.value?.close();
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // closed the menu
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    shareStatus.value = 'Odkaz je zkopírovaný, vlož ho do zprávy.';
  } catch {
    shareStatus.value = `Zkopíruj si odkaz: ${url}`;
  }
}

// Someone opened a shared link: fill the text in and bring the player into view. The sound
// waits for the Play button, because browsers block it until the first click.
const form = ref<HTMLFormElement>();
onMounted(() => {
  if (!props.fromLink) return;
  const params = new URLSearchParams(location.search);
  // ?t= is the older form, with the text readable in the link.
  const t = clean(decode(params.get('m') ?? '') || (params.get('t') ?? '')).trim().slice(0, 100);
  if (!t) return;
  text.value = t;
  shared.value = true;
  hidden.value = true;
  const heading = props.labelledby && document.getElementById(props.labelledby);
  (heading || form.value)?.scrollIntoView({ block: 'start' });
  form.value?.querySelector<HTMLElement>('[type="submit"]')?.focus({ preventScroll: true });
});

onBeforeUnmount(stop);
</script>

<template>
  <!-- One root element: Astro passes its scoped-style attribute to it. -->
  <div class="mp-root">
    <form ref="form" class="mp" @submit.prevent="playing ? stop() : play()" :aria-labelledby="labelledby ?? 'mp-heading'">
      <h2 v-if="!labelledby" id="mp-heading" class="mp-title">{{ title }}</h2>
      <label id="mp-hint" :class="hint ? 'mp-hint' : 'sr-only'" for="mp-text">{{ hidden ? 'Někdo ti posílá zprávu v morseovce. Pusť si ji!' : shared ? 'Tohle ti někdo poslal:' : hint ?? 'Text' }}</label>
      <div class="mp-text">
        <input id="mp-text" :value="hidden ? '' : text" :readonly="hidden" :placeholder="hidden ? 'Skrytá zpráva' : undefined" type="text" aria-describedby="mp-error" @input="onText" @compositionend="onText" autocomplete="off" spellcheck="false" />
        <button class="btn btn-primary mp-btn" type="submit" :aria-describedby="shared ? 'mp-hint' : undefined"><span aria-hidden="true">{{ playing ? '■' : '▶' }}</span><span class="mp-btn-text">{{ playing ? 'Zastavit' : 'Přehrát' }}</span></button>
        <button class="btn btn-secondary mp-btn mp-share" type="button" aria-haspopup="dialog" title="Poslat kamarádovi" @click="openShare">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
          <span class="sr-only">Poslat kamarádovi</span>
        </button>
      </div>
      <p id="mp-error" class="mp-error" role="alert">{{ error }}</p>
      <!-- Takes no space until something plays, then slides open. -->
      <div class="mp-out" :class="{ open: playing || letters.length }">
        <div>
        <p class="mp-letters" aria-hidden="true">
          <template v-for="(l, i) in letters" :key="i">
            <span v-if="l === null" class="gap"></span>
            <span v-else class="ch" :class="{ on: i === current }">{{ l }}</span>
          </template>
        </p>
        </div>
      </div>
      <p class="sr-only" role="status" aria-live="polite">{{ status }}</p>
      <details class="mp-settings">
        <summary class="btn btn-secondary">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 7h8m6 0h4M3 17h4m6 0h8" /><circle cx="14" cy="7" r="3" /><circle cx="10" cy="17" r="3" /></svg>
          Nastavení
          <svg class="mp-chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </summary>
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
      </details>
      <div v-if="$slots.default" class="mp-more"><slot /></div>
    </form>
    <dialog ref="dialog" class="mp-dialog" aria-labelledby="mp-share-title" @click.self="dialog?.close()">
      <form class="mp-dialog-in" @submit.prevent="share">
        <h2 id="mp-share-title">Pošli kamarádovi zprávu v morseovce</h2>
        <label for="mp-message">Tvoje zpráva</label>
        <input id="mp-message" :value="message" type="text" maxlength="100" placeholder="Ahoj Petře" aria-describedby="mp-message-error" @input="onMessage" @compositionend="onMessage" autocomplete="off" spellcheck="false" autofocus />
        <p id="mp-message-error" class="mp-error" role="alert">{{ messageError }}</p>
        <div class="mp-dialog-btns">
          <button class="btn btn-primary" type="submit">{{ canShare ? 'Poslat odkaz' : 'Zkopírovat odkaz' }}</button>
          <button class="btn btn-secondary" type="button" @click="dialog?.close()">Zavřít</button>
        </div>
        <p class="mp-status" role="status" aria-live="polite">{{ shareStatus }}</p>
      </form>
    </dialog>
  </div>
</template>

<style scoped>
  .mp { border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: 1rem 1.1rem; margin: 0 0 1.5rem; }
  .mp-title { font-size: 1.1rem; font-weight: 700; margin: 0 0 .75rem; }
  .mp-hint { display: block; margin-bottom: .4rem; color: var(--muted); }
  .mp-more { margin-top: .9rem; font-size: .95rem; color: var(--muted); }
  .mp-more :deep(p) { margin: 0; }
  .mp-field { display: flex; flex-direction: column; gap: .25rem; margin-bottom: .75rem; flex: 1 1 11rem; min-width: 0; }
  .mp-label { font-weight: 700; font-size: .95rem; }
  .mp-row { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
  .mp-text { display: flex; gap: .5rem; flex-wrap: wrap; }
  .mp-text input { flex: 1 1 5rem; min-width: 0; }
  .mp-error { margin: .5rem 0 0; color: var(--error); font-weight: 700; font-size: .95rem; }
  .mp-error:empty { display: none; }
  .mp-out { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .25s ease; }
  .mp-out.open { grid-template-rows: 1fr; }
  .mp-out > * { overflow: hidden; min-height: 0; }
  @media (prefers-reduced-motion: reduce) { .mp-out { transition: none; } }
  .mp-letters { display: flex; flex-wrap: wrap; gap: .15rem .5rem; margin: 0; padding: .5rem 0; min-height: 3.6rem; box-sizing: border-box; font-size: 1.7rem; font-weight: 700; letter-spacing: .05em; }
  .mp-letters .ch { color: var(--muted); transition: color .1s; }
  .mp-letters .ch.on { color: var(--accent); }
  .mp-letters .gap { width: .8rem; }
  input[type="text"] { font: inherit; font-family: var(--font-mono); padding: .45rem .6rem; border: 1px solid var(--muted); border-radius: 6px; background: var(--bg); color: var(--text); }
  input[type="range"] { accent-color: var(--accent); }
  .mp-btn { display: inline-flex; align-items: center; justify-content: center; gap: .45rem; }
  .mp-share { min-width: 2.9rem; padding-inline: .65rem; }
  /* Phones: play is an icon too; the text stays for screen readers. */
  @media (max-width: 36rem) {
    .mp-btn { min-width: 2.9rem; padding-inline: .65rem; }
    .mp-btn-text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  }
  .mp-dialog { width: min(30rem, calc(100vw - 2rem)); padding: 0; border: 1px solid var(--accent); border-radius: var(--radius); background: var(--surface); color: var(--text); box-shadow: 0 12px 40px rgb(0 0 0 / .3); }
  .mp-dialog::backdrop { background: rgb(0 0 0 / .5); }
  .mp-dialog-in { padding: 1.25rem; }  /* the padding is here, so a click on the dialog itself is the backdrop */
  .mp-dialog h2 { margin: 0 0 .5rem; font-size: 1.25rem; }
  .mp-dialog label { display: block; margin-bottom: .3rem; font-weight: 700; }
  .mp-dialog input { width: 100%; }
  .mp-dialog-btns { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: 1rem; }
  .mp-dialog .mp-status:not(:empty) { margin-top: .8rem; }
  /* More room while the letter line is closed; it shrinks as the line slides open. */
  .mp-settings { margin-top: .75rem; transition: margin-top .25s ease; }
  .mp-out:not(.open) ~ .mp-settings { margin-top: 1.25rem; }
  @media (prefers-reduced-motion: reduce) { .mp-settings { transition: none; } }
  .mp-settings summary { display: inline-flex; align-items: center; gap: .45rem; padding: .35rem .8rem; font-size: .95rem; }
  .mp-settings summary::-webkit-details-marker { display: none; }
  .mp-settings[open] .mp-chevron { transform: rotate(180deg); }
  .mp-settings .mp-row { margin-top: .75rem; }
  .mp-status { margin: 0; overflow-wrap: anywhere; color: var(--muted); font-size: .9rem; }
</style>

/* Says Japanese words: the recorded voice in public/audio when there is a file,
   the device's own voice when there is not (or when the file cannot load). */
import { audioFile, spokenText } from './audioFile.js';

const hasWindow = typeof window !== 'undefined';
const AudioCtx = hasWindow ? window.AudioContext || window.webkitAudioContext : null;
const hasDeviceVoice =
  hasWindow && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
export const canSpeak = !!AudioCtx || hasDeviceVoice;
if (hasWindow && !canSpeak) document.body.classList.add('no-speech');

let jaVoice = null;
if (hasDeviceVoice) {
  const pick = () => {
    jaVoice = speechSynthesis.getVoices().find((v) => /^ja/i.test(v.lang)) || null;
  };
  pick();
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pick);
}

/* Speakers and earphones sleep when nothing plays, and cut off the first sound
   while they wake (がっこう is heard as "akkou"). So a near-silent hiss plays for
   half a second before every word. True silence would not wake all of them. */
const LEAD_IN = 0.5; // seconds
const FILE_WAIT = 4000; // ms to wait for a slow connection before the device voice steps in

let ctx = null;
let playing = []; // sounds to stop when another word starts
let turn = 0; // goes up with every word, so a late download cannot talk over a newer one
let timer = 0;

function start(buffer, when, loop = false) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = loop;
  source.connect(ctx.destination);
  source.start(when);
  playing.push(source);
  return source;
}

function wakeSpeaker() {
  if (!AudioCtx) return null;
  try {
    if (!ctx) {
      ctx = new AudioCtx();
      // iPhone: play even when the ring switch is on silent, as a video would
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() - 0.5) * 0.0004;
    return { hiss: start(noise, 0, true), readyAt: ctx.currentTime + LEAD_IN };
  } catch {
    return null;
  }
}

async function loadFile(path) {
  const stop = new AbortController();
  const limit = setTimeout(() => stop.abort(), FILE_WAIT);
  try {
    const r = await fetch(import.meta.env.BASE_URL + path, { signal: stop.signal });
    if (!r.ok) throw new Error(`No sound file: ${r.status}`);
    const bytes = await r.arrayBuffer();
    // The callback form also works in older Safari
    return await new Promise((ok, no) => ctx.decodeAudioData(bytes, ok, no)?.catch(() => {}));
  } finally {
    clearTimeout(limit);
  }
}

function rest() {
  stopSpeaking();
  ctx?.suspend().catch(() => {}); // saves battery until the next word
}

export function stopSpeaking() {
  turn++;
  clearTimeout(timer);
  for (const source of playing) {
    try {
      source.stop();
    } catch {
      // already stopped
    }
  }
  playing = [];
  if (hasDeviceVoice) speechSynthesis.cancel();
}

/** True when the device itself can read Japanese aloud. */
export const hasJapaneseVoice = () => !!jaVoice;

/** Says a word. Give the kanji too when there is one: it picks the right pitch.
    Whole sentences have no recording, so pass { recorded: false } for them. */
export async function speak(kana, kanji = '', { recorded = true } = {}) {
  const text = kana && (recorded ? spokenText(kana) : kana.replace(/\s/g, ''));
  if (!canSpeak || !text) return;
  stopSpeaking();
  const mine = turn;
  const began = performance.now();
  const wake = wakeSpeaker();

  if (wake && recorded) {
    try {
      const word = await loadFile(audioFile(kana, kanji));
      if (mine !== turn) return;
      const at = Math.max(wake.readyAt, ctx.currentTime);
      wake.hiss.stop(at);
      start(word, at).onended = () => {
        if (mine === turn) timer = setTimeout(rest, 1500);
      };
      return;
    } catch {
      if (mine !== turn) return;
    }
  }

  if (!hasDeviceVoice) {
    if (wake) rest();
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.rate = 0.85;
  if (jaVoice) u.voice = jaVoice;
  u.onend = () => {
    if (mine === turn && wake) timer = setTimeout(rest, 1500);
  };
  const left = LEAD_IN * 1000 - (performance.now() - began);
  timer = setTimeout(() => speechSynthesis.speak(u), Math.max(0, left));
}

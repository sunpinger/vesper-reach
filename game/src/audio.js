// A tiny synthesised sound palette: no audio files, no network. The context is created on the
// first user gesture, so browsers allow it; every cue is a short oscillator envelope.
import { AUDIO } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = AUDIO.master;
    master.connect(context.destination);
    return context;
  }

  function tone(frequency, duration, type = 'sine', volume = 0.4, slide = 0) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    if (slide !== 0) osc.frequency.linearRampToValueAtTime(Math.max(30, frequency + slide), ctx.currentTime + duration);
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function noise(duration, volume = 0.12) {
    const ctx = ensure();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(gain).connect(master);
    source.start();
  }

  return {
    unlock: () => ensure(),
    ui: () => tone(660, 0.06, 'triangle', 0.16),
    scan: () => tone(880, 0.14, 'sine', 0.16, 420),
    discovery: () => {
      tone(523, 0.18, 'sine', 0.2);
      setTimeout(() => tone(784, 0.35, 'sine', 0.18), 110);
      setTimeout(() => tone(1046, 0.5, 'sine', 0.12), 260);
    },
    thrust: () => noise(0.08, 0.05),
    jump: () => { tone(180, 0.5, 'sawtooth', 0.08, 320); noise(0.5, 0.08); },
    warning: () => tone(190, 0.35, 'square', 0.1, -40),
  };
}

'use strict';
// Sound. Every effect is synthesised here, so the game ships no audio file. A warden's footfall
// is panned and faded by where it is, which is how you hear one before you see its lantern.

function createAudio() {
  return { context: null, master: null, noise: null, muted: false };
}

/** Browsers only allow sound after a key or a click, so this is called from the first input. */
function startAudio(audio) {
  if (audio.context !== null) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    audio.context = new Ctx();
    audio.master = audio.context.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.context.destination);
    const length = Math.floor(audio.context.sampleRate * 0.4);
    audio.noise = audio.context.createBuffer(1, length, audio.context.sampleRate);
    const data = audio.noise.getChannelData(0);
    let seed = 12345;
    for (let index = 0; index < length; index += 1) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      data[index] = seed / 1073741824 - 1;
    }
  } catch (error) {
    audio.context = null;
  }
}

function audioOut(audio, gain, pan) {
  if (pan !== 0 && typeof audio.context.createStereoPanner === 'function') {
    const panner = audio.context.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    gain.connect(panner);
    panner.connect(audio.master);
  } else {
    gain.connect(audio.master);
  }
}

function playTone(audio, frequency, seconds, shape, volume, pan) {
  if (audio.context === null || audio.muted) return;
  const now = audio.context.currentTime;
  const oscillator = audio.context.createOscillator();
  const gain = audio.context.createGain();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(Math.max(0.0002, volume), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  oscillator.connect(gain);
  audioOut(audio, gain, pan || 0);
  oscillator.start(now);
  oscillator.stop(now + seconds);
}

/** A short burst of filtered noise: a footfall, a pebble landing, a door. */
function playBurst(audio, seconds, volume, pan, cutoff) {
  if (audio.context === null || audio.muted) return;
  const now = audio.context.currentTime;
  const source = audio.context.createBufferSource();
  source.buffer = audio.noise;
  const filter = audio.context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = audio.context.createGain();
  gain.gain.setValueAtTime(Math.max(0.0002, volume), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  source.connect(filter);
  filter.connect(gain);
  audioOut(audio, gain, pan || 0);
  source.start(now);
  source.stop(now + seconds);
}

/** A footstep at a place in the level, heard from where the player stands. */
function playFootfall(audio, x, y, listenerX, listenerY, heavy) {
  const dx = x - listenerX;
  const dy = y - listenerY;
  const gap = Math.hypot(dx, dy);
  const volume = (heavy ? 0.34 : 0.2) / (1 + gap / 150);
  playBurst(audio, 0.09, volume, dx / 320, heavy ? 900 : 1500);
}

function playAlarmTone(audio) {
  playTone(audio, 660, 0.18, 'square', 0.16, 0);
  playTone(audio, 880, 0.28, 'square', 0.16, 0);
}

function playSuspiciousTone(audio) {
  playTone(audio, 520, 0.16, 'triangle', 0.14, 0);
}

function playLedgerChime(audio) {
  playTone(audio, 880, 0.12, 'sine', 0.2, 0);
  playTone(audio, 1320, 0.3, 'sine', 0.18, 0);
}

function playDoorTone(audio) {
  playTone(audio, 330, 0.25, 'triangle', 0.18, 0);
  playTone(audio, 495, 0.35, 'triangle', 0.16, 0);
}

function playCaughtTone(audio) {
  playTone(audio, 220, 0.5, 'sawtooth', 0.2, 0);
  playTone(audio, 165, 0.6, 'sawtooth', 0.18, 0);
}

Sable.audio = {
  createAudio, startAudio, playTone, playBurst, playFootfall,
  playAlarmTone, playSuspiciousTone, playLedgerChime, playDoorTone, playCaughtTone,
};

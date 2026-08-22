// Web Audio API Synthesizer & Audio Player for Sound Effects
import drawSoundUrl from '../assets/sounds/draw_card.mp3';
import shuffleSoundUrl from '../assets/sounds/shuffle_deck.mp3';
import errorSoundUrl from '../assets/sounds/error.mp3';
import cardAcquiredSoundUrl from '../assets/sounds/card_acquired.mp3';

let audioCtx: AudioContext | null = null;
let soundEnabled = true;

let drawAudio: HTMLAudioElement | null = null;
let shuffleAudio: HTMLAudioElement | null = null;
let errorAudio: HTMLAudioElement | null = null;
let cardAcquiredAudio: HTMLAudioElement | null = null;

function playAudioFile(url: string, cachedRef: HTMLAudioElement | null, setCache: (el: HTMLAudioElement) => void) {
  if (!soundEnabled) return;
  try {
    let audio = cachedRef;
    if (!audio && typeof window !== 'undefined') {
      audio = new Audio(url);
      setCache(audio);
    }
    if (audio) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  } catch {
    // Fallback if audio playback is blocked
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function toggleSound(enable?: boolean): boolean {
  if (enable !== undefined) {
    soundEnabled = enable;
  } else {
    soundEnabled = !soundEnabled;
  }
  return soundEnabled;
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

/**
 * Play Card Acquired Level Up Sound Effect (for receiving Favor gift or Treasury reward)
 */
export function playCardAcquiredSound() {
  playAudioFile(cardAcquiredSoundUrl, cardAcquiredAudio, (el) => { cardAcquiredAudio = el; });
}

/**
 * Play Windows Error Sound Effect for blocked actions or errors
 */
export function playErrorSound() {
  playAudioFile(errorSoundUrl, errorAudio, (el) => { errorAudio = el; });
}

/**
 * Play Card Draw Sound Effect (oxidvideos-taking-playing-card-2)
 */
export function playDrawSound() {
  playAudioFile(drawSoundUrl, drawAudio, (el) => { drawAudio = el; });
}

/**
 * Play Deck Shuffle Sound Effect (oxidvideos-shuffling-deck-of-cards)
 */
export function playShuffleSound() {
  playAudioFile(shuffleSoundUrl, shuffleAudio, (el) => { shuffleAudio = el; });
}

/**
 * Play a card play pop sound
 */
export function playCardPlaySound() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(300, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);

  gain.gain.setValueAtTime(0.25, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}

/**
 * Play Attack / Action Blast Sound
 */
export function playAttackSound() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(600, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.2);

  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start();
  osc.stop(ctx.currentTime + 0.2);
}

/**
 * Play Drink Chime Sound
 */
export function playDrinkSound() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const startTime = ctx.currentTime + index * 0.08;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.2, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + 0.2);
  });
}

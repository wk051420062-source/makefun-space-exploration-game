// Synthesised sound only: no audio files, no network. A tiny WebAudio helper that plays short
// blips and chimes; every call is safe to make before the first user gesture (the context is
// created lazily and stays silent until the browser allows it).
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return context !== null && context.state === 'running';
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.12;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return context.state === 'running';
  }

  function tone(frequency, seconds, type, when, volume) {
    if (!ensure()) return;
    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(volume, context.currentTime + when);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + when + seconds);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(context.currentTime + when);
      oscillator.stop(context.currentTime + when + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here never breaks the game.
    }
  }

  return {
    /** A soft tick while the scanner runs. */
    tick() {
      tone(1180, 0.06, 'sine', 0, 0.5);
    },
    /** Two-note chime when a survey completes. */
    survey() {
      tone(660, 0.16, 'sine', 0, 0.9);
      tone(990, 0.28, 'sine', 0.12, 0.9);
    },
    /** Low thud when an asteroid hits the hull. */
    hit() {
      tone(110, 0.22, 'sawtooth', 0, 0.9);
      tone(70, 0.3, 'triangle', 0.02, 0.7);
    },
    /** Short warning blip when fuel runs low. */
    warn() {
      tone(440, 0.12, 'square', 0, 0.4);
      tone(440, 0.12, 'square', 0.16, 0.4);
    },
    /** Rising arpeggio when the whole sector is surveyed. */
    win() {
      tone(523, 0.18, 'sine', 0, 0.9);
      tone(659, 0.18, 'sine', 0.14, 0.9);
      tone(784, 0.18, 'sine', 0.28, 0.9);
      tone(1047, 0.4, 'sine', 0.42, 0.9);
    },
  };
}

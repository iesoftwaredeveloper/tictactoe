let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delaySec = 0,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);

  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export const soundFx = {
  moveX(enabled: boolean): void {
    if (!enabled) return;
    playTone(520, 0.09, 'triangle', 0.08);
  },
  moveO(enabled: boolean): void {
    if (!enabled) return;
    playTone(390, 0.09, 'sine', 0.08);
  },
  win(enabled: boolean): void {
    if (!enabled) return;
    playTone(523.25, 0.12, 'triangle', 0.09, 0);
    playTone(659.25, 0.12, 'triangle', 0.09, 0.09);
    playTone(783.99, 0.22, 'triangle', 0.1, 0.18);
  },
  draw(enabled: boolean): void {
    if (!enabled) return;
    playTone(440, 0.12, 'sine', 0.07, 0);
    playTone(415, 0.18, 'sine', 0.07, 0.11);
  },
  badge(enabled: boolean): void {
    if (!enabled) return;
    playTone(587.33, 0.1, 'sine', 0.08, 0);
    playTone(880, 0.22, 'sine', 0.09, 0.09);
  },
};

// Web Audio Synthesizer for Focus Mode & Dhikr Meditation Soundscapes
// Safe, offline, zero external audio URLs

let audioCtx: AudioContext | null = null;
let activeAmbientSource: AudioNode | null = null;
let activeGainNode: GainNode | null = null;
let activeLfo: OscillatorNode | null = null;
let activeLfoGain: GainNode | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Synthesizes a crisp tactile wooden bead click on every tasbih tap
 */
export function playTasbihBeadClick(volume = 0.25): void {
  if (volume <= 0) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(620, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.045);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.Q.setValueAtTime(4.0, ctx.currentTime);

    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(
      Math.min(1, volume),
      ctx.currentTime + 0.005
    );
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);

    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.05);
  } catch {
    // Ignore audio policies
  }
}

/**
 * Creates continuous soothing ambient soundscapes (stream, breeze) in pure Web Audio
 */
export function startAmbientSoundscape(
  type: "stream" | "breeze" | "silent",
  volume: number = 0.25
): void {
  stopAmbientSoundscape();
  if (type === "silent") return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    // Buffer of white noise (2 seconds looped)
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      if (type === "breeze") {
        // Pink-ish noise formula
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5;
      } else {
        // White noise for stream
        output[i] = Math.random() * 2 - 1;
      }
    }

    const whiteNoiseSource = ctx.createBufferSource();
    whiteNoiseSource.buffer = noiseBuffer;
    whiteNoiseSource.loop = true;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, volume),
      ctx.currentTime + 0.8
    );

    if (type === "stream") {
      // Stream sound: Bandpass filter modulated by LFO
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = "bandpass";
      bandpass.frequency.setValueAtTime(550, ctx.currentTime);
      bandpass.Q.setValueAtTime(2.5, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.4, ctx.currentTime); // gentle wave
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(180, ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(bandpass.frequency);

      whiteNoiseSource.connect(bandpass);
      bandpass.connect(masterGain);

      lfo.start();
      activeLfo = lfo;
      activeLfoGain = lfoGain;
    } else {
      // Breeze sound: Lowpass filter with very slow breeze modulation
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(320, ctx.currentTime);
      lowpass.Q.setValueAtTime(1.2, ctx.currentTime);

      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.12, ctx.currentTime); // very slow breeze
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(90, ctx.currentTime);

      lfo.connect(lfoGain);
      lfoGain.connect(lowpass.frequency);

      whiteNoiseSource.connect(lowpass);
      lowpass.connect(masterGain);

      lfo.start();
      activeLfo = lfo;
      activeLfoGain = lfoGain;
    }

    masterGain.connect(ctx.destination);
    whiteNoiseSource.start();

    activeAmbientSource = whiteNoiseSource;
    activeGainNode = masterGain;
  } catch {
    // Audio context error or blocked
  }
}

export function setAmbientVolume(volume: number): void {
  if (activeGainNode && audioCtx) {
    try {
      activeGainNode.gain.setValueAtTime(
        activeGainNode.gain.value,
        audioCtx.currentTime
      );
      activeGainNode.gain.linearRampToValueAtTime(
        Math.max(0, Math.min(1, volume)),
        audioCtx.currentTime + 0.1
      );
    } catch {
      // ignore
    }
  }
}

export function stopAmbientSoundscape(): void {
  const source = activeAmbientSource;
  const gain = activeGainNode;
  const lfo = activeLfo;
  const lfoGain = activeLfoGain;
  activeAmbientSource = null;
  activeGainNode = null;
  activeLfo = null;
  activeLfoGain = null;
  try {
    if (gain && audioCtx) {
      gain.gain.setValueAtTime(gain.gain.value, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioCtx.currentTime + 0.3
      );
    }
    setTimeout(() => {
      try {
        if (source) {
          (source as AudioBufferSourceNode).stop();
          source.disconnect();
        }
        if (lfo) {
          lfo.stop();
          lfo.disconnect();
        }
        if (lfoGain) {
          lfoGain.disconnect();
        }
        if (gain) {
          gain.disconnect();
        }
      } catch {
        // ignore
      }
    }, 320);
  } catch {
    // ignore
  }
}

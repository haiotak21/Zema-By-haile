// Authentic Ethiopian Pentatonic Scale Modes (Frequencies in Hz)
export const ETHIOPIAN_SCALES = {
  tizita: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33], // C, D, E, G, A, C, D
  bati: [261.63, 329.63, 349.23, 392.0, 493.88, 523.25, 659.25], // C, E, F, G, B, C, E
  ambassel: [261.63, 277.18, 349.23, 392.0, 440.0, 523.25, 554.37], // C, C#, F, G, A, C, C#
  anchihoye: [261.63, 293.66, 311.13, 392.0, 415.3, 523.25, 587.33], // C, D, Eb, G, Ab, C, D
  modern: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25],
};

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Synthesizes a 30-second authentic Ethiopian pentatonic audio track in-memory
 * and returns an AudioBuffer URL or plays directly via Web Audio.
 */
export function generatePentatonicBuffer(
  scaleType: 'tizita' | 'bati' | 'ambassel' | 'anchihoye' | 'modern' = 'tizita',
  durationSeconds = 60
): string {
  const ctx = getAudioContext();
  const sampleRate = ctx.sampleRate;
  const numSamples = sampleRate * durationSeconds;
  const buffer = ctx.createBuffer(2, numSamples, sampleRate);

  const leftChannel = buffer.getChannelData(0);
  const rightChannel = buffer.getChannelData(1);

  const freqs = ETHIOPIAN_SCALES[scaleType] || ETHIOPIAN_SCALES.tizita;
  const bpm = 92;
  const noteDuration = 60 / bpm / 2; // eighth notes

  let sampleOffset = 0;
  let noteIndex = 0;

  // Simple melody sequence pattern simulating Krar (Ethiopian traditional lyre)
  while (sampleOffset < numSamples) {
    const freq = freqs[noteIndex % freqs.length];
    const isChord = noteIndex % 4 === 0;
    const noteSamples = Math.floor(noteDuration * sampleRate);

    for (let i = 0; i < noteSamples && sampleOffset + i < numSamples; i++) {
      const t = i / sampleRate;
      // Krar plucked string simulation with exponential decay
      const decay = Math.exp(-t * 4);
      let val = Math.sin(2 * Math.PI * freq * t) * decay * 0.3;

      if (isChord) {
        const harmonyFreq = freqs[(noteIndex + 2) % freqs.length];
        val += Math.sin(2 * Math.PI * harmonyFreq * t) * decay * 0.2;
      }

      // Add warmth & resonance
      val += Math.sin(2 * Math.PI * (freq * 0.5) * t) * decay * 0.1;

      leftChannel[sampleOffset + i] = val;
      rightChannel[sampleOffset + i] = val * 0.9;
    }

    sampleOffset += noteSamples;
    noteIndex = (noteIndex + (noteIndex % 3 === 0 ? 2 : 1)) % 16;
  }

  // Create WAV blob
  const wavBlob = bufferToWav(buffer);
  return URL.createObjectURL(wavBlob);
}

function bufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const out = new DataView(new ArrayBuffer(length));
  let channels: Float32Array[] = [];
  let sampleRate = buffer.sampleRate;
  let offset = 0;

  function writeString(str: string) {
    for (let i = 0; i < str.length; i++) {
      out.setUint8(offset++, str.charCodeAt(i));
    }
  }

  function write16(val: number) {
    out.setUint16(offset, val, true);
    offset += 2;
  }

  function write32(val: number) {
    out.setUint32(offset, val, true);
    offset += 4;
  }

  writeString('RIFF');
  write32(length - 8);
  writeString('WAVE');
  writeString('fmt ');
  write32(16);
  write16(1); // PCM
  write16(numOfChan);
  write32(sampleRate);
  write32(sampleRate * 2 * numOfChan);
  write16(numOfChan * 2);
  write16(16);
  writeString('data');
  write32(length - offset - 4);

  for (let i = 0; i < buffer.numberOfChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numOfChan; ch++) {
      let sample = Math.max(-1, Math.min(1, channels[ch][i]));
      sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
      out.setInt16(offset, sample, true);
      offset += 2;
    }
  }

  return new Blob([out.buffer], { type: 'audio/wav' });
}

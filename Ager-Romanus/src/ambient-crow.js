// A crow's caw for the country ambience: synthesised, deterministic, and short.
//
// This is a one-shot buffer played on the ambience bus, not an instrument. It is
// built from two rasping bursts whose pitch falls as they fade, with a little
// deterministic noise for the roughness of a real throat. The noise uses a fixed
// seed, so the same build always gives the same samples.

const lcg = seed => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

/** Two caws, panned a little apart so the bird sits off the middle of the street. */
function caw(sampleRate) {
  const length = Math.floor(sampleRate * 0.82);
  const left = new Float32Array(length), right = new Float32Array(length);
  const noise = lcg(0x5eed1a7);
  const bursts = [
    { at: 0.03, dur: 0.20, f0: 690, f1: 470, amp: 1.0, rasp: 0.30 },
    { at: 0.44, dur: 0.17, f0: 640, f1: 450, amp: 0.62, rasp: 0.26 },
  ];
  for (const b of bursts) {
    const start = Math.floor(b.at * sampleRate);
    const n = Math.min(length - start, Math.floor(b.dur * sampleRate));
    let phase = 0, phase2 = 0, phase3 = 0, smoothed = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sampleRate, u = i / n;              // u runs 0..1 across the caw
      const f = b.f0 + (b.f1 - b.f0) * u;               // the pitch falls away
      phase += 2 * Math.PI * f / sampleRate;
      phase2 += 2 * Math.PI * (f * 2.02) / sampleRate;
      phase3 += 2 * Math.PI * (f * 3.07) / sampleRate;
      // Fast onset, a short hold, then a decay that lengthens as the caw dies.
      const attack = Math.min(1, t / 0.012);
      const env = attack * Math.exp(-t / (b.dur * (0.42 + 0.5 * u)));
      // Deterministic rasp: white noise low-passed toward the fundamental's band.
      smoothed += 0.35 * ((noise() * 2 - 1) - smoothed);
      const tone = Math.sin(phase) + 0.30 * Math.sin(phase2) + 0.12 * Math.sin(phase3);
      const v = env * b.amp * 0.42 * (tone + b.rasp * smoothed * 2.2);
      const pan = 0.5 + 0.16 * Math.sin(Math.PI * 0.5 * u);   // drifts a little across the sky
      left[start + i] += v * (1 - pan);
      right[start + i] += v * pan;
    }
  }
  return { left, right, length };
}

function toWavBase64({ left, right, length }, sampleRate) {
  const bytes = new Uint8Array(44 + length * 4);
  const view = new DataView(bytes.buffer);
  const str = (off, s) => { for (let i = 0; i < s.length; i++) bytes[off + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); view.setUint32(4, 36 + length * 4, true); str(8, 'WAVE');
  str(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);              // PCM
  view.setUint16(22, 2, true);              // stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true); // byte rate
  view.setUint16(32, 4, true);              // block align
  view.setUint16(34, 16, true);             // bits per sample
  str(36, 'data');
  view.setUint32(40, length * 4, true);
  const clamp = v => Math.max(-1, Math.min(1, v)) * 0x7fff;
  for (let i = 0; i < length; i++) {
    view.setInt16(44 + i * 4, clamp(left[i]), true);
    view.setInt16(46 + i * 4, clamp(right[i]), true);
  }
  // Chunked so a long buffer cannot overflow the argument stack.
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return 'data:audio/wav;base64,' + btoa(binary);
}

const cache = new Map();

/** A data URL for the caw, built once per sample rate and reused. */
export function crowCawURL(sampleRate = 44100) {
  if (!cache.has(sampleRate)) cache.set(sampleRate, toWavBase64(caw(sampleRate), sampleRate));
  return cache.get(sampleRate);
}

import {
  ALL_BASS_STRINGS,
  midiToFrequency,
  StringCount,
  StringId,
} from '../data/musicTheory';

export interface TunerStringSpec {
  id: StringId;
  openMidi: number;
  targetHz: number;
  octave: number;
  pitchClass: number;
}

export function getTunerStrings(stringCount: StringCount): TunerStringSpec[] {
  const ids: StringId[] =
    stringCount === 5 ? ['B', 'E', 'A', 'D', 'G'] : ['E', 'A', 'D', 'G'];
  return ids.map((id) => {
    const def = ALL_BASS_STRINGS[id];
    return {
      id,
      openMidi: def.openMidi,
      targetHz: midiToFrequency(def.openMidi),
      octave: Math.floor(def.openMidi / 12) - 1,
      pitchClass: def.openPitchClass,
    };
  });
}

export function centsOffFromTarget(detectedHz: number, targetHz: number): number {
  return 1200 * Math.log2(detectedHz / targetHz);
}

export function findClosestBassString(
  detectedHz: number,
  strings: TunerStringSpec[]
): { stringSpec: TunerStringSpec; cents: number } {
  let best = strings[0];
  let bestAbsCents = Number.POSITIVE_INFINITY;
  let bestCents = 0;

  for (const s of strings) {
    const c = centsOffFromTarget(detectedHz, s.targetHz);
    const absC = Math.abs(c);
    if (absC < bestAbsCents) {
      bestAbsCents = absC;
      bestCents = c;
      best = s;
    }
  }

  return { stringSpec: best, cents: bestCents };
}

export interface PitchDetectionFrame {
  hz: number | null;
  clarity: number;
  rms: number;
}

interface PeakCandidate {
  lag: number;
  value: number;
}

const MIN_BASS_HZ = 27.5; // Covers B0 (30.87 Hz) with generous flat margin
const MAX_BASS_HZ = 350;
const RMS_GATE = 0.0085;
const DOWNSAMPLE_FACTOR = 4;

/**
 * Specialized low-frequency bass pitch detector using downsampled Normalized
 * Square Difference Function (NSDF) autocorrelation with sub-harmonic fundamental
 * disambiguation so phone microphones don't jump up an octave on B0 / E1.
 */
export function detectBassPitch(
  timeDomainBuffer: Float32Array,
  sampleRate: number,
  targetHintHz?: number | null,
  activeBassFundamentals?: number[]
): PitchDetectionFrame {
  const N = timeDomainBuffer.length;

  // 1. Remove DC offset & compute RMS energy
  let mean = 0;
  for (let i = 0; i < N; i++) {
    mean += timeDomainBuffer[i];
  }
  mean /= N;

  let sumSq = 0;
  for (let i = 0; i < N; i++) {
    const v = timeDomainBuffer[i] - mean;
    sumSq += v * v;
  }
  const rms = Math.sqrt(sumSq / N);
  if (rms < RMS_GATE) {
    return { hz: null, clarity: 0, rms };
  }

  // 2. Boxcar downsample by 4x for fast, noise-resistant low-frequency analysis (~11-12 kHz)
  const M = Math.floor(N / DOWNSAMPLE_FACTOR);
  const ds = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const base = i * DOWNSAMPLE_FACTOR;
    ds[i] =
      (timeDomainBuffer[base] +
        timeDomainBuffer[base + 1] +
        timeDomainBuffer[base + 2] +
        timeDomainBuffer[base + 3]) *
        0.25 -
      mean;
  }

  const dsRate = sampleRate / DOWNSAMPLE_FACTOR;
  const minLag = Math.max(8, Math.floor(dsRate / MAX_BASS_HZ));
  const maxLag = Math.min(Math.floor(M * 0.56), Math.ceil(dsRate / MIN_BASS_HZ));
  if (maxLag <= minLag + 4) {
    return { hz: null, clarity: 0, rms };
  }

  // Precompute prefix cumulative sum of squares for O(1) window energy normalization
  const cumSq = new Float32Array(M + 1);
  for (let i = 0; i < M; i++) {
    cumSq[i + 1] = cumSq[i] + ds[i] * ds[i];
  }

  // 3. Compute Normalized Autocorrelation (NSDF) over [minLag..maxLag]
  const nsdf = new Float32Array(maxLag + 1);
  const windowLen = M - maxLag;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let acf = 0;
    for (let i = 0; i < windowLen; i++) {
      acf += ds[i] * ds[i + lag];
    }
    const energyA = cumSq[windowLen];
    const energyB = cumSq[lag + windowLen] - cumSq[lag];
    const denom = energyA + energyB;
    nsdf[lag] = denom > 1e-9 ? (2 * acf) / denom : 0;
  }

  // 4. Collect positive local maxima (one peak per positive lobe)
  const peaks: PeakCandidate[] = [];
  let inPositiveLobe = false;
  let lobeBestLag = -1;
  let lobeBestVal = -1;

  for (let lag = minLag + 1; lag < maxLag; lag++) {
    const v = nsdf[lag];
    if (v > 0) {
      if (!inPositiveLobe) {
        inPositiveLobe = true;
        lobeBestLag = lag;
        lobeBestVal = v;
      } else if (v > lobeBestVal) {
        lobeBestLag = lag;
        lobeBestVal = v;
      }
    } else if (inPositiveLobe) {
      if (lobeBestVal > 0.45 && lobeBestLag > minLag && lobeBestLag < maxLag) {
        peaks.push({ lag: lobeBestLag, value: lobeBestVal });
      }
      inPositiveLobe = false;
      lobeBestLag = -1;
      lobeBestVal = -1;
    }
  }
  if (inPositiveLobe && lobeBestVal > 0.45 && lobeBestLag > minLag && lobeBestLag < maxLag) {
    peaks.push({ lag: lobeBestLag, value: lobeBestVal });
  }

  if (peaks.length === 0) {
    return { hz: null, clarity: 0, rms };
  }

  let globalMax = 0;
  for (const p of peaks) {
    if (p.value > globalMax) globalMax = p.value;
  }
  if (globalMax < 0.56) {
    return { hz: null, clarity: globalMax, rms };
  }

  // Start with the first strong peak (standard McLeod key-maximum selection)
  const keyThreshold = globalMax * 0.84;
  let chosen = peaks.find((p) => p.value >= keyThreshold) ?? peaks[0];

  // 5. Sub-harmonic / Fundamental Disambiguation for Bass (avoids 2nd/3rd harmonic octave jumps)
  // Helper to locate best NSDF peak near an expected longer lag
  const findPeakNearLag = (expectedLag: number, toleranceRatio = 0.055): PeakCandidate | null => {
    const low = Math.max(minLag + 1, Math.floor(expectedLag * (1 - toleranceRatio)));
    const high = Math.min(maxLag - 1, Math.ceil(expectedLag * (1 + toleranceRatio)));
    if (low >= high) return null;
    let bestL = -1;
    let bestV = -1;
    for (let l = low; l <= high; l++) {
      if (nsdf[l] >= nsdf[l - 1] && nsdf[l] >= nsdf[l + 1] && nsdf[l] > bestV) {
        bestV = nsdf[l];
        bestL = l;
      }
    }
    return bestL !== -1 ? { lag: bestL, value: bestV } : null;
  };

  // Check if doubling or tripling the lag (going down 1 octave or 1 octave + 5th)
  // reveals the true bass fundamental strongly present in the waveform.
  const candFreq = dsRate / chosen.lag;
  const sub2 = findPeakNearLag(chosen.lag * 2, 0.05);
  const sub3 = findPeakNearLag(chosen.lag * 3, 0.05);

  const isNearBassFundamental = (freq: number): boolean => {
    if (targetHintHz && Math.abs(centsOffFromTarget(freq, targetHintHz)) < 260) {
      return true;
    }
    if (activeBassFundamentals) {
      for (const f0 of activeBassFundamentals) {
        if (Math.abs(centsOffFromTarget(freq, f0)) < 220) {
          return true;
        }
      }
    }
    return freq >= 28 && freq <= 110;
  };

  if (sub2) {
    const sub2Freq = dsRate / sub2.lag;
    const nearKnownFundamental = isNearBassFundamental(sub2Freq);
    const minRatio = nearKnownFundamental && candFreq > 56 ? 0.68 : 0.84;
    if (sub2.value >= chosen.value * minRatio && sub2.value >= 0.56) {
      chosen = sub2;
    }
  }

  if (sub3) {
    const sub3Freq = dsRate / sub3.lag;
    const nearKnownFundamental = isNearBassFundamental(sub3Freq);
    if (
      nearKnownFundamental &&
      sub3Freq >= MIN_BASS_HZ &&
      sub3Freq <= 75 &&
      sub3.value >= chosen.value * 0.72 &&
      sub3.value >= 0.58
    ) {
      chosen = sub3;
    }
  }

  // If manual target string is explicitly selected, check whether the detected pitch
  // is an exact 2nd harmonic of that locked string and fold down if fundamental energy exists.
  if (targetHintHz && targetHintHz <= 65) {
    const detectedNow = dsRate / chosen.lag;
    if (Math.abs(centsOffFromTarget(detectedNow, targetHintHz * 2)) < 200) {
      const targetSub = findPeakNearLag(chosen.lag * 2, 0.06);
      if (targetSub && targetSub.value >= 0.5) {
        chosen = targetSub;
      }
    }
  }

  // 6. Parabolic interpolation around chosen lag for sub-cent precision
  const lagIdx = chosen.lag;
  const y0 = nsdf[lagIdx - 1];
  const y1 = nsdf[lagIdx];
  const y2 = nsdf[lagIdx + 1];
  const denom = y0 - 2 * y1 + y2;
  const shift = Math.abs(denom) > 1e-9 ? 0.5 * ((y0 - y2) / denom) : 0;
  const refinedLag = lagIdx + Math.max(-0.5, Math.min(0.5, shift));

  const hz = dsRate / refinedLag;
  if (!Number.isFinite(hz) || hz < MIN_BASS_HZ || hz > MAX_BASS_HZ) {
    return { hz: null, clarity: chosen.value, rms };
  }

  return { hz, clarity: chosen.value, rms };
}

/**
 * Plays a gentle, clean confirmation "ding / ping" when a string stabilizes in tune.
 */
export function playTunerConfirmationPing(ctx: AudioContext | null): void {
  if (!ctx || ctx.state === 'closed') return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime + 0.005;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    gain.connect(ctx.destination);

    // Primary crystalline ping (C6 = 1046.5 Hz)
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1046.5, now);
    osc1.connect(gain);
    osc1.onended = () => {
      try {
        osc1.disconnect();
        gain.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    };
    osc1.start(now);
    osc1.stop(now + 0.36);

    // Subtle harmonic shimmer (G6 = 1567.98 Hz)
    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.0001, now);
    harmonicGain.gain.linearRampToValueAtTime(0.06, now + 0.01);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    harmonicGain.connect(ctx.destination);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1567.98, now);
    osc2.connect(harmonicGain);
    osc2.onended = () => {
      try {
        osc2.disconnect();
        harmonicGain.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    };
    osc2.start(now);
    osc2.stop(now + 0.24);
  } catch {
    // Ignore audio context edge errors
  }
}

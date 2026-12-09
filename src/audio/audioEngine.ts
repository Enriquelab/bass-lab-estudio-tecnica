import { midiToFrequency, StringId } from '../data/musicTheory';
import {
  DrumVariationId,
  getCellStartIndices,
  getGroupingSpec,
  getTimeSignatureSpec,
  TimeSignatureId,
  TimeSignatureSpec,
} from '../data/meters';
import {
  BassToneId,
  DrumStyleId,
  NoteArticulation,
  ResolvedSequenceNote,
} from '../data/patterns';

export type RhythmicSubdivision = 'quarters' | 'eighths' | 'sixteenths' | 'triplets';

export interface ScheduledVisualEvent {
  id: number;
  time: number; // exact AudioContext.currentTime when event triggers
  endTime: number; // exact AudioContext.currentTime when bass note ends
  step: number;
  beat: number; // 0-based active pulse index within current time signature
  isCellStart?: boolean;
  activeNote: ResolvedSequenceNote | null;
}

export interface EngineTransportConfig {
  bpm: number;
  bassEnabled: boolean;
  drumsEnabled: boolean;
  metronomeEnabled: boolean;
  bassVolume: number; // 0..1
  drumsVolume: number; // 0..1
  metronomeVolume: number; // 0..1
  drumStyle: DrumStyleId;
  drumSubdivision: RhythmicSubdivision;
  metronomeSubdivision: RhythmicSubdivision;
  timeSignature?: TimeSignatureId;
  accentGroupingId?: string;
  drumVariation?: DrumVariationId;
  bassTone: BassToneId;
  swingAmount: number;
  totalSteps: number;
  sequence: ResolvedSequenceNote[];
}

interface ActiveVoice {
  stop: (fadeTime: number) => void;
}

interface ScheduledRhythmEntry {
  source: AudioScheduledSourceNode;
  gain?: GainNode;
  cleanupNodes: AudioNode[];
}

class BassAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private bassBus: GainNode | null = null;
  private drumBus: GainNode | null = null;
  private metroBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeStringVoices = new Map<string, ActiveVoice>();
  private scheduledRhythmNodes = new Set<ScheduledRhythmEntry>();

  // Scheduler state
  private isPlaying = false;
  private timerId: number | null = null;
  private currentStep = 0;
  private rhythmStep = 0;
  private nextStepTime = 0;
  private visualEventSeq = 0;
  private onVisualEventScheduled: ((event: ScheduledVisualEvent) => void) | null = null;

  private config: EngineTransportConfig = {
    bpm: 96,
    bassEnabled: true,
    drumsEnabled: true,
    metronomeEnabled: false,
    bassVolume: 0.85,
    drumsVolume: 0.65,
    metronomeVolume: 0.55,
    drumStyle: 'rock',
    drumSubdivision: 'eighths',
    metronomeSubdivision: 'quarters',
    timeSignature: '4/4',
    accentGroupingId: '4',
    drumVariation: 'cell-accent',
    bassTone: 'precision',
    swingAmount: 0,
    totalSteps: 16,
    sequence: [],
  };

  /**
   * Synchronously creates and resumes the shared AudioContext WITHOUT await.
   * Safe for Chrome Android & iOS Safari direct touch handlers.
   */
  public ensureContextSync(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxCtor) return null;

      const ctx = new AudioCtxCtor();
      this.ctx = ctx;

      // Protected Master Bus: Sub-bass safety HPF (26Hz) -> DynamicsCompressorNode -> Master Gain -> Destination
      const subSafetyFilter = ctx.createBiquadFilter();
      subSafetyFilter.type = 'highpass';
      subSafetyFilter.frequency.setValueAtTime(26, ctx.currentTime);
      subSafetyFilter.Q.setValueAtTime(0.7, ctx.currentTime);

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, ctx.currentTime);
      compressor.knee.setValueAtTime(16, ctx.currentTime);
      compressor.ratio.setValueAtTime(6, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.14, ctx.currentTime);
      this.compressor = compressor;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.92, ctx.currentTime);
      this.masterGain = masterGain;

      const bassBus = ctx.createGain();
      bassBus.gain.setValueAtTime(this.config.bassVolume, ctx.currentTime);
      this.bassBus = bassBus;

      const drumBus = ctx.createGain();
      drumBus.gain.setValueAtTime(this.config.drumsVolume, ctx.currentTime);
      this.drumBus = drumBus;

      const metroBus = ctx.createGain();
      metroBus.gain.setValueAtTime(this.config.metronomeVolume, ctx.currentTime);
      this.metroBus = metroBus;

      bassBus.connect(subSafetyFilter);
      drumBus.connect(subSafetyFilter);
      metroBus.connect(compressor); // Metronome bypasses sub filter straight to protected bus

      subSafetyFilter.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Pre-allocate short reusable noise buffer for percussion & finger pluck transients
      const sampleRate = ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.4);
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      // Trigger resume synchronously inside user gesture WITHOUT blocking via await
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public updateConfig(partial: Partial<EngineTransportConfig>): void {
    const meterChanged =
      partial.timeSignature !== undefined &&
      partial.timeSignature !== this.config.timeSignature;
    const groupingChanged =
      partial.accentGroupingId !== undefined &&
      partial.accentGroupingId !== this.config.accentGroupingId;
    this.config = { ...this.config, ...partial };

    const ctx = this.ctx;
    if (meterChanged || groupingChanged) {
      if (ctx && this.isPlaying) {
        const now = ctx.currentTime;
        this.clearScheduledRhythmNodes(now);
        if (meterChanged) {
          this.rhythmStep = 0;
          this.nextStepTime = now + 0.055;
        }
      } else if (meterChanged) {
        this.rhythmStep = 0;
      }
    }
    if (ctx) {
      const now = ctx.currentTime;
      if (partial.bassVolume !== undefined && this.bassBus) {
        this.bassBus.gain.setTargetAtTime(partial.bassVolume, now, 0.015);
      }
      if ((partial.drumsVolume !== undefined || partial.drumsEnabled !== undefined) && this.drumBus) {
        const target = this.config.drumsEnabled ? this.config.drumsVolume : 0;
        this.drumBus.gain.setTargetAtTime(target, now, 0.012);
      }
      if ((partial.metronomeVolume !== undefined || partial.metronomeEnabled !== undefined) && this.metroBus) {
        const target = this.config.metronomeEnabled ? this.config.metronomeVolume : 0;
        this.metroBus.gain.setTargetAtTime(target, now, 0.012);
      }
    }
  }

  public setVisualScheduleListener(
    cb: ((event: ScheduledVisualEvent) => void) | null
  ): void {
    this.onVisualEventScheduled = cb;
  }

  public getCurrentTime(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  public clearActiveBassVoices(resetStep = false): void {
    if (this.ctx) {
      const now = this.ctx.currentTime;
      for (const [key, voice] of this.activeStringVoices.entries()) {
        if (key.startsWith('seq-')) {
          voice.stop(now);
          this.activeStringVoices.delete(key);
        }
      }
      if (resetStep && this.isPlaying) {
        this.currentStep = 0;
        this.rhythmStep = 0;
        this.nextStepTime = now + 0.075;
      }
    }
  }

  /**
   * Synchronous electric bass note synthesizer (Precision / Jazz / Slap / Fretless).
   * Combines round fundamental + warm 2nd & 3rd harmonics so low B0/E1 cut clearly on phone speakers
   * while remaining deep and organic on headphones.
   */
  public playBassNoteSync(
    midi: number,
    options?: {
      durationSec?: number;
      velocity?: number;
      tone?: BassToneId;
      articulation?: NoteArticulation;
      stringKey?: StringId | string;
      startTime?: number;
    }
  ): void {
    const ctx = this.ensureContextSync();
    if (!ctx || !this.bassBus) return;

    const now = options?.startTime ?? ctx.currentTime;
    const freq = midiToFrequency(midi);
    const velocity = Math.max(0.15, Math.min(1, options?.velocity ?? 0.9));
    const tone = options?.tone ?? this.config.bassTone;
    const articulation = options?.articulation ?? 'finger';
    const isGhost = articulation === 'ghost';
    const durationSec = isGhost ? 0.075 : Math.max(0.12, options?.durationSec ?? 0.72);
    const voiceKey = options?.stringKey ?? 'manual';

    // Gently choke previous voice on the same string so low frequencies stay tight and clear
    const prevVoice = this.activeStringVoices.get(voiceKey);
    if (prevVoice) {
      prevVoice.stop(now);
    }

    // Voice output gain envelope
    const envGain = ctx.createGain();
    const peakGain = (isGhost ? 0.32 : 0.62) * velocity;

    envGain.gain.setValueAtTime(0.0001, now);
    envGain.gain.linearRampToValueAtTime(peakGain, now + 0.007); // 7ms click-free attack
    if (isGhost) {
      envGain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
    } else {
      const decayTarget = peakGain * (tone === 'slap' || articulation === 'pop' ? 0.48 : 0.64);
      envGain.gain.exponentialRampToValueAtTime(Math.max(0.001, decayTarget), now + Math.min(0.16, durationSec * 0.45));
      envGain.gain.setValueAtTime(Math.max(0.001, decayTarget), now + Math.max(0.05, durationSec - 0.06));
      envGain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec + 0.04);
    }

    // Dynamic Low-Pass Filter simulating magnetic pickups + string decay
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    let baseCutoff = Math.max(260, freq * 3.8);
    let attackCutoff = Math.min(2600, Math.max(680, freq * 10));
    let filterQ = 1.4;

    if (tone === 'precision') {
      baseCutoff = Math.max(240, freq * 3.5);
      attackCutoff = Math.min(1900, Math.max(620, freq * 8.5));
      filterQ = 1.2;
    } else if (tone === 'jazz') {
      baseCutoff = Math.max(320, freq * 4.8);
      attackCutoff = Math.min(2700, Math.max(850, freq * 11.5));
      filterQ = 2.0;
    } else if (tone === 'slap' || articulation === 'slap' || articulation === 'pop') {
      baseCutoff = Math.max(420, freq * 5.8);
      attackCutoff = Math.min(4200, Math.max(1500, freq * 17));
      filterQ = 2.4;
    } else if (tone === 'fretless' || articulation === 'fretless') {
      baseCutoff = Math.max(310, freq * 4.4);
      attackCutoff = Math.min(2300, Math.max(760, freq * 9.5));
      filterQ = 2.6; // Singing nasal bridge-pickup vocal warmth
    }

    if (isGhost) {
      attackCutoff = 480;
      baseCutoff = 200;
      filterQ = 1.0;
    }

    filter.Q.setValueAtTime(filterQ, now);
    filter.frequency.setValueAtTime(attackCutoff, now);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(120, baseCutoff),
      now + (isGhost ? 0.045 : 0.19)
    );

    // Subtle mid-warmth EQ boost (~140-220Hz) for smartphone/laptop speaker translation
    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'peaking';
    warmthFilter.frequency.setValueAtTime(Math.min(320, Math.max(115, freq * 2)), now);
    warmthFilter.Q.setValueAtTime(1.1, now);
    warmthFilter.gain.setValueAtTime(3.2, now);

    filter.connect(warmthFilter);
    warmthFilter.connect(envGain);
    envGain.connect(this.bassBus);

    // 1. Fundamental Oscillator (Warm Sine + Triangle mix)
    const oscFund = ctx.createOscillator();
    oscFund.type = 'sine';
    const gainFund = ctx.createGain();
    // Low notes (B0/E1) slightly balance fundamental so harmonics carry cleanly without mud
    const fundWeight = freq < 52 ? 0.62 : 0.72;
    gainFund.gain.setValueAtTime(fundWeight, now);

    // 2. 2nd Harmonic (Octave above — essential for clarity on mobile speakers + body)
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    const gain2 = ctx.createGain();
    const harm2Weight =
      tone === 'slap' || articulation === 'slap' || articulation === 'pop'
        ? 0.44
        : freq < 55
        ? 0.42
        : 0.34;
    gain2.gain.setValueAtTime(harm2Weight, now);

    // 3. 3rd Harmonic (Roundwound string character & Precision/Jazz bite)
    const osc3 = ctx.createOscillator();
    osc3.type = tone === 'slap' || articulation === 'pop' ? 'sawtooth' : 'sine';
    const gain3 = ctx.createGain();
    const harm3Weight =
      isGhost
        ? 0.08
        : tone === 'slap' || articulation === 'pop'
        ? 0.28
        : tone === 'jazz' || tone === 'fretless'
        ? 0.22
        : 0.16;
    gain3.gain.setValueAtTime(harm3Weight, now);

    // Micro pitch physics: slight sharp pluck settle on attack (realistic string excursion)
    const attackDetuneFactor =
      articulation === 'slap' || articulation === 'pop'
        ? 1.014
        : articulation === 'fretless'
        ? 0.992 // subtle upward fretless slide-in
        : 1.005;

    oscFund.frequency.setValueAtTime(freq * attackDetuneFactor, now);
    oscFund.frequency.exponentialRampToValueAtTime(freq, now + (articulation === 'fretless' ? 0.055 : 0.025));

    osc2.frequency.setValueAtTime(freq * 2 * attackDetuneFactor, now);
    osc2.frequency.exponentialRampToValueAtTime(freq * 2, now + 0.025);

    osc3.frequency.setValueAtTime(freq * 3 * attackDetuneFactor, now);
    osc3.frequency.exponentialRampToValueAtTime(freq * 3, now + 0.025);

    oscFund.connect(gainFund);
    gainFund.connect(filter);

    osc2.connect(gain2);
    gain2.connect(filter);

    osc3.connect(gain3);
    gain3.connect(filter);

    // 4. Tactile Finger / Thumb Attack Transient (Filtered short noise burst)
    let noiseSource: AudioBufferSourceNode | null = null;
    if (this.noiseBuffer) {
      noiseSource = ctx.createBufferSource();
      noiseSource.buffer = this.noiseBuffer;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      const centerHz =
        articulation === 'slap' || articulation === 'pop' || tone === 'slap'
          ? 2400
          : isGhost
          ? 650
          : 1050;
      noiseFilter.frequency.setValueAtTime(centerHz, now);
      noiseFilter.Q.setValueAtTime(1.8, now);

      const noiseGain = ctx.createGain();
      const transientPeak =
        (articulation === 'slap' || articulation === 'pop' || tone === 'slap'
          ? 0.38
          : isGhost
          ? 0.34
          : 0.14) * velocity;
      noiseGain.gain.setValueAtTime(transientPeak, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0005, now + (isGhost ? 0.04 : 0.022));

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.bassBus);

      const srcRef = noiseSource;
      srcRef.onended = () => {
        try {
          srcRef.disconnect();
          noiseFilter.disconnect();
          noiseGain.disconnect();
        } catch {
          // Ignore
        }
      };

      noiseSource.start(now);
      noiseSource.stop(now + 0.05);
    }

    const stopAt = now + durationSec + 0.06;
    oscFund.start(now);
    osc2.start(now);
    osc3.start(now);
    oscFund.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);

    const stopVoice = (fadeAt: number) => {
      try {
        const t = Math.max(ctx.currentTime, fadeAt);
        envGain.gain.cancelScheduledValues(t);
        envGain.gain.setTargetAtTime(0.0001, t, 0.012);
        const cut = t + 0.055;
        oscFund.stop(cut);
        osc2.stop(cut);
        osc3.stop(cut);
      } catch {
        // Already stopped
      }
    };

    const voiceObj: ActiveVoice = { stop: stopVoice };
    this.activeStringVoices.set(voiceKey, voiceObj);

    oscFund.onended = () => {
      if (this.activeStringVoices.get(voiceKey) === voiceObj) {
        this.activeStringVoices.delete(voiceKey);
      }
      try {
        oscFund.disconnect();
        gainFund.disconnect();
        osc2.disconnect();
        gain2.disconnect();
        osc3.disconnect();
        gain3.disconnect();
        filter.disconnect();
        warmthFilter.disconnect();
        envGain.disconnect();
      } catch {
        // Ignore
      }
    };
  }

  // ==================== DRUM SYNTHESIS ====================

  private trackRhythmNode(
    source: AudioScheduledSourceNode,
    gain?: GainNode,
    cleanupNodes: AudioNode[] = []
  ): void {
    const entry: ScheduledRhythmEntry = {
      source,
      gain,
      cleanupNodes: gain ? [gain, ...cleanupNodes] : cleanupNodes,
    };
    this.scheduledRhythmNodes.add(entry);
    source.onended = () => {
      this.scheduledRhythmNodes.delete(entry);
      try {
        source.disconnect();
      } catch {
        // Ignore
      }
      for (const n of entry.cleanupNodes) {
        try {
          n.disconnect();
        } catch {
          // Ignore
        }
      }
    };
  }

  private clearScheduledRhythmNodes(now: number): void {
    for (const entry of this.scheduledRhythmNodes) {
      try {
        if (entry.gain) {
          entry.gain.gain.cancelScheduledValues(now);
          entry.gain.gain.setTargetAtTime(0.0001, now, 0.004);
          entry.source.stop(now + 0.018);
        } else {
          entry.source.stop(now);
        }
      } catch {
        // Already stopped
      }
    }
    this.scheduledRhythmNodes.clear();
  }

  private triggerKick(time: number, velocity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.drumBus) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.085);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.85 * velocity, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.drumBus);
    this.trackRhythmNode(osc, gain);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private triggerSnare(time: number, velocity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.drumBus) return;

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1250, time);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.48 * velocity, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.145);

      noise.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.drumBus);
      this.trackRhythmNode(noise, nGain, [hp]);
      noise.start(time);
      noise.stop(time + 0.16);
    }

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(195, time);
    body.frequency.exponentialRampToValueAtTime(118, time + 0.075);

    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.36 * velocity, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    body.connect(bGain);
    bGain.connect(this.drumBus);
    this.trackRhythmNode(body, bGain);
    body.start(time);
    body.stop(time + 0.12);
  }

  private triggerHiHat(time: number, velocity: number, open: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.drumBus || !this.noiseBuffer) return;

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7200, time);

    const gain = ctx.createGain();
    const dur = open ? 0.19 : 0.04;
    gain.gain.setValueAtTime((open ? 0.24 : 0.2) * velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    noise.connect(hp);
    hp.connect(gain);
    gain.connect(this.drumBus);
    this.trackRhythmNode(noise, gain, [hp]);
    noise.start(time);
    noise.stop(time + dur + 0.02);
  }

  private triggerRide(time: number, velocity: number, isBell: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.drumBus) return;

    // Metallic shimmer component (filtered high-frequency noise)
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isBell ? 5600 : 6800, time);
      bp.Q.setValueAtTime(isBell ? 2.4 : 1.5, time);

      const nGain = ctx.createGain();
      const dur = isBell ? 0.24 : 0.16;
      nGain.gain.setValueAtTime((isBell ? 0.22 : 0.17) * velocity, time);
      nGain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

      noise.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.drumBus);
      this.trackRhythmNode(noise, nGain, [bp]);
      noise.start(time);
      noise.stop(time + dur + 0.02);
    }

    // Crisp metallic ride ping / bell overtone
    const ping = ctx.createOscillator();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(isBell ? 2780 : 3420, time);
    const pGain = ctx.createGain();
    const pDur = isBell ? 0.22 : 0.11;
    pGain.gain.setValueAtTime((isBell ? 0.14 : 0.07) * velocity, time);
    pGain.gain.exponentialRampToValueAtTime(0.0006, time + pDur);

    ping.connect(pGain);
    pGain.connect(this.drumBus);
    this.trackRhythmNode(ping, pGain);
    ping.start(time);
    ping.stop(time + pDur + 0.015);
  }

  // ==================== METRONOME CLICK ====================

  private triggerMetronomeClick(
    time: number,
    level: 'downbeat' | 'cell' | 'beat' | 'subStrong' | 'sub'
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.metroBus) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';

    let baseHz = 920;
    let peak = 0.38;
    let dur = 0.034;

    if (level === 'downbeat') {
      baseHz = 1480;
      peak = 0.68;
      dur = 0.042;
    } else if (level === 'cell') {
      baseHz = 1180;
      peak = 0.52;
      dur = 0.036;
    } else if (level === 'beat') {
      baseHz = 900;
      peak = 0.36;
      dur = 0.032;
    } else if (level === 'subStrong') {
      baseHz = 760;
      peak = 0.22;
      dur = 0.022;
    } else {
      baseHz = 680;
      peak = 0.15;
      dur = 0.018;
    }

    osc.frequency.setValueAtTime(baseHz, time);
    osc.frequency.exponentialRampToValueAtTime(baseHz * 0.78, time + dur * 0.65);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(gain);
    gain.connect(this.metroBus);
    this.trackRhythmNode(osc, gain);
    osc.start(time);
    osc.stop(time + dur + 0.008);
  }

  // ==================== METER-AWARE BEAT-LOCKED SUBDIVISIONS ====================

  private scheduleMetronomePulse(
    pulseIndex: number,
    isCellStart: boolean,
    pulseTime: number,
    pulseDuration: number,
    isEighthMeter: boolean
  ): void {
    const sub = this.config.metronomeSubdivision;
    const primaryLevel: 'downbeat' | 'cell' | 'beat' =
      pulseIndex === 0 ? 'downbeat' : isCellStart ? 'cell' : 'beat';

    if (sub === 'quarters') {
      this.triggerMetronomeClick(pulseTime, primaryLevel);
    } else if (sub === 'eighths') {
      this.triggerMetronomeClick(pulseTime, primaryLevel);
      this.triggerMetronomeClick(pulseTime + pulseDuration * 0.5, 'subStrong');
    } else if (sub === 'sixteenths') {
      this.triggerMetronomeClick(pulseTime, primaryLevel);
      if (isEighthMeter) {
        this.triggerMetronomeClick(pulseTime + pulseDuration * 0.5, 'subStrong');
      } else {
        this.triggerMetronomeClick(pulseTime + pulseDuration * 0.25, 'sub');
        this.triggerMetronomeClick(pulseTime + pulseDuration * 0.5, 'subStrong');
        this.triggerMetronomeClick(pulseTime + pulseDuration * 0.75, 'sub');
      }
    } else if (sub === 'triplets') {
      this.triggerMetronomeClick(pulseTime, primaryLevel);
      this.triggerMetronomeClick(pulseTime + pulseDuration * (1 / 3), 'sub');
      this.triggerMetronomeClick(pulseTime + pulseDuration * (2 / 3), 'sub');
    }
  }

  private scheduleHiHatSubdivision(
    pulseIndex: number,
    isCellStart: boolean,
    pulseTime: number,
    pulseDuration: number,
    sub: RhythmicSubdivision,
    isEighthMeter: boolean,
    useRide: boolean
  ): void {
    const hitCymbal = (t: number, vel: number, accent: boolean) => {
      if (useRide) {
        this.triggerRide(t, vel, accent);
      } else {
        this.triggerHiHat(t, vel, false);
      }
    };

    const downVel = pulseIndex === 0 ? 0.92 : isCellStart ? 0.84 : 0.68;
    const isBellAccent = pulseIndex === 0;

    if (sub === 'quarters') {
      hitCymbal(pulseTime, downVel, isBellAccent);
    } else if (sub === 'eighths') {
      hitCymbal(pulseTime, downVel, isBellAccent);
      hitCymbal(pulseTime + pulseDuration * 0.5, useRide ? 0.55 : 0.5, false);
    } else if (sub === 'sixteenths') {
      hitCymbal(pulseTime, downVel, isBellAccent);
      if (isEighthMeter) {
        hitCymbal(pulseTime + pulseDuration * 0.5, 0.58, false);
      } else {
        hitCymbal(pulseTime + pulseDuration * 0.25, 0.34, false);
        hitCymbal(pulseTime + pulseDuration * 0.5, 0.64, false);
        hitCymbal(pulseTime + pulseDuration * 0.75, 0.42, false);
      }
    } else if (sub === 'triplets') {
      hitCymbal(pulseTime, downVel, isBellAccent);
      hitCymbal(pulseTime + pulseDuration * (2 / 3), 0.56, false);
    }
  }

  private triggerRimClick(time: number, velocity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.drumBus) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1280, time);
    osc.frequency.exponentialRampToValueAtTime(460, time + 0.022);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, time);
    bp.Q.setValueAtTime(2.6, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.46 * velocity, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.042);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.drumBus);
    this.trackRhythmNode(osc, gain, [bp]);
    osc.start(time);
    osc.stop(time + 0.05);

    if (this.noiseBuffer) {
      const clickNoise = ctx.createBufferSource();
      clickNoise.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2800, time);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.18 * velocity, time);
      nGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.025);

      clickNoise.connect(hp);
      hp.connect(nGain);
      nGain.connect(this.drumBus);
      this.trackRhythmNode(clickNoise, nGain, [hp]);
      clickNoise.start(time);
      clickNoise.stop(time + 0.032);
    }
  }

  private scheduleFourFourByGenre(
    pulseIndex: number,
    pulseTime: number,
    pulseDuration: number,
    sub: RhythmicSubdivision,
    variation: DrumVariationId,
    style: DrumStyleId
  ): void {
    const useRide = variation === 'ostinato' || style === 'fusion' || style === 'blues';
    const isKickAnchor = variation === 'kick-anchor';
    const dynScale = variation === 'ostinato' ? 0.86 : 1.0;

    // 1. REGGAE (One-Drop: beat 1 stays open, kick + rimshot/snare lock together on beat 3)
    if (style === 'reggae') {
      if (sub === 'quarters') {
        this.triggerHiHat(pulseTime, pulseIndex === 2 ? 0.72 : 0.48, false);
      } else if (sub === 'triplets') {
        this.triggerHiHat(pulseTime, 0.52, false);
        this.triggerHiHat(pulseTime + pulseDuration * (2 / 3), 0.44, false);
      } else {
        this.triggerHiHat(pulseTime, 0.46, false);
        this.triggerHiHat(
          pulseTime + pulseDuration * 0.5,
          pulseIndex === 1 || pulseIndex === 3 ? 0.68 : 0.42,
          pulseIndex === 3 && !isKickAnchor
        );
      }

      if (pulseIndex === 0) {
        if (isKickAnchor) {
          this.triggerKick(pulseTime, 0.58);
        }
      } else if (pulseIndex === 1) {
        if (sub === 'sixteenths') {
          this.triggerRimClick(pulseTime + pulseDuration * 0.75, 0.34 * dynScale);
        }
      } else if (pulseIndex === 2) {
        // Signature One-Drop on beat 3
        this.triggerKick(pulseTime, 1.0 * dynScale);
        this.triggerRimClick(pulseTime, 0.94 * dynScale);
        this.triggerSnare(pulseTime, 0.46 * dynScale);
      } else if (pulseIndex === 3) {
        this.triggerRimClick(pulseTime + pulseDuration * 0.5, 0.36 * dynScale);
      }
      return;
    }

    // 2. LATINO (Tumbao / Cascara: anticipated kick on & of 2 and beat 4 + clave rim accents)
    if (style === 'latino') {
      const cymbalHit = (t: number, v: number, bell = false) => {
        if (variation === 'ostinato') {
          this.triggerRide(t, v, bell);
        } else {
          this.triggerHiHat(t, v, false);
        }
      };

      if (sub === 'quarters') {
        cymbalHit(pulseTime, pulseIndex === 0 ? 0.82 : 0.62, pulseIndex === 0);
      } else if (sub === 'triplets') {
        cymbalHit(pulseTime, 0.7, pulseIndex === 0);
        cymbalHit(pulseTime + pulseDuration * (2 / 3), 0.52, false);
      } else {
        cymbalHit(pulseTime, pulseIndex === 0 || pulseIndex === 2 ? 0.78 : 0.56, pulseIndex === 0);
        cymbalHit(pulseTime + pulseDuration * 0.5, 0.64, false);
        if (sub === 'sixteenths') {
          cymbalHit(pulseTime + pulseDuration * 0.75, 0.34, false);
        }
      }

      if (pulseIndex === 0) {
        // Light tumbao reference or anchor on 1 + clave rim on 1
        if (isKickAnchor) {
          this.triggerKick(pulseTime, 0.72);
        }
        this.triggerRimClick(pulseTime, 0.68 * dynScale);
        this.triggerRimClick(pulseTime + pulseDuration * 0.75, 0.48 * dynScale);
      } else if (pulseIndex === 1) {
        // Signature Tumbao bass-drum anticipation on "& of 2"
        this.triggerKick(pulseTime + pulseDuration * 0.5, 0.95 * dynScale);
        this.triggerSnare(pulseTime, 0.38 * dynScale);
      } else if (pulseIndex === 2) {
        this.triggerRimClick(pulseTime, 0.76 * dynScale);
        if (isKickAnchor) {
          this.triggerKick(pulseTime, 0.62);
        }
      } else if (pulseIndex === 3) {
        // Signature Tumbao kick landing squarely on beat 4 + offbeat rim push
        this.triggerKick(pulseTime, 0.98 * dynScale);
        this.triggerRimClick(pulseTime + pulseDuration * 0.5, 0.62 * dynScale);
      }
      return;
    }

    // 3. BLUES (Shuffle / Swing feel with triplet ride/hat skip and laid-back backbeat)
    if (style === 'blues') {
      const hitSwingCymbal = (t: number, v: number, bell = false) => {
        if (useRide) {
          this.triggerRide(t, v, bell);
        } else {
          this.triggerHiHat(t, v, false);
        }
      };

      const downVel = pulseIndex === 0 ? 0.88 : pulseIndex === 2 ? 0.78 : 0.68;
      hitSwingCymbal(pulseTime, downVel, pulseIndex === 0);
      if (sub !== 'quarters') {
        // True triplet shuffle skip (2/3 of the beat)
        hitSwingCymbal(pulseTime + pulseDuration * (2 / 3), 0.58, false);
      }

      if (pulseIndex === 0) {
        this.triggerKick(pulseTime, 0.96 * dynScale);
      } else if (pulseIndex === 1) {
        this.triggerSnare(pulseTime, 0.9 * dynScale);
      } else if (pulseIndex === 2) {
        this.triggerKick(pulseTime, 0.9 * dynScale);
        if (!isKickAnchor) {
          this.triggerKick(pulseTime + pulseDuration * (2 / 3), 0.58 * dynScale);
        }
      } else if (pulseIndex === 3) {
        this.triggerSnare(pulseTime, 0.94 * dynScale);
      }
      return;
    }

    // 4. FUNK (Tight 16th syncopated pocket with ghost snares & crisp kick syncopation)
    if (style === 'funk') {
      this.scheduleHiHatSubdivision(
        pulseIndex,
        pulseIndex === 0,
        pulseTime,
        pulseDuration,
        sub,
        false,
        variation === 'ostinato'
      );

      if (pulseIndex === 0) {
        this.triggerKick(pulseTime, 1.0 * dynScale);
        if (!isKickAnchor) {
          this.triggerKick(pulseTime + pulseDuration * 0.75, 0.68 * dynScale);
        }
      } else if (pulseIndex === 1) {
        this.triggerSnare(pulseTime, 0.98 * dynScale);
        this.triggerSnare(pulseTime + pulseDuration * 0.75, 0.34 * dynScale);
      } else if (pulseIndex === 2) {
        if (isKickAnchor) {
          this.triggerKick(pulseTime, 0.94);
        }
        this.triggerKick(pulseTime + pulseDuration * 0.25, 0.72 * dynScale);
        this.triggerKick(pulseTime + pulseDuration * 0.5, 0.88 * dynScale);
      } else if (pulseIndex === 3) {
        this.triggerSnare(pulseTime, 0.98 * dynScale);
        this.triggerSnare(pulseTime + pulseDuration * 0.25, 0.28 * dynScale);
        this.triggerHiHat(pulseTime + pulseDuration * 0.5, 0.58, true);
      }
      return;
    }

    // 5. MOTOWN (Four-on-the-floor pulse + driving backbeat + steady pocket pickup)
    if (style === 'motown') {
      this.scheduleHiHatSubdivision(
        pulseIndex,
        pulseIndex === 0,
        pulseTime,
        pulseDuration,
        sub,
        false,
        variation === 'ostinato'
      );

      if (pulseIndex === 0) {
        this.triggerKick(pulseTime, 0.98 * dynScale);
      } else if (pulseIndex === 1) {
        this.triggerSnare(pulseTime, 0.96 * dynScale);
        this.triggerKick(pulseTime, 0.68 * dynScale);
      } else if (pulseIndex === 2) {
        this.triggerKick(pulseTime, 0.94 * dynScale);
        if (!isKickAnchor) {
          this.triggerKick(pulseTime + pulseDuration * 0.5, 0.66 * dynScale);
        }
      } else if (pulseIndex === 3) {
        this.triggerSnare(pulseTime, 0.98 * dynScale);
        this.triggerKick(pulseTime, 0.66 * dynScale);
      }
      return;
    }

    // 6. FUSION (Articulate ride cymbal + syncopated kick & crisp ghost snares)
    if (style === 'fusion') {
      this.scheduleHiHatSubdivision(
        pulseIndex,
        pulseIndex === 0,
        pulseTime,
        pulseDuration,
        sub,
        false,
        true
      );

      if (pulseIndex === 0) {
        this.triggerKick(pulseTime, 0.94 * dynScale);
        if (!isKickAnchor) {
          this.triggerKick(pulseTime + pulseDuration * 0.75, 0.62 * dynScale);
        }
      } else if (pulseIndex === 1) {
        this.triggerSnare(pulseTime, 0.9 * dynScale);
        this.triggerSnare(pulseTime + pulseDuration * 0.5, 0.3 * dynScale);
      } else if (pulseIndex === 2) {
        if (isKickAnchor) {
          this.triggerKick(pulseTime, 0.88);
        }
        this.triggerKick(pulseTime + pulseDuration * 0.5, 0.86 * dynScale);
      } else if (pulseIndex === 3) {
        this.triggerSnare(pulseTime, 0.92 * dynScale);
        this.triggerSnare(pulseTime + pulseDuration * 0.75, 0.32 * dynScale);
      }
      return;
    }

    // 7. ROCK (Default classic solid backbeat on 2 & 4 with driving 1 & 3 kick)
    this.scheduleHiHatSubdivision(
      pulseIndex,
      pulseIndex === 0,
      pulseTime,
      pulseDuration,
      sub,
      false,
      variation === 'ostinato'
    );

    if (pulseIndex === 0) {
      this.triggerKick(pulseTime, 1.0 * dynScale);
    } else if (pulseIndex === 1) {
      this.triggerSnare(pulseTime, 0.98 * dynScale);
    } else if (pulseIndex === 2) {
      this.triggerKick(pulseTime, 0.96 * dynScale);
      if (!isKickAnchor && (sub === 'eighths' || sub === 'sixteenths')) {
        this.triggerKick(pulseTime + pulseDuration * 0.5, 0.72 * dynScale);
      }
    } else if (pulseIndex === 3) {
      this.triggerSnare(pulseTime, 0.98 * dynScale);
      if (sub === 'sixteenths') {
        this.triggerSnare(pulseTime + pulseDuration * 0.75, 0.28 * dynScale);
      }
    }
  }

  private scheduleDrumPulse(
    pulseIndex: number,
    cellIndex: number,
    posInCell: number,
    cellSize: number,
    isCellStart: boolean,
    pulseTime: number,
    pulseDuration: number,
    meter: TimeSignatureSpec
  ): void {
    const sub = this.config.drumSubdivision;
    const variation: DrumVariationId = this.config.drumVariation ?? 'cell-accent';
    const isEighthMeter = meter.denominator === 8;

    // Authentic genre-driven 4/4 accompaniment when meter is straight 4/4
    if (meter.id === '4/4' && cellSize === 4) {
      this.scheduleFourFourByGenre(
        pulseIndex,
        pulseTime,
        pulseDuration,
        sub,
        variation,
        this.config.drumStyle
      );
      return;
    }

    // 1. Variation: Ostinato (Continuous Ride / Hi-Hat timekeeper over odd & standard meters)
    if (variation === 'ostinato') {
      this.scheduleHiHatSubdivision(
        pulseIndex,
        isCellStart,
        pulseTime,
        pulseDuration,
        sub,
        isEighthMeter,
        true
      );
      if (pulseIndex === 0) {
        this.triggerKick(pulseTime, 0.88);
      } else if (isCellStart && cellIndex === 1) {
        this.triggerSnare(pulseTime, 0.64);
      } else if (isCellStart && cellIndex >= 2) {
        this.triggerKick(pulseTime, 0.72);
      }
      return;
    }

    // 2. Variation: Kick Anchor (Solid Kick on every cell start so the bass locks in tightly)
    if (variation === 'kick-anchor') {
      this.scheduleHiHatSubdivision(
        pulseIndex,
        isCellStart,
        pulseTime,
        pulseDuration,
        sub,
        isEighthMeter,
        false
      );

      if (meter.id === '3/4') {
        if (pulseIndex === 0) this.triggerKick(pulseTime, 1.0);
        else if (pulseIndex === 1) this.triggerSnare(pulseTime, 0.86);
        else if (pulseIndex === 2) this.triggerKick(pulseTime + pulseDuration * 0.5, 0.68);
      } else if (meter.id === '2/4') {
        if (pulseIndex === 0) this.triggerKick(pulseTime, 1.0);
        else this.triggerSnare(pulseTime, 0.92);
      } else {
        // Amalgamation & Compound Kick-Anchor: Kick at the start of EVERY cell!
        if (isCellStart) {
          this.triggerKick(pulseTime, pulseIndex === 0 ? 1.0 : 0.94);
        } else if (
          (cellIndex === 1 && posInCell === 1) ||
          (cellIndex === 0 && cellSize === 3 && posInCell === 2)
        ) {
          this.triggerSnare(pulseTime, 0.86);
        } else if (cellSize === 3 && posInCell === 2) {
          this.triggerSnare(pulseTime, 0.42);
        }
      }
      return;
    }

    // 3. Default Variation: Cell Accent (Kick/Snare clearly articulate each group turnaround)
    this.scheduleHiHatSubdivision(
      pulseIndex,
      isCellStart,
      pulseTime,
      pulseDuration,
      sub,
      isEighthMeter,
      false
    );

    if (meter.id === '3/4') {
      if (pulseIndex === 0) this.triggerKick(pulseTime, 1.0);
      else if (pulseIndex === 1) this.triggerSnare(pulseTime, 0.88);
      else this.triggerSnare(pulseTime, 0.62);
      return;
    }

    if (meter.id === '2/4') {
      if (pulseIndex === 0) this.triggerKick(pulseTime, 1.0);
      else this.triggerSnare(pulseTime, 0.94);
      return;
    }

    // Compound (6/8) & Amalgamations (5/4, 7/8, 5/8, 4/4 2+2):
    // Alternates authoritative Kick & Snare on cell starts so every turnaround stands out clearly
    if (pulseIndex === 0) {
      this.triggerKick(pulseTime, 1.0);
    } else if (isCellStart) {
      if (cellIndex % 2 === 1) {
        this.triggerSnare(pulseTime, 0.94);
      } else {
        this.triggerKick(pulseTime, 0.92);
      }
    } else if (cellSize === 3 && posInCell === 2) {
      // Subtle forward push into the next cell
      if (cellIndex % 2 === 0) {
        this.triggerKick(pulseTime, 0.56);
      } else {
        this.triggerSnare(pulseTime, 0.34);
      }
    }
  }

  // ==================== UNIFIED LOOKAHEAD CLOCK ====================

  public start(): void {
    const ctx = this.ensureContextSync();
    if (!ctx) return;

    if (this.isPlaying) return;

    const now = ctx.currentTime;
    if (this.drumBus) {
      this.drumBus.gain.setValueAtTime(
        this.config.drumsEnabled ? this.config.drumsVolume : 0,
        now
      );
    }
    if (this.metroBus) {
      this.metroBus.gain.setValueAtTime(
        this.config.metronomeEnabled ? this.config.metronomeVolume : 0,
        now
      );
    }

    this.isPlaying = true;
    this.currentStep = 0;
    this.rhythmStep = 0;
    this.nextStepTime = now + 0.085;
    this.scheduler();
    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    if (this.ctx) {
      const now = this.ctx.currentTime;
      for (const voice of this.activeStringVoices.values()) {
        voice.stop(now);
      }
      this.activeStringVoices.clear();

      // Gently micro-fade and halt any pre-scheduled drum or metronome subdivisions
      this.clearScheduledRhythmNodes(now);
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  private scheduler(): void {
    const ctx = this.ctx;
    if (!ctx || !this.isPlaying) return;

    const scheduleAheadTime = 0.15;
    while (this.nextStepTime < ctx.currentTime + scheduleAheadTime) {
      this.scheduleStep(this.currentStep, this.rhythmStep, this.nextStepTime);
      this.advanceStep();
    }
  }

  private scheduleStep(stepIndex: number, rhythmStep: number, stepTime: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const secondsPerBeat = 60.0 / Math.max(40, Math.min(200, this.config.bpm));
    const secondsPer16th = secondsPerBeat / 4;

    const seqNote = this.config.sequence.find((n) => n.step === stepIndex) ?? null;

    // True triplet beat offset (0, 1/3, 2/3) takes precedence over optional swing offset
    let noteOffset = 0;
    if (seqNote?.timingOffsetBeats !== undefined) {
      noteOffset = secondsPerBeat * seqNote.timingOffsetBeats;
    } else if (this.config.swingAmount > 0 && stepIndex % 4 === 2) {
      noteOffset = secondsPer16th * this.config.swingAmount;
    }
    const actualTime = stepTime + noteOffset;

    const meter = getTimeSignatureSpec(this.config.timeSignature ?? '4/4');
    const grouping = getGroupingSpec(
      meter.id,
      this.config.accentGroupingId ?? meter.defaultGroupingId
    );
    const cellStarts = getCellStartIndices(grouping.groups);
    const stepsPerPulse = meter.stepsPerPulse;
    const pulseIndex = Math.floor(rhythmStep / stepsPerPulse) % meter.numerator;
    const isPulseBoundary = rhythmStep % stepsPerPulse === 0;
    const pulseDuration = secondsPer16th * stepsPerPulse;

    // Determine which cell this pulse belongs to
    let cellIndex = 0;
    let posInCell = pulseIndex;
    let cellSize = grouping.groups[0] ?? meter.numerator;
    let cursor = 0;
    for (let i = 0; i < grouping.groups.length; i++) {
      const size = grouping.groups[i];
      if (pulseIndex < cursor + size) {
        cellIndex = i;
        posInCell = pulseIndex - cursor;
        cellSize = size;
        break;
      }
      cursor += size;
    }
    const isCellStart = cellStarts.includes(pulseIndex);

    // 1 & 2. Schedule Metronome & Drum variations strictly on the unified AudioContext clock
    if (isPulseBoundary) {
      if (this.config.metronomeEnabled) {
        this.scheduleMetronomePulse(
          pulseIndex,
          isCellStart,
          stepTime,
          pulseDuration,
          meter.denominator === 8
        );
      }
      if (this.config.drumsEnabled) {
        this.scheduleDrumPulse(
          pulseIndex,
          cellIndex,
          posInCell,
          cellSize,
          isCellStart,
          stepTime,
          pulseDuration,
          meter
        );
      }
    }

    // 3. Bass sequence note
    let noteDurationSec = 0;
    if (this.config.bassEnabled && seqNote) {
      noteDurationSec = Math.max(0.08, seqNote.durationSteps * secondsPer16th * 0.94);
      this.playBassNoteSync(seqNote.midi, {
        durationSec: noteDurationSec,
        velocity: seqNote.velocity,
        tone: this.config.bassTone,
        articulation: seqNote.articulation,
        stringKey: `seq-${seqNote.stringId}`,
        startTime: actualTime,
      });
    }

    // 4. Emit exact AudioContext.currentTime visual event for requestAnimationFrame sync
    if (this.onVisualEventScheduled) {
      const hasBassNote = this.config.bassEnabled && seqNote !== null;
      if (hasBassNote && seqNote) {
        this.visualEventSeq += 1;
        this.onVisualEventScheduled({
          id: this.visualEventSeq,
          time: actualTime,
          endTime: actualTime + noteDurationSec,
          step: stepIndex,
          beat: pulseIndex,
          isCellStart,
          activeNote: seqNote,
        });
      } else if (isPulseBoundary) {
        this.visualEventSeq += 1;
        this.onVisualEventScheduled({
          id: this.visualEventSeq,
          time: stepTime,
          endTime: stepTime,
          step: stepIndex,
          beat: pulseIndex,
          isCellStart,
          activeNote: null,
        });
      }
    }
  }

  private advanceStep(): void {
    const secondsPerBeat = 60.0 / Math.max(40, Math.min(200, this.config.bpm));
    const secondsPer16th = secondsPerBeat / 4;
    this.nextStepTime += secondsPer16th;
    this.currentStep = (this.currentStep + 1) % Math.max(1, this.config.totalSteps);

    const meter = getTimeSignatureSpec(this.config.timeSignature ?? '4/4');
    const barSteps = meter.numerator * meter.stepsPerPulse;
    this.rhythmStep = (this.rhythmStep + 1) % Math.max(1, barSteps);
  }
}

export const bassAudioEngine = new BassAudioEngine();

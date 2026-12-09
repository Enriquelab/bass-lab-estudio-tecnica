import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BellOff,
  Check,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import { bassAudioEngine } from '../audio/audioEngine';
import {
  centsOffFromTarget,
  detectBassPitch,
  findClosestBassString,
  getTunerStrings,
  playTunerConfirmationPing,
  TunerStringSpec,
} from '../audio/bassTunerEngine';
import {
  getNoteDisplay,
  getStringLabel,
  NoteNotation,
  StringCount,
  StringId,
} from '../data/musicTheory';

interface BassTunerModalProps {
  notation: NoteNotation;
  stringCount: StringCount;
  onChangeStringCount: (count: StringCount) => void;
  onClose: () => void;
}

type MicStatus = 'idle' | 'requesting' | 'active' | 'denied' | 'unsupported';

interface LiveTunerReadout {
  hasSignal: boolean;
  activeStringId: StringId;
  detectedHz: number | null;
  cents: number; // smoothed, clamped -50..+50 for visual meter
  rawCents: number; // smoothed unclamped cents
  isInTuneLocked: boolean; // ±3 cents for >= 300ms
  inputLevel: number; // 0..1 visual meter
}

const IN_TUNE_CENTS_THRESHOLD = 3;
const IN_TUNE_HOLD_MS = 300;
const PING_COOLDOWN_MS = 1900;
const SILENCE_HOLD_MS = 450;

export const BassTunerModal = memo(function BassTunerModal({
  notation,
  stringCount,
  onChangeStringCount,
  onClose,
}: BassTunerModalProps) {
  const tunerStrings = useMemo(() => getTunerStrings(stringCount), [stringCount]);

  const [isAutoMode, setIsAutoMode] = useState<boolean>(true);
  const [manualStringId, setManualStringId] = useState<StringId>('E');
  const [pingEnabled, setPingEnabled] = useState<boolean>(true);
  const [micStatus, setMicStatus] = useState<MicStatus>('requesting');
  const [micErrorMsg, setMicErrorMsg] = useState<string | null>(null);
  const [tunedStrings, setTunedStrings] = useState<Set<StringId>>(() => new Set());
  const [auditioningId, setAuditioningId] = useState<StringId | null>(null);

  const [readout, setReadout] = useState<LiveTunerReadout>({
    hasSignal: false,
    activeStringId: 'E',
    detectedHz: null,
    cents: 0,
    rawCents: 0,
    isInTuneLocked: false,
    inputLevel: 0,
  });

  // Ensure manualStringId stays valid if switching 5 -> 4 strings while on B0
  useEffect(() => {
    if (!tunerStrings.some((s) => s.id === manualStringId)) {
      setManualStringId('E');
    }
    setTunedStrings((prev) => {
      const next = new Set<StringId>();
      for (const id of prev) {
        if (tunerStrings.some((s) => s.id === id)) next.add(id);
      }
      return next;
    });
  }, [tunerStrings, manualStringId]);

  // Refs for real-time audio analysis loop (avoids restarting mic stream when UI toggles change)
  const tunerStringsRef = useRef<TunerStringSpec[]>(tunerStrings);
  const isAutoModeRef = useRef<boolean>(isAutoMode);
  const manualStringIdRef = useRef<StringId>(manualStringId);
  const pingEnabledRef = useRef<boolean>(pingEnabled);

  useEffect(() => {
    tunerStringsRef.current = tunerStrings;
  }, [tunerStrings]);

  useEffect(() => {
    isAutoModeRef.current = isAutoMode;
  }, [isAutoMode]);

  useEffect(() => {
    manualStringIdRef.current = manualStringId;
  }, [manualStringId]);

  useEffect(() => {
    pingEnabledRef.current = pingEnabled;
  }, [pingEnabled]);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const suppressMicUntilRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);
  const micSessionIdRef = useRef<number>(0);
  const auditionTimeoutRef = useRef<number | null>(null);

  // Smoothing & stability state refs
  const smoothedHzRef = useRef<number | null>(null);
  const smoothedCentsRef = useRef<number>(0);
  const medianWindowRef = useRef<number[]>([]);
  const lastSignalTimeRef = useRef<number>(0);
  const lastDetectedStringRef = useRef<StringId>('E');
  const inTuneSinceRef = useRef<number | null>(null);
  const pingFiredForCurrentLockRef = useRef<boolean>(false);
  const lastPingTimeRef = useRef<number>(0);
  const lastUiCommitRef = useRef<number>(0);

  const stopMicrophone = useCallback(() => {
    micSessionIdRef.current += 1;
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      analyserRef.current = null;
      if (ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
    }
  }, []);

  const resetTrackingState = useCallback(() => {
    smoothedHzRef.current = null;
    smoothedCentsRef.current = 0;
    medianWindowRef.current = [];
    inTuneSinceRef.current = null;
    pingFiredForCurrentLockRef.current = false;
  }, []);

  const startMicrophone = useCallback(async () => {
    stopMicrophone();
    resetTrackingState();
    const sessionId = micSessionIdRef.current;

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setMicStatus('unsupported');
      setMicErrorMsg(
        'Este navegador no permite acceso al micrófono. Puedes usar los tonos de referencia por oído en cada clavija.'
      );
      return;
    }

    setMicStatus('requesting');
    setMicErrorMsg(null);

    try {
      let stream: MediaStream;
      try {
        // Disable voice DSP filters so low bass fundamentals (B0 30.87Hz, E1 41.20Hz) are preserved
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          video: false,
        });
      } catch {
        // Fallback if a device rejects explicit constraint keys
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
      }

      if (!isMountedRef.current || sessionId !== micSessionIdRef.current) {
        for (const t of stream.getTracks()) {
          try {
            t.stop();
          } catch {
            // Ignore
          }
        }
        return;
      }

      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtxCtor) {
        for (const t of stream.getTracks()) t.stop();
        setMicStatus('unsupported');
        setMicErrorMsg('Web Audio API no disponible en este navegador.');
        return;
      }

      const ctx = new AudioCtxCtor();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      if (!isMountedRef.current || sessionId !== micSessionIdRef.current) {
        for (const t of stream.getTracks()) {
          try {
            t.stop();
          } catch {
            // Ignore
          }
        }
        if (ctx.state !== 'closed') {
          void ctx.close().catch(() => {});
        }
        return;
      }

      const source = ctx.createMediaStreamSource(stream);

      // Clean analog-style front-end bandpass for electric bass (24 Hz - 420 Hz)
      const hpf = ctx.createBiquadFilter();
      hpf.type = 'highpass';
      hpf.frequency.setValueAtTime(24, ctx.currentTime);
      hpf.Q.setValueAtTime(0.7, ctx.currentTime);

      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(420, ctx.currentTime);
      lpf.Q.setValueAtTime(0.7, ctx.currentTime);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 8192; // ~170-185ms window: >5 full cycles of B0 (30.87Hz)
      analyser.smoothingTimeConstant = 0;

      source.connect(hpf);
      hpf.connect(lpf);
      lpf.connect(analyser);
      // Intentionally NOT connected to destination to prevent feedback

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      setMicStatus('active');

      const timeDomain = new Float32Array(analyser.fftSize);

      const loop = (nowMs: number) => {
        const activeAnalyser = analyserRef.current;
        const activeCtx = audioCtxRef.current;
        if (!activeAnalyser || !activeCtx || activeCtx.state === 'closed') {
          return;
        }

        // Pause detection briefly while playing an ear-reference tone
        if (nowMs < suppressMicUntilRef.current) {
          rafIdRef.current = window.requestAnimationFrame(loop);
          return;
        }

        activeAnalyser.getFloatTimeDomainData(timeDomain);

        const strings = tunerStringsRef.current;
        const auto = isAutoModeRef.current;
        const lockedId = manualStringIdRef.current;
        const manualSpec =
          strings.find((s) => s.id === lockedId) ?? strings[0];

        const fundamentals = strings.map((s) => s.targetHz);
        const frame = detectBassPitch(
          timeDomain,
          activeCtx.sampleRate,
          auto ? null : manualSpec.targetHz,
          fundamentals
        );

        const level = Math.min(1, frame.rms * 7.5);

        if (frame.hz !== null) {
          lastSignalTimeRef.current = nowMs;

          // 3-frame median filter rejects single-frame octave glitches
          const win = medianWindowRef.current;
          win.push(frame.hz);
          if (win.length > 3) win.shift();
          const sorted = [...win].sort((a, b) => a - b);
          const medianHz = sorted[Math.floor(sorted.length / 2)];

          // Determine target string (Auto vs Manual)
          let targetSpec: TunerStringSpec;
          if (auto) {
            targetSpec = findClosestBassString(medianHz, strings).stringSpec;
          } else {
            targetSpec = manualSpec;
          }

          // Reset smoothing instantly if switching to a different string in Auto mode
          if (lastDetectedStringRef.current !== targetSpec.id) {
            lastDetectedStringRef.current = targetSpec.id;
            smoothedHzRef.current = medianHz;
            smoothedCentsRef.current = centsOffFromTarget(
              medianHz,
              targetSpec.targetHz
            );
            inTuneSinceRef.current = null;
            pingFiredForCurrentLockRef.current = false;
          } else {
            // Smooth exponential filter for fluid GuitarTuna-like bubble glide
            const prevHz = smoothedHzRef.current;
            const alpha = prevHz !== null && Math.abs(medianHz - prevHz) / prevHz > 0.12 ? 0.55 : 0.22;
            const nextHz =
              prevHz === null ? medianHz : prevHz + alpha * (medianHz - prevHz);
            smoothedHzRef.current = nextHz;

            const rawCents = centsOffFromTarget(nextHz, targetSpec.targetHz);
            smoothedCentsRef.current =
              smoothedCentsRef.current + 0.24 * (rawCents - smoothedCentsRef.current);
          }

          const finalHz = smoothedHzRef.current ?? medianHz;
          const finalRawCents = smoothedCentsRef.current;
          const clampedCents = Math.max(-50, Math.min(50, finalRawCents));

          // Check ±3 cents stability hold (~300 ms)
          let isLockedInTune = false;
          if (Math.abs(finalRawCents) <= IN_TUNE_CENTS_THRESHOLD) {
            if (inTuneSinceRef.current === null) {
              inTuneSinceRef.current = nowMs;
            }
            if (nowMs - inTuneSinceRef.current >= IN_TUNE_HOLD_MS) {
              isLockedInTune = true;
              setTunedStrings((prev) => {
                if (prev.has(targetSpec.id)) return prev;
                const next = new Set(prev);
                next.add(targetSpec.id);
                return next;
              });

              if (
                !pingFiredForCurrentLockRef.current &&
                nowMs - lastPingTimeRef.current >= PING_COOLDOWN_MS
              ) {
                pingFiredForCurrentLockRef.current = true;
                lastPingTimeRef.current = nowMs;
                if (pingEnabledRef.current) {
                  playTunerConfirmationPing(activeCtx);
                }
              }
            }
          } else {
            inTuneSinceRef.current = null;
            if (Math.abs(finalRawCents) > 7.5) {
              pingFiredForCurrentLockRef.current = false;
            }
          }

          // Commit React state smoothly (~30fps is silky with CSS transform transition)
          if (nowMs - lastUiCommitRef.current >= 32) {
            lastUiCommitRef.current = nowMs;
            setReadout({
              hasSignal: true,
              activeStringId: targetSpec.id,
              detectedHz: finalHz,
              cents: clampedCents,
              rawCents: finalRawCents,
              isInTuneLocked: isLockedInTune,
              inputLevel: level,
            });
          }
        } else {
          // Silence decay
          const elapsedSilent = nowMs - lastSignalTimeRef.current;
          if (elapsedSilent > SILENCE_HOLD_MS) {
            smoothedHzRef.current = null;
            medianWindowRef.current = [];
            inTuneSinceRef.current = null;
            pingFiredForCurrentLockRef.current = false;

            if (nowMs - lastUiCommitRef.current >= 65) {
              lastUiCommitRef.current = nowMs;
              const fallbackId = isAutoModeRef.current
                ? lastDetectedStringRef.current
                : manualStringIdRef.current;
              setReadout((prev) =>
                !prev.hasSignal && prev.inputLevel < 0.02 && prev.activeStringId === fallbackId
                  ? prev
                  : {
                      hasSignal: false,
                      activeStringId: fallbackId,
                      detectedHz: null,
                      cents: 0,
                      rawCents: 0,
                      isInTuneLocked: false,
                      inputLevel: level,
                    }
              );
            }
          }
        }

        rafIdRef.current = window.requestAnimationFrame(loop);
      };

      rafIdRef.current = window.requestAnimationFrame(loop);
    } catch (err) {
      if (!isMountedRef.current || sessionId !== micSessionIdRef.current) {
        return;
      }
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicStatus('denied');
        setMicErrorMsg(
          'Permiso de micrófono denegado. Habilítalo en la barra de tu navegador y pulsa Reintentar, o afina de oído con los botones de referencia.'
        );
      } else {
        setMicStatus('denied');
        setMicErrorMsg(
          'No se pudo iniciar el micrófono. Verifica que ningún otro programa lo bloquee o usa los tonos de referencia.'
        );
      }
    }
  }, [stopMicrophone, resetTrackingState]);

  // Auto-start mic on mount & ALWAYS release mic and timers immediately on close/unmount
  useEffect(() => {
    isMountedRef.current = true;
    void startMicrophone();
    return () => {
      isMountedRef.current = false;
      if (auditionTimeoutRef.current !== null) {
        window.clearTimeout(auditionTimeoutRef.current);
        auditionTimeoutRef.current = null;
      }
      stopMicrophone();
    };
  }, [startMicrophone, stopMicrophone]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Close cleanly on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopMicrophone();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, stopMicrophone]);

  const handleClose = useCallback(() => {
    stopMicrophone();
    onClose();
  }, [stopMicrophone, onClose]);

  const handleSelectPeg = useCallback(
    (stringId: StringId) => {
      setIsAutoMode(false);
      setManualStringId(stringId);
      resetTrackingState();
      setReadout((prev) => ({
        ...prev,
        activeStringId: stringId,
        isInTuneLocked: false,
      }));
    },
    [resetTrackingState]
  );

  const handleToggleAuto = useCallback(() => {
    setIsAutoMode((prev) => {
      const next = !prev;
      resetTrackingState();
      return next;
    });
  }, [resetTrackingState]);

  const handlePlayEarReference = useCallback((spec: TunerStringSpec) => {
    // Gate mic briefly so speaker output doesn't false-trigger the tuner needle
    suppressMicUntilRef.current = performance.now() + 1250;
    bassAudioEngine.ensureContextSync();
    bassAudioEngine.playBassNoteSync(spec.openMidi, {
      durationSec: 1.85,
      velocity: 0.92,
      tone: 'precision',
      articulation: 'finger',
      stringKey: `tuner-ref-${spec.id}`,
    });
    setAuditioningId(spec.id);
    if (auditionTimeoutRef.current !== null) {
      window.clearTimeout(auditionTimeoutRef.current);
    }
    auditionTimeoutRef.current = window.setTimeout(() => {
      auditionTimeoutRef.current = null;
      setAuditioningId((prev) => (prev === spec.id ? null : prev));
    }, 950);
  }, []);

  const handleResetTunedMarks = useCallback(() => {
    setTunedStrings(new Set());
  }, []);

  // Active string metadata (strictly obeys global Latino / Anglosajón notation)
  const displayedStringSpec = useMemo(() => {
    const id = isAutoMode ? readout.activeStringId : manualStringId;
    return tunerStrings.find((s) => s.id === id) ?? tunerStrings[0];
  }, [isAutoMode, readout.activeStringId, manualStringId, tunerStrings]);

  const activeNoteDisp = getNoteDisplay(displayedStringSpec.pitchClass, notation);
  const activeStringLabel = `${getStringLabel(
    displayedStringSpec.id,
    notation
  )}${displayedStringSpec.octave}`;

  const absRawCents = Math.abs(readout.rawCents);
  const isCloseInTune = readout.hasSignal && absRawCents <= IN_TUNE_CENTS_THRESHOLD;
  const isFlat = readout.hasSignal && readout.rawCents < -IN_TUNE_CENTS_THRESHOLD;
  const isSharp = readout.hasSignal && readout.rawCents > IN_TUNE_CENTS_THRESHOLD;

  // Map -50..+50 cents to 6%..94% horizontal track position
  const bubblePercent = readout.hasSignal
    ? 50 + (readout.cents / 50) * 44
    : 50;

  // Split pegs cleanly around headstock:
  // 4 strings: Left [E1, A1] (bottom -> top), Right [D2, G2] (top -> bottom)
  // 5 strings: Left [B0, E1, A1] (bottom -> top), Right [D2, G2] (top -> bottom)
  const leftPegs = useMemo(() => {
    const ids: StringId[] = stringCount === 5 ? ['A', 'E', 'B'] : ['A', 'E'];
    return ids
      .map((id) => tunerStrings.find((s) => s.id === id))
      .filter((s): s is TunerStringSpec => Boolean(s));
  }, [stringCount, tunerStrings]);

  const rightPegs = useMemo(() => {
    const ids: StringId[] = ['D', 'G'];
    return ids
      .map((id) => tunerStrings.find((s) => s.id === id))
      .filter((s): s is TunerStringSpec => Boolean(s));
  }, [tunerStrings]);

  const renderPegControl = (spec: TunerStringSpec, side: 'left' | 'right') => {
    const noteDisp = getNoteDisplay(spec.pitchClass, notation);
    const label = `${getStringLabel(spec.id, notation)}${spec.octave}`;
    const isTarget = displayedStringSpec.id === spec.id;
    const isManualLocked = !isAutoMode && manualStringId === spec.id;
    const isTuned = tunedStrings.has(spec.id);
    const isAuditioning = auditioningId === spec.id;

    return (
      <div
        key={spec.id}
        className={`flex items-center gap-1.5 ${
          side === 'right' ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        {/* Ear-reference audio button */}
        <button
          type="button"
          onClick={() => handlePlayEarReference(spec)}
          title={`Escuchar referencia de ${label} (${spec.targetHz.toFixed(1)} Hz)`}
          aria-label={`Escuchar tono de referencia para cuerda ${label}`}
          className={`flex h-10 w-9 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] ${
            isAuditioning
              ? 'border-[#F97316] bg-[#F97316]/25 text-[#FDBA74] scale-105'
              : 'border-[#272A35] bg-[#14161D] text-[#9BA1B0] hover:border-[#3E4354] hover:text-white'
          }`}
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Interactive Tuning Peg Button */}
        <button
          type="button"
          onClick={() => handleSelectPeg(spec.id)}
          aria-pressed={isManualLocked}
          aria-label={`Seleccionar cuerda ${label} (${spec.targetHz.toFixed(1)} Hz)${
            isTuned ? ', afinada' : ''
          }`}
          className={`relative flex h-12 min-w-[74px] sm:min-w-[84px] items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 font-mono font-bold transition-all cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
            isTarget
              ? readout.isInTuneLocked
                ? 'border-[#10B981] bg-[#10B981]/20 text-white shadow-[0_0_20px_rgba(16,185,129,0.35)] scale-[1.03]'
                : 'border-[#F97316] bg-[#1C1917] text-white shadow-[0_0_16px_rgba(249,115,22,0.28)] scale-[1.03]'
              : isTuned
              ? 'border-[#10B981]/55 bg-[#0F1B16] text-[#D1FAE5] hover:border-[#10B981]'
              : 'border-[#2A2D39] bg-[#14161E] text-[#D1D5DF] hover:border-[#4B5164] hover:text-white'
          }`}
        >
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0 border border-white/25"
            style={{ backgroundColor: noteDisp.color.bg }}
            aria-hidden="true"
          />
          <span className="text-sm leading-none tracking-tight">{label}</span>

          {isTuned && (
            <span
              aria-hidden="true"
              className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#10B981] text-[#052E16] border-2 border-[#0B0C10]"
            >
              <Check className="h-3 w-3 stroke-[3]" />
            </span>
          )}
        </button>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tuner-modal-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-sm p-2.5 sm:p-4 overflow-y-auto"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative w-full max-w-[820px] max-h-[94vh] overflow-y-auto overflow-x-hidden rounded-2xl border border-[#272A36] bg-[#0B0C10] text-[#F4F4F6] shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
        {/* Top Tuner Header Bar */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2028] bg-[#0B0C10]/95 backdrop-blur-md px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                micStatus === 'active'
                  ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#34D399]'
                  : 'border-[#2A2D39] bg-[#14161D] text-[#9BA1B0]'
              }`}
              aria-hidden="true"
            >
              {micStatus === 'active' ? (
                <Mic className="h-4 w-4" />
              ) : (
                <MicOff className="h-4 w-4" />
              )}
            </span>
            <div>
              <h2
                id="tuner-modal-title"
                className="font-display text-base sm:text-lg font-bold text-white leading-tight"
              >
                Afinador de Bajo
              </h2>
              <p className="text-[11px] text-[#8C92A4] leading-tight">
                {stringCount === 5
                  ? notation === 'latin'
                    ? '5 cuerdas · Si0 – Mi1 – La1 – Re2 – Sol2'
                    : '5 cuerdas · B0 – E1 – A1 – D2 – G2'
                  : notation === 'latin'
                  ? '4 cuerdas · Mi1 – La1 – Re2 – Sol2'
                  : '4 cuerdas · E1 – A1 – D2 – G2'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* 4 / 5 Strings Quick Toggle */}
            <div
              role="group"
              aria-label="Cuerdas en afinador"
              className="inline-flex items-center rounded-lg border border-[#262934] bg-[#111217] p-0.5"
            >
              <button
                type="button"
                onClick={() => onChangeStringCount(4)}
                className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                  stringCount === 4
                    ? 'bg-[#F97316] text-[#09090B]'
                    : 'text-[#9BA1B0] hover:text-white'
                }`}
              >
                4c
              </button>
              <button
                type="button"
                onClick={() => onChangeStringCount(5)}
                className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer ${
                  stringCount === 5
                    ? 'bg-[#F97316] text-[#09090B]'
                    : 'text-[#9BA1B0] hover:text-white'
                }`}
              >
                5c
              </button>
            </div>

            {/* Auto / Manual Switch (GuitarTuna style) */}
            <button
              type="button"
              onClick={handleToggleAuto}
              aria-pressed={isAutoMode}
              title={
                isAutoMode
                  ? 'Modo Auto activo: detecta automáticamente la cuerda'
                  : 'Modo Manual: pulsa para volver a detección automática'
              }
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors cursor-pointer ${
                isAutoMode
                  ? 'border-[#10B981]/60 bg-[#10B981]/18 text-[#34D399]'
                  : 'border-[#F97316]/60 bg-[#F97316]/15 text-[#FDBA74] hover:bg-[#F97316]/25'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isAutoMode ? 'bg-[#10B981]' : 'bg-[#F97316]'
                }`}
                aria-hidden="true"
              />
              <span>{isAutoMode ? 'AUTO' : 'MANUAL'}</span>
            </button>

            {/* Ping Mute Toggle */}
            <button
              type="button"
              onClick={() => setPingEnabled((v) => !v)}
              aria-pressed={pingEnabled}
              title={
                pingEnabled
                  ? 'Ping de confirmación activo (clic para silenciar)'
                  : 'Ping silenciado (clic para activar)'
              }
              aria-label={
                pingEnabled
                  ? 'Silenciar ping de confirmación'
                  : 'Activar ping de confirmación'
              }
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                pingEnabled
                  ? 'border-[#2A2D39] bg-[#14161D] text-[#E5E7EB] hover:border-[#3F4557]'
                  : 'border-[#262934] bg-[#111216] text-[#6E7485] hover:text-white'
              }`}
            >
              {pingEnabled ? (
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {/* Close Modal Button (releases microphone) */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Cerrar afinador y liberar micrófono"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2D39] bg-[#14161D] text-[#C7CCD8] hover:border-[#F97316]/60 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Responsive Content: Stacked on Portrait Phone, Split on Landscape / Desktop */}
        <div className="p-4 sm:p-5 grid grid-cols-1 gap-5 md:grid-cols-12 items-center">
          {/* Left / Top Zone: GuitarTuna Bubble Meter + Direction Guidance */}
          <div className="md:col-span-6 flex flex-col gap-4">
            {/* Mic Permission Banner (if denied / unsupported / requesting) */}
            {micStatus !== 'active' && (
              <div className="rounded-xl border border-[#2A2D39] bg-[#12141B] p-3.5 flex flex-col gap-2.5">
                <p className="text-xs text-[#C7CCD8] leading-relaxed">
                  {micStatus === 'requesting'
                    ? 'Solicitando acceso al micrófono para escuchar las frecuencias graves del bajo...'
                    : micErrorMsg}
                </p>
                {micStatus === 'denied' && (
                  <button
                    type="button"
                    onClick={() => void startMicrophone()}
                    className="self-start inline-flex items-center gap-1.5 rounded-lg bg-[#F97316] px-3 py-1.5 text-xs font-bold text-[#09090B] hover:bg-[#FB923C] transition-colors cursor-pointer"
                  >
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Activar micrófono</span>
                  </button>
                )}
              </div>
            )}

            {/* Central GuitarTuna Meter Card */}
            <div
              className={`relative rounded-2xl border p-4 sm:p-5 transition-colors ${
                readout.isInTuneLocked
                  ? 'border-[#10B981]/75 bg-[#0C1914]'
                  : 'border-[#222530] bg-[#111218]'
              }`}
            >
              {/* Active Target Note Badge + Detected Frequency */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-mono text-xl font-black border-2 shadow-md transition-colors"
                    style={{
                      backgroundColor: activeNoteDisp.color.bg,
                      color: activeNoteDisp.color.text,
                      borderColor: readout.isInTuneLocked
                        ? '#10B981'
                        : activeNoteDisp.color.border,
                    }}
                  >
                    {activeStringLabel}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
                        {readout.detectedHz !== null
                          ? `${readout.detectedHz.toFixed(1)} Hz`
                          : '— — Hz'}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#8C92A4] tabular-nums">
                      Objetivo: {displayedStringSpec.targetHz.toFixed(2)} Hz
                    </p>
                  </div>
                </div>

                {/* Cents Numeric Readout */}
                <div className="text-right">
                  <span
                    className={`block font-mono text-lg font-bold tabular-nums leading-none ${
                      readout.isInTuneLocked || isCloseInTune
                        ? 'text-[#10B981]'
                        : isFlat
                        ? 'text-[#F59E0B]'
                        : isSharp
                        ? 'text-[#FB7185]'
                        : 'text-[#6E7485]'
                    }`}
                  >
                    {readout.hasSignal
                      ? `${readout.rawCents > 0 ? '+' : ''}${Math.round(
                          readout.rawCents
                        )}`
                      : '0'}
                  </span>
                  <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-[#7A8090]">
                    cents
                  </span>
                </div>
              </div>

              {/* Action Guidance Prompt (GuitarTuna style) */}
              <div className="mt-4 flex min-h-[34px] items-center justify-center">
                {readout.isInTuneLocked ? (
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#34D399]">
                    <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                    <span>¡Cuerda afinada!</span>
                  </div>
                ) : isCloseInTune ? (
                  <span className="text-sm font-semibold text-[#6EE7B7]">
                    Mantén la nota… estabilizando
                  </span>
                ) : isFlat ? (
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FDBA74]">
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    <span>Muy grave · Apretar / Subir</span>
                  </div>
                ) : isSharp ? (
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FDA4AF]">
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    <span>Muy aguda · Aflojar / Bajar</span>
                  </div>
                ) : (
                  <span className="text-xs font-medium text-[#8C92A4]">
                    {isAutoMode
                      ? 'Toca una cuerda al aire cerca del micrófono'
                      : `Toca la cuerda ${activeStringLabel} al aire (o pulsa AUTO)`}
                  </span>
                )}
              </div>

              {/* Horizontal Scale + Center Vertical Line + Smooth Sliding Bubble */}
              <div className="mt-3 relative h-24 rounded-xl border border-[#1E212B] bg-[#090A0E] overflow-hidden select-none">
                {/* Scale Tick Marks (-50 to +50 cents) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-2 flex items-center justify-between font-mono text-[10px] text-[#6A7080] tabular-nums"
                >
                  <span>-50</span>
                  <span>-25</span>
                  <span
                    className={`font-bold ${
                      readout.isInTuneLocked || isCloseInTune
                        ? 'text-[#10B981]'
                        : 'text-[#D1D5DF]'
                    }`}
                  >
                    0
                  </span>
                  <span>+25</span>
                  <span>+50</span>
                </div>

                {/* Fine Background Grid Ticks */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[6%] top-7 bottom-4 flex justify-between items-center"
                >
                  {Array.from({ length: 21 }, (_, idx) => {
                    const isCenter = idx === 10;
                    const isMajor = idx % 5 === 0;
                    return (
                      <span
                        key={idx}
                        className={`w-[1px] ${
                          isCenter
                            ? 'h-full opacity-0'
                            : isMajor
                            ? 'h-7 bg-[#3A3F50]'
                            : 'h-3.5 bg-[#232632]'
                        }`}
                      />
                    );
                  })}
                </div>

                {/* In-tune sweet spot band (±3 cents) */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-5 transition-colors duration-150 ${
                    readout.isInTuneLocked
                      ? 'bg-[#10B981]/22'
                      : isCloseInTune
                      ? 'bg-[#10B981]/12'
                      : 'bg-white/[0.03]'
                  }`}
                />

                {/* Central Vertical Target Line */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-6 bottom-2 left-1/2 -translate-x-1/2 w-[3px] rounded-full transition-all duration-150 ${
                    readout.isInTuneLocked
                      ? 'bg-[#10B981] shadow-[0_0_16px_rgba(16,185,129,0.95)]'
                      : isCloseInTune
                      ? 'bg-[#34D399]'
                      : 'bg-[#4B5266]'
                  }`}
                />

                {/* Horizontal Center Axis */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-[58%] h-[1px] bg-[#252836]"
                />

                {/* Sliding Bubble Indicator */}
                <div
                  style={{ left: `${bubblePercent}%` }}
                  className={`absolute top-[58%] -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full border-2 font-mono text-xs font-black transition-[left,background-color,border-color,transform] duration-75 ease-out ${
                    !readout.hasSignal
                      ? 'border-[#3A3F50] bg-[#161822] text-[#6E7485] scale-90'
                      : readout.isInTuneLocked
                      ? 'border-[#A7F3D0] bg-[#10B981] text-[#052E16] shadow-[0_0_24px_rgba(16,185,129,0.9)] scale-110'
                      : isCloseInTune
                      ? 'border-[#6EE7B7] bg-[#059669] text-white shadow-[0_0_16px_rgba(16,185,129,0.6)] scale-105'
                      : isFlat
                      ? 'border-[#FDE68A] bg-[#F97316] text-[#09090B] shadow-[0_0_16px_rgba(249,115,22,0.65)]'
                      : 'border-[#FECDD3] bg-[#F43F5E] text-white shadow-[0_0_16px_rgba(244,63,94,0.65)]'
                  }`}
                >
                  {readout.isInTuneLocked ? (
                    <Check className="h-5 w-5 stroke-[3]" aria-hidden="true" />
                  ) : readout.hasSignal ? (
                    `${readout.rawCents > 0 ? '+' : ''}${Math.round(readout.rawCents)}`
                  ) : (
                    '•'
                  )}
                </div>
              </div>

              {/* Subtle Mic Signal Level + Reset Tuned Checks */}
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-[11px] font-mono text-[#7A8090] shrink-0">
                    Señal
                  </span>
                  <div className="h-1.5 flex-1 rounded-full bg-[#1B1E28] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-75 ${
                        readout.isInTuneLocked ? 'bg-[#10B981]' : 'bg-[#F97316]'
                      }`}
                      style={{ width: `${Math.round(readout.inputLevel * 100)}%` }}
                    />
                  </div>
                </div>

                {tunedStrings.size > 0 && (
                  <button
                    type="button"
                    onClick={handleResetTunedMarks}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8C92A4] hover:text-white transition-colors cursor-pointer shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>Reiniciar ({tunedStrings.size}/{stringCount})</span>
                  </button>
                )}
              </div>

              <p className="mt-2.5 border-t border-[#1C1F2A] pt-2 text-[11px] leading-snug text-[#8C92A4]">
                <span className="font-semibold text-[#D1D5DF]">Lectura estable:</span>{' '}
                silencia las demás cuerdas con la mano libre y pulsa una sola cuerda limpia cerca del mástil.
              </p>
            </div>
          </div>

          {/* Right / Bottom Zone: Interactive Bass Headstock & Tuning Pegs */}
          <div className="md:col-span-6 flex flex-col items-center">
            <div className="w-full rounded-2xl border border-[#222530] bg-[#111218] p-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1D202A]">
                <span className="text-xs font-semibold text-[#D1D5DF]">
                  Clavijero interactivo
                </span>
                <span className="text-[11px] text-[#8C92A4]">
                  Toca una clavija para fijar o{' '}
                  <Volume2
                    className="inline h-3 w-3 text-[#F97316] align-text-bottom"
                    aria-hidden="true"
                  />{' '}
                  para oír
                </span>
              </div>

              {/* Headstock Illustration + Flanking Peg Controls */}
              <div className="mt-4 flex items-center justify-between gap-2 sm:gap-3">
                {/* Left Pegs (B0/E1/A1) */}
                <div className="flex flex-col justify-center gap-3 z-10">
                  {leftPegs.map((spec) => renderPegControl(spec, 'left'))}
                </div>

                {/* Central Vector Electric Bass Headstock */}
                <div className="relative flex-1 flex justify-center min-w-[84px] max-w-[138px]">
                  <svg
                    viewBox="0 0 140 245"
                    className="w-full h-auto max-h-[235px] drop-shadow-[0_12px_24px_rgba(0,0,0,0.75)]"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="bassHeadstockWood" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#2A2421" />
                        <stop offset="55%" stopColor="#1A1715" />
                        <stop offset="100%" stopColor="#12100F" />
                      </linearGradient>
                      <linearGradient id="bassNeckMaple" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#1E1B19" />
                        <stop offset="50%" stopColor="#282320" />
                        <stop offset="100%" stopColor="#181615" />
                      </linearGradient>
                    </defs>

                    {/* Neck Continuation */}
                    <rect
                      x="43"
                      y="175"
                      width="54"
                      height="68"
                      rx="3"
                      fill="url(#bassNeckMaple)"
                      stroke="#343744"
                      strokeWidth="1.5"
                    />

                    {/* Headstock Body Silhouette */}
                    <path
                      d="M44 176 L32 142 C24 115 22 68 30 34 C36 14 54 6 72 6 C92 6 108 18 112 42 C116 74 112 116 104 144 L96 176 Z"
                      fill="url(#bassHeadstockWood)"
                      stroke="#3E4252"
                      strokeWidth="2"
                    />

                    {/* Subtle Academy Crest Line */}
                    <text
                      x="70"
                      y="32"
                      textAnchor="middle"
                      fill="#F97316"
                      fontSize="8.5"
                      fontWeight="700"
                      letterSpacing="1.6"
                      fontFamily="Outfit, sans-serif"
                    >
                      BASS LAB
                    </text>

                    {/* Golden Nut */}
                    <rect
                      x="43"
                      y="174"
                      width="54"
                      height="6"
                      rx="1.5"
                      fill="#C9A86A"
                    />

                    {/* First Fretwire */}
                    <line
                      x1="44"
                      y1="216"
                      x2="96"
                      y2="216"
                      stroke="#606575"
                      strokeWidth="1.8"
                    />

                    {/* Dynamic Strings & Metallic Tuning Posts */}
                    {tunerStrings.map((spec, idx) => {
                      const isActiveStr = displayedStringSpec.id === spec.id;
                      const isTunedStr = tunedStrings.has(spec.id);
                      const strokeColor =
                        isActiveStr && readout.isInTuneLocked
                          ? '#10B981'
                          : isActiveStr
                          ? '#F97316'
                          : isTunedStr
                          ? '#34D399'
                          : '#8A91A3';

                      // Nut X positions evenly distributed across 48..92
                      const nutX =
                        stringCount === 5
                          ? 48 + idx * 11
                          : 51 + idx * 12.6;

                      // Post coordinates matching left/right pegs
                      let postX = 48;
                      let postY = 120;
                      if (stringCount === 5) {
                        if (spec.id === 'B') {
                          postX = 46;
                          postY = 136;
                        } else if (spec.id === 'E') {
                          postX = 46;
                          postY = 96;
                        } else if (spec.id === 'A') {
                          postX = 48;
                          postY = 56;
                        } else if (spec.id === 'D') {
                          postX = 92;
                          postY = 66;
                        } else {
                          postX = 92;
                          postY = 114;
                        }
                      } else {
                        if (spec.id === 'E') {
                          postX = 46;
                          postY = 120;
                        } else if (spec.id === 'A') {
                          postX = 48;
                          postY = 68;
                        } else if (spec.id === 'D') {
                          postX = 92;
                          postY = 68;
                        } else {
                          postX = 92;
                          postY = 120;
                        }
                      }

                      const gauge =
                        spec.id === 'B'
                          ? 3.1
                          : spec.id === 'E'
                          ? 2.7
                          : spec.id === 'A'
                          ? 2.2
                          : spec.id === 'D'
                          ? 1.8
                          : 1.4;

                      return (
                        <g key={spec.id}>
                          {/* String from tuning post -> nut -> neck */}
                          <path
                            d={`M ${postX} ${postY} L ${nutX} 177 L ${nutX} 242`}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={isActiveStr ? gauge + 0.6 : gauge}
                            strokeLinecap="round"
                            opacity={isActiveStr ? 1 : 0.78}
                          />
                          {/* Metallic Tuning Post */}
                          <circle
                            cx={postX}
                            cy={postY}
                            r={isActiveStr ? 7.5 : 6.5}
                            fill="#181A22"
                            stroke={strokeColor}
                            strokeWidth={isActiveStr ? 2.2 : 1.6}
                          />
                          <circle
                            cx={postX}
                            cy={postY}
                            r="2.4"
                            fill={strokeColor}
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {/* Right Pegs (D2/G2) */}
                <div className="flex flex-col justify-center gap-3 z-10">
                  {rightPegs.map((spec) => renderPegControl(spec, 'right'))}
                </div>
              </div>

              {/* Mode Hint Footer */}
              <div className="mt-4 pt-3 border-t border-[#1D202A] flex items-center justify-between gap-2 text-[11px] text-[#8C92A4]">
                <span>
                  {isAutoMode
                    ? 'Modo Auto: detectando cuerda más cercana'
                    : `Cuerda fijada: ${activeStringLabel}`}
                </span>
                {!isAutoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoMode(true);
                      resetTrackingState();
                    }}
                    className="font-semibold text-[#10B981] hover:text-[#34D399] cursor-pointer"
                  >
                    Volver a Auto
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

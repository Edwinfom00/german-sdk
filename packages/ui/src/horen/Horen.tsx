"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { HorenProps, PlaybackSpeed, AccentRegion, WordTiming } from "@edwinfom/german-core";
import { ACCENT_REGISTRY, ProsodicEngine } from "@edwinfom/german-core";
import { useGermanSDK } from "../provider/GermanProvider";

/* ------------------------------------------------------------------ */
/*  i18n labels                                                       */
/* ------------------------------------------------------------------ */

const LABELS = {
  de: { speed: "Geschwindigkeit", prosody: "Prosodie-Kontrolle", dialect: "Dialekt anhören" },
  en: { speed: "Speed", prosody: "Prosody Control", dialect: "Listen to dialect" },
  fr: { speed: "Vitesse", prosody: "Contrôle prosodique", dialect: "Écouter le dialecte" },
} as const;

/* ------------------------------------------------------------------ */
/*  Inline SVG Icons                                                  */
/* ------------------------------------------------------------------ */

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5.14v14.72a1 1 0 001.5.86l11-7.36a1 1 0 000-1.72l-11-7.36A1 1 0 008 5.14z" />
  </svg>
);

const PauseIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="4" width="4" height="16" rx="1" />
    <rect x="14" y="4" width="4" height="16" rx="1" />
  </svg>
);

const StopIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

const DialectIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="1" />
    <path d="M12 8a4 4 0 014 4" />
    <path d="M12 4a8 8 0 018 8" />
  </svg>
);

const ChevronDown = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Waveform                                                          */
/* ------------------------------------------------------------------ */

interface WaveformProps {
  data: number[];
  progress: number;
  isPlaying: boolean;
  onClick: (progress: number) => void;
}

function Waveform({ data, progress, isPlaying, onClick }: WaveformProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);

  useEffect(() => {
    let raf: number;
    if (isPlaying) {
      const tick = () => {
        setTime((t) => t + 0.15);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const pct = (e.clientX - rect.left) / rect.width;
      onClick(Math.max(0, Math.min(1, pct)));
    },
    [onClick]
  );

  const progressIdx = Math.floor(progress * data.length);

  return (
    <div
      ref={ref}
      className="gdk-horen__waveform-container"
      onClick={handleClick}
      role="slider"
      aria-label="Audio-Position"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      tabIndex={0}
    >
      <div className="gdk-horen__waveform">
        {data.map((v, i) => {
          const dist = Math.abs(i - progressIdx);
          const activeMultiplier =
            isPlaying && dist < 15
              ? 1 + Math.sin(time + i * 0.5) * 0.4 * Math.max(0, 1 - dist / 15)
              : 1;
          const h = Math.max(4, Math.min(52, v * 52 * activeMultiplier));
          let cls = "gdk-horen__waveform-bar";
          if (i < progressIdx) cls += " gdk-horen__waveform-bar--active";
          else if (i === progressIdx && isPlaying) cls += " gdk-horen__waveform-bar--progress";
          return <div key={i} className={cls} style={{ height: `${h}px` }} />;
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Waveform data generator                                           */
/* ------------------------------------------------------------------ */

function generateWaveform(bars = 100): number[] {
  const data: number[] = [];
  for (let i = 0; i < bars; i++) {
    const t = i / bars;
    const envelope = Math.sin(t * Math.PI) * 0.4 + 0.2;
    const speech = Math.sin(t * 12) * 0.15 + Math.sin(t * 23) * 0.1;
    const noise = (Math.random() - 0.5) * 0.35;
    data.push(Math.max(0.06, Math.min(1, envelope + speech + noise)));
  }
  return data;
}

/* ------------------------------------------------------------------ */
/*  Native browser TTS fallback                                       */
/* ------------------------------------------------------------------ */

function useNativeTTS() {
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
      synthRef.current.getVoices();
    }
  }, []);

  const speak = useCallback(
    (
      text: string,
      locale: string,
      speed: number,
      onProgress: (p: number) => void,
      onEnd?: () => void,
      onError?: (e: Error) => void
    ) => {
      if (!synthRef.current) return;
      synthRef.current.cancel();

      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = locale;
      utt.rate = speed;
      utt.pitch = 1;

      const voices = synthRef.current.getVoices();
      const match = voices.find((v) => v.lang.startsWith(locale) || v.lang.startsWith("de"));
      if (match) utt.voice = match;

      utt.onboundary = (e) => {
        if (e.name === "word") onProgress(e.charIndex / text.length);
      };
      utt.onend = () => { onProgress(1); onEnd?.(); };
      utt.onerror = (e) => onError?.(new Error(e.error));

      synthRef.current.speak(utt);
    },
    []
  );

  const stop = useCallback(() => synthRef.current?.cancel(), []);
  return { speak, stop };
}

/* ================================================================== */
/*  HÖREN COMPONENT                                                   */
/* ================================================================== */

/**
 * **Hören** — Listening Exercise Component
 *
 * Premium audio player for German listening comprehension exercises.
 * Speed presets and prosody control availability are automatically derived
 * from the CECRL level via ProsodicEngine.
 */
export function Horen({
  text,
  dialogs,
  level,
  accent: accentProp,
  audioSrc,
  speeds,
  defaultSpeed,
  showProsodyControl = false,
  showAccentSelector = false,
  hideSpeedControl = false,
  wordHighlight = false,
  autoPlay = false,
  locale = "en",
  className,
  style,
  onPlay,
  onStop,
  onComplete,
  onSpeedChange,
  onError,
  onLoadingChange,
}: HorenProps) {
  const sdk = (() => { try { return useGermanSDK(); } catch { return null; } })();

  const prosodicProfile = ProsodicEngine.getProfile(level);
  const resolvedSpeeds = speeds ?? (prosodicProfile.availableSpeeds as PlaybackSpeed[]);
  const resolvedDefaultSpeed = defaultSpeed ?? prosodicProfile.defaultSpeed;
  const prosodyAvailable = showProsodyControl && prosodicProfile.prosodyControlEnabled;
  const labels = LABELS[locale] ?? LABELS.en;

  const defaultAccent = (accentProp || sdk?.config.defaultAccent || "DE-HD") as AccentRegion;

  /* --- State --- */
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [speed, setSpeed] = useState<PlaybackSpeed>(resolvedDefaultSpeed);
  const [selectedAccent, setSelectedAccent] = useState<AccentRegion>(defaultAccent);
  const [progress, setProgress] = useState(0);
  const [prosodyEnabled, setProsodyEnabled] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [turnIndex, setTurnIndex] = useState(0);
  const [activeWordIndex, setActiveWordIndex] = useState<number>(-1);
  const [wordTimings, setWordTimings] = useState<WordTiming[]>([]);
  const [waveformData] = useState(() => generateWaveform(100));

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number>(0);
  const wordTimingRafRef = useRef<number>(0);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const audioStartTimeRef = useRef<number>(0);

  const { speak, stop: stopNative } = useNativeTTS();
  const accentMeta = ACCENT_REGISTRY[selectedAccent];

  const currentText = dialogs?.length ? dialogs[turnIndex]!.text : (text ?? "");
  const currentAudioSrc = dialogs?.length ? dialogs[turnIndex]!.audioSrc : audioSrc;

  /* --- Loading state bridge --- */
  const setLoading = useCallback((v: boolean) => {
    setIsLoading(v);
    onLoadingChange?.(v);
  }, [onLoadingChange]);

  /* --- Word highlight tracking via wordTimings --- */
  useEffect(() => {
    if (!wordHighlight || !isPlaying || wordTimings.length === 0) return;
    const trackWord = () => {
      const elapsed = (Date.now() - audioStartTimeRef.current) / 1000;
      const idx = wordTimings.findIndex(
        (w) => elapsed >= w.startTime && elapsed < w.endTime
      );
      setActiveWordIndex(idx);
      wordTimingRafRef.current = requestAnimationFrame(trackWord);
    };
    wordTimingRafRef.current = requestAnimationFrame(trackWord);
    return () => cancelAnimationFrame(wordTimingRafRef.current);
  }, [wordHighlight, isPlaying, wordTimings]);

  /* --- Close dropdown on outside click --- */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node))
        setShowDropdown(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* --- Audio progress tracking --- */
  useEffect(() => {
    if (!audioRef.current || !isPlaying) return;
    const tick = () => {
      if (audioRef.current) {
        setProgress(audioRef.current.currentTime / (audioRef.current.duration || 1));
        if (audioRef.current.currentTime < audioRef.current.duration)
          rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying]);

  /* --- Advance to next turn or complete --- */
  const advanceTurn = useCallback(() => {
    setProgress(0);
    setActiveWordIndex(-1);
    if (dialogs && turnIndex < dialogs.length - 1) {
      setTurnIndex((i) => i + 1);
    } else {
      setIsPlaying(false);
      setTurnIndex(0);
      onComplete?.();
    }
  }, [dialogs, turnIndex, onComplete]);

  /* --- Core playback logic --- */
  const startPlayback = useCallback(() => {
    if (!currentText && !currentAudioSrc) return;

    if (currentAudioSrc) {
      if (!audioRef.current || audioRef.current.src !== currentAudioSrc) {
        audioRef.current?.pause();
        audioRef.current = new Audio(currentAudioSrc);
      }
      audioRef.current.onended = () => {
        setProgress(1);
        setTimeout(advanceTurn, ProsodicEngine.getInterSentencePause(level));
      };
      audioRef.current.playbackRate = speed;
      audioRef.current.play().catch((e) => { setIsPlaying(false); onError?.(e); });

    } else if (sdk?.ai?.tts) {
      setLoading(true);
      sdk.ai.tts
        .synthesize({ text: currentText, accent: selectedAccent, speed, level, prosodyControl: prosodyEnabled })
        .then((res) => {
          setLoading(false);

          // Mock adapter returns empty audioData — fall through to native TTS
          if (res.audioData.byteLength === 0 || res.mimeType === "audio/native") {
            const locale_code = accentMeta?.locale ?? "de-DE";
            const estimatedDur = (currentText.length / 12) * (1 / speed) * 1000;
            const startTime = Date.now();
            let lastBoundaryProgress = 0;
            let rafId: number;
            const animateProgress = () => {
              const elapsed = Date.now() - startTime;
              let p = elapsed / estimatedDur;
              if (p > 0.9) p = 0.9 + (elapsed - estimatedDur * 0.9) * 0.00005;
              p = Math.max(lastBoundaryProgress, Math.min(0.99, p));
              setProgress(p);
              rafId = requestAnimationFrame(animateProgress);
            };
            rafId = requestAnimationFrame(animateProgress);
            speak(currentText, locale_code, speed,
              (bp) => { if (bp < 1) { lastBoundaryProgress = bp; setProgress(bp); } },
              () => { cancelAnimationFrame(rafId); setProgress(1); setTimeout(advanceTurn, ProsodicEngine.getInterSentencePause(level)); },
              (e) => { cancelAnimationFrame(rafId); setIsPlaying(false); onError?.(e); }
            );
            return;
          }

          // Store word timings for highlight feature
          if (wordHighlight && res.wordTimings?.length) {
            setWordTimings(res.wordTimings as WordTiming[]);
          }
          const url = URL.createObjectURL(new Blob([res.audioData], { type: res.mimeType }));
          audioRef.current?.pause();
          audioRef.current = new Audio(url);
          audioRef.current.onended = () => {
            setProgress(1);
            URL.revokeObjectURL(url);
            setTimeout(advanceTurn, ProsodicEngine.getInterSentencePause(level));
          };
          audioStartTimeRef.current = Date.now();
          audioRef.current.play().catch((e) => { setIsPlaying(false); onError?.(e); });
        })
        .catch((e) => {
          setLoading(false);
          setIsPlaying(false);
          onError?.(e);
        });

    } else {
      // Native TTS fallback
      const locale_code = accentMeta?.locale ?? "de-DE";
      const estimatedDur = (currentText.length / 12) * (1 / speed) * 1000;
      const startTime = Date.now();
      let lastBoundaryProgress = 0;
      let rafId: number;

      const animateProgress = () => {
        const elapsed = Date.now() - startTime;
        let p = elapsed / estimatedDur;
        if (p > 0.9) p = 0.9 + (elapsed - estimatedDur * 0.9) * 0.00005;
        p = Math.max(lastBoundaryProgress, Math.min(0.99, p));
        setProgress(p);
        rafId = requestAnimationFrame(animateProgress);
      };
      rafId = requestAnimationFrame(animateProgress);

      speak(
        currentText, locale_code, speed,
        (bp) => { if (bp < 1) { lastBoundaryProgress = bp; setProgress(bp); } },
        () => { cancelAnimationFrame(rafId); setProgress(1); setTimeout(advanceTurn, 400); },
        (e) => { cancelAnimationFrame(rafId); setIsPlaying(false); onError?.(e); }
      );
    }
  }, [currentAudioSrc, currentText, sdk, selectedAccent, speed, level, prosodyEnabled,
      speak, accentMeta, advanceTurn, wordHighlight, setLoading, onError]);

  const handlePlay = useCallback(() => {
    if (isPlaying) {
      audioRef.current?.pause();
      stopNative();
      setIsPlaying(false);
      onStop?.();
      return;
    }
    setIsPlaying(true);
    onPlay?.();
  }, [isPlaying, stopNative, onPlay, onStop]);

  useEffect(() => {
    if (isPlaying) startPlayback();
  }, [isPlaying, turnIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (autoPlay) { setIsPlaying(true); onPlay?.(); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleStop = useCallback(() => {
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    stopNative();
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(wordTimingRafRef.current);
    setIsPlaying(false);
    setProgress(0);
    setActiveWordIndex(-1);
    onStop?.();
  }, [stopNative, onStop]);

  const handleSpeed = useCallback((s: PlaybackSpeed) => {
    setSpeed(s);
    if (audioRef.current) audioRef.current.playbackRate = s;
    onSpeedChange?.(s);
  }, [onSpeedChange]);

  const handleSeek = useCallback((pct: number) => {
    if (audioRef.current?.duration) {
      audioRef.current.currentTime = pct * audioRef.current.duration;
      setProgress(pct);
    }
  }, []);

  const handleAccent = useCallback((code: AccentRegion) => {
    setSelectedAccent(code);
    setShowDropdown(false);
    if (isPlaying) handleStop();
  }, [isPlaying, handleStop]);

  /* --- Word-highlighted text render --- */
  const renderText = () => {
    if (!wordHighlight || activeWordIndex < 0) return <p className="gdk-horen__text">{currentText}</p>;
    const words = currentText.split(/(\s+)/);
    let wordIdx = 0;
    return (
      <p className="gdk-horen__text">
        {words.map((chunk, i) => {
          if (/^\s+$/.test(chunk)) return <span key={i}>{chunk}</span>;
          const idx = wordIdx++;
          return (
            <span
              key={i}
              className={`gdk-horen__word${idx === activeWordIndex ? " gdk-horen__word--active" : ""}`}
            >
              {chunk}
            </span>
          );
        })}
      </p>
    );
  };

  /* --- Render --- */
  const rootCls = [
    "gdk-card", "gdk-horen", "gdk-animate-in",
    isPlaying && "gdk-horen--playing",
    isLoading && "gdk-horen--loading",
    className,
  ].filter(Boolean).join(" ");

  return (
    <div className={rootCls} id="gdk-horen" style={style}>
      {/* Header */}
      <div className="gdk-component-header">
        <div className="gdk-component-header__left">
          <span className="gdk-level-badge" data-level={level}>{level}</span>
          <span className="gdk-component-title">
            <span className="gdk-component-title__icon">🎧</span> HÖREN
          </span>
        </div>
        <div className="gdk-component-header__right gdk-horen__accent-selector" ref={dropdownRef}>
          {showAccentSelector && accentMeta ? (
            <>
              <button
                className="gdk-horen__accent-btn"
                onClick={() => setShowDropdown(!showDropdown)}
                aria-expanded={showDropdown}
                aria-haspopup="listbox"
              >
                {accentMeta.nameDe} ({accentMeta.code.split("-")[1]})
                <ChevronDown />
              </button>
              {showDropdown && (
                <div className="gdk-horen__accent-dropdown" role="listbox">
                  {Object.values(ACCENT_REGISTRY).map((acc) => (
                    <button
                      key={acc.code}
                      className={`gdk-horen__accent-option${acc.code === selectedAccent ? " gdk-horen__accent-option--active" : ""}`}
                      onClick={() => handleAccent(acc.code)}
                      role="option"
                      aria-selected={acc.code === selectedAccent}
                    >
                      <span className="gdk-horen__accent-flag">{acc.flag}</span>
                      {acc.nameDe}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            accentMeta && <span>{accentMeta.nameDe} ({accentMeta.code.split("-")[1]})</span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="gdk-horen__body">
        {dialogs?.length ? (
          <div className="gdk-horen__dialogs">
            {dialogs.map((d, i) => (
              <div
                key={i}
                className={`gdk-horen__dialog-turn${i === turnIndex ? " gdk-horen__dialog-turn--active" : ""}`}
              >
                {d.speaker && <span className="gdk-horen__speaker">{d.speaker}:</span>}
                <span>{d.text}</span>
              </div>
            ))}
          </div>
        ) : renderText()}
        <button className="gdk-horen__dialect-btn" onClick={handlePlay} title={labels.dialect}>
          <DialectIcon />
          <span>{labels.dialect}.</span>
        </button>
      </div>

      {/* Waveform */}
      <Waveform data={waveformData} progress={progress} isPlaying={isPlaying} onClick={handleSeek} />

      {/* Controls */}
      <div className="gdk-horen__controls">
        <button
          className="gdk-horen__play-btn"
          onClick={handlePlay}
          disabled={isLoading}
          aria-label={isPlaying ? "Pause" : "Abspielen"}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button className="gdk-horen__stop-btn" onClick={handleStop} aria-label="Stopp">
          <StopIcon />
        </button>
        {!hideSpeedControl && (
          <div className="gdk-horen__speed-section">
            <span className="gdk-horen__speed-label">{labels.speed}</span>
            <div className="gdk-horen__speed-options">
              {resolvedSpeeds.map((s) => (
                <button
                  key={s}
                  className={`gdk-horen__speed-btn${s === speed ? " gdk-horen__speed-btn--active" : ""}`}
                  onClick={() => handleSpeed(s)}
                  aria-pressed={s === speed}
                >
                  {s === 1 ? "1.0x" : `${s}x`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Prosody Control */}
      {prosodyAvailable && (
        <div className="gdk-horen__prosody">
          <label className="gdk-horen__prosody-label">
            <span>{labels.prosody}</span>
            <input
              type="checkbox"
              className="gdk-horen__prosody-toggle"
              checked={prosodyEnabled}
              onChange={(e) => setProsodyEnabled(e.target.checked)}
              aria-label={labels.prosody}
            />
          </label>
        </div>
      )}
    </div>
  );
}

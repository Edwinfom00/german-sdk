"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import type { SprechenProps, PronunciationResult, PhonemeAnalysis } from "@edwinfom/german-core";
import { ACCENT_REGISTRY } from "@edwinfom/german-core";

/* ------------------------------------------------------------------ */
/*  Icons                                                             */
/* ------------------------------------------------------------------ */
const MicIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="1em" height="1em">
    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="22" />
  </svg>
);

const StopIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="1em" height="1em">
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Mock Assessment Function                                          */
/* ------------------------------------------------------------------ */
import { useGermanSDK } from "../provider/GermanProvider";

/* ================================================================== */
/*  SPRECHEN COMPONENT                                                */
/* ================================================================== */

export function Sprechen({
  targetText,
  level,
  accent,
  showPhonemes = true,
  showScore = true,
  className,
  onResult,
  onRecordingStart,
  onRecordingStop,
}: SprechenProps) {
  const { ai } = useGermanSDK();
  const [status, setStatus] = useState<"idle" | "recording" | "analyzing" | "result">("idle");
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [vizData, setVizData] = useState<number[]>(Array(120).fill(2));

  const rafRef = useRef<number>(0);
  const accentMeta = accent ? ACCENT_REGISTRY[accent] : null;

  /* --- Visualizer Animation --- */
  useEffect(() => {
    if (status === "recording" || status === "analyzing" || status === "result") {
      let time = 0;
      const animate = () => {
        time += 0.2;
        setVizData(prev => prev.map((_, i) => {
          // If result, keep a static waveform
          if (status === "result") {
            const distFromCenter = Math.abs(i - 60) / 60;
            return Math.max(2, 20 * Math.exp(-distFromCenter * 5) * (0.5 + Math.sin(i)*0.5));
          }
          
          const base = 2;
          const variance = status === "recording" ? 25 : 5;
          const noise = Math.sin(time + i * 0.1) * Math.cos(time * 0.5 + i * 0.05);
          // center swell
          const distFromCenter = Math.abs(i - 60) / 60;
          const envelope = Math.exp(-distFromCenter * 4);
          
          return Math.max(2, base + Math.abs(noise) * variance * envelope * (0.5 + Math.random() * 0.5));
        }));
        if (status !== "result") {
          rafRef.current = requestAnimationFrame(animate);
        }
      };
      animate();
    } else {
      setVizData(Array(120).fill(2));
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [status]);

  /* --- Toggle Recording --- */
  const handleToggleRecord = useCallback(() => {
    if (status === "idle" || status === "result") {
      setStatus("recording");
      setResult(null);
      onRecordingStart?.();
    } else if (status === "recording") {
      setStatus("analyzing");
      onRecordingStop?.();
      
      // Send assessment to core AI engine
      ai.assessPronunciation(targetText).then(assessment => {
        setResult(assessment);
        setStatus("result");
        onResult?.(assessment);
      }).catch(err => {
        console.error("Pronunciation assessment failed", err);
        setStatus("idle");
      });
    }
  }, [status, targetText, onResult, onRecordingStart, onRecordingStop]);

  const rootCls = [
    "gdk-card",
    "gdk-sprechen",
    "gdk-animate-in",
    status === "recording" ? "gdk-sprechen--recording" : "",
    className
  ].filter(Boolean).join(" ");

  // Group phonemes back into words for display
  let currentPhonemeIdx = 0;
  let wordGroups: { word: string; phonemes: PhonemeAnalysis[] }[] = [];

  if (targetText === "Ich möchte einen Apfel." && result) {
    // Exact matching for the mockup layout
    wordGroups = [
      { word: "Ich", phonemes: [result.phonemes[0], result.phonemes[1]] },
      { word: "möchte", phonemes: [result.phonemes[2], result.phonemes[3], result.phonemes[4]] },
      { word: "einen", phonemes: [result.phonemes[5], result.phonemes[6], result.phonemes[7]] },
      { word: "Apfel", phonemes: [result.phonemes[8], result.phonemes[9], result.phonemes[10]] },
    ];
  } else if (result) {
    wordGroups = targetText.replace(/[.,!?]/g, '').split(" ").filter(w => w.length > 0).map(word => {
      const parts = word.match(/.{1,2}/g) || [word];
      const group = parts.map(() => result.phonemes[currentPhonemeIdx++]);
      return { word, phonemes: group.filter(Boolean) as PhonemeAnalysis[] };
    });
  }

  const dummyLabels = ["user", "phoneme", "phonorame", "timing", "siad", "long", "ttomate"];

  return (
    <div className={rootCls}>
      {/* Header */}
      <div className="gdk-component-header">
        <div className="gdk-component-header__left">
          <span className="gdk-component-title">
            <span className="gdk-component-title__icon"><MicIcon /></span> SPRECHEN
          </span>
          <span className="gdk-level-badge" data-level={level} style={{ marginLeft: '12px' }}>{level}</span>
        </div>
        <div className="gdk-component-header__right">
          {accentMeta ? `${accentMeta.nameDe}` : "Hochdeutsch"}
        </div>
      </div>

      {/* Target Text */}
      <div className="gdk-sprechen__target">
        {targetText}
      </div>

      {/* Waveform Area (Always visible) */}
      <div className="gdk-sprechen__waveform-container">
        {vizData.map((h, i) => (
          <div key={i} className="gdk-sprechen__viz-bar" style={{ height: `${h}px` }} />
        ))}
      </div>

      {/* Action Area (Idle / Recording) */}
      {(status === "idle" || status === "recording" || status === "analyzing") && (
        <div className="gdk-sprechen__action-area">
          <button 
            className={`gdk-sprechen__record-btn ${status === "recording" ? "gdk-sprechen__record-btn--recording" : ""}`}
            onClick={handleToggleRecord}
            disabled={status === "analyzing"}
            aria-label={status === "recording" ? "Aufnahme stoppen" : "Aufnahme starten"}
          >
            {status === "recording" ? <StopIcon /> : <MicIcon />}
          </button>
          
          <div className="gdk-sprechen__status-text">
            {status === "idle" && "Tap to speak"}
            {status === "recording" && "Listening..."}
            {status === "analyzing" && "Analyzing..."}
          </div>
        </div>
      )}

      {/* Results Area */}
      {status === "result" && result && (
        <div className="gdk-sprechen__result-panel">
          
          {/* Top: Phonemes */}
          {showPhonemes && (
            <div className="gdk-sprechen__phonemes-section">
              <div className="gdk-sprechen__phonemes-list">
                {wordGroups.map((group, wIdx) => (
                  <React.Fragment key={wIdx}>
                    <div className="gdk-sprechen__word-group">
                      <div className="gdk-sprechen__word-boxes">
                        {group.phonemes.map((ph, pIdx) => {
                          const isSpecialEmpty = ph.phoneme === "";
                          return (
                            <React.Fragment key={pIdx}>
                              {isSpecialEmpty ? (
                                <span className="gdk-sprechen__phoneme-separator">-</span>
                              ) : (
                                <span className={`gdk-sprechen__phoneme-char gdk-sprechen__phoneme-char--${ph.quality}`}>
                                  {ph.phoneme}
                                </span>
                              )}
                              {pIdx < group.phonemes.length - 1 && !isSpecialEmpty && (
                                <span className="gdk-sprechen__phoneme-separator">-</span>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                      <span className="gdk-sprechen__phoneme-label">
                        {dummyLabels[wIdx % dummyLabels.length]}
                      </span>
                    </div>
                    {wIdx < wordGroups.length - 1 && (
                      <span className="gdk-sprechen__word-separator">/</span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {/* Legend */}
              <div className="gdk-sprechen__legend">
                <div className="gdk-sprechen__legend-item">
                  Accuracy 
                  <div className="gdk-sprechen__legend-dots">
                    <span className="gdk-sprechen__legend-dot gdk-sprechen__legend-dot--green" />
                    <span className="gdk-sprechen__legend-dot gdk-sprechen__legend-dot--red" />
                  </div>
                </div>
                <div className="gdk-sprechen__legend-item">
                  <div className="gdk-sprechen__legend-dots">
                    <span className="gdk-sprechen__legend-dot gdk-sprechen__legend-dot--orange" />
                  </div>
                  Timing
                </div>
              </div>
            </div>
          )}

          {/* Bottom: Feedback */}
          {showScore && (
            <div className="gdk-sprechen__feedback-section">
              <span className="gdk-sprechen__feedback-label">Pronunciation Score:</span>
              <span className="gdk-sprechen__feedback-value">{result.overallScore}%</span>
              <span className="gdk-sprechen__feedback-dot">•</span>
              <span className="gdk-sprechen__feedback-text">{result.feedbackDe}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

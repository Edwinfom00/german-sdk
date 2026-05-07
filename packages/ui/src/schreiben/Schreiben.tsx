"use client";

import React, {
  useState, useCallback, useRef, useEffect, useLayoutEffect,
} from "react";
import type {
  SchreibenProps,
  CorrectionSuggestion,
  SchreibenScores,
  CECRLLevel,
} from "@edwinfom/german-core";
import { FeedbackAdapter, ComplexityScorer } from "@edwinfom/german-core";
import { useGermanSDK } from "../provider/GermanProvider";

/* ------------------------------------------------------------------ */
/*  Icons                                                             */
/* ------------------------------------------------------------------ */

const EditIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const SpeakerIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round" width="11" height="11">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Constants                                                         */
/* ------------------------------------------------------------------ */

const CAT_DOT: Record<CorrectionSuggestion["category"], string> = {
  grammatik:    "#ef4444",
  lexik:        "#f97316",
  koharenz:     "#22c55e",
  orthographie: "#3b82f6",
};

const CAT_LABEL: Record<CorrectionSuggestion["category"], string> = {
  grammatik:    "Grammatik",
  lexik:        "Lexik",
  koharenz:     "Kohärenz",
  orthographie: "Orthographie",
};

/* ------------------------------------------------------------------ */
/*  Highlighted Editor                                                */
/*                                                                    */
/*  Pattern: stacked layers inside a relative container.             */
/*  Layer 1 (bottom): div mirror — same font/padding as textarea,    */
/*                    renders colored <mark> spans, text transparent. */
/*  Layer 2 (top):    textarea — transparent background, same font,  */
/*                    caret visible, user types here.                */
/*                                                                    */
/*  Critical: mirror and textarea MUST share identical CSS for       */
/*  font-family, font-size, line-height, padding, border-width.      */
/* ------------------------------------------------------------------ */

const EDITOR_FONT = "15px/1.65 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const EDITOR_PADDING = "12px 14px";

interface EditorProps {
  value: string;
  corrections: CorrectionSuggestion[];
  onChange: (v: string) => void;
  placeholder?: string;
}

function Editor({ value, corrections, onChange, placeholder }: EditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mirrorRef   = useRef<HTMLDivElement>(null);
  const wrapRef     = useRef<HTMLDivElement>(null);

  // Keep textarea height in sync with content
  useLayoutEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }, [value]);

  // Build mirror nodes
  const buildMirror = (): React.ReactNode[] => {
    if (!corrections.length) return [<span key="all">{value}</span>];

    const sorted = [...corrections]
      .filter(c => c.startIndex >= 0 && c.endIndex > c.startIndex && c.endIndex <= value.length)
      .sort((a, b) => a.startIndex - b.startIndex);

    const nodes: React.ReactNode[] = [];
    let cursor = 0;

    for (let i = 0; i < sorted.length; i++) {
      const c = sorted[i]!;
      if (c.startIndex > cursor) {
        nodes.push(<span key={`pre${i}`}>{value.slice(cursor, c.startIndex)}</span>);
      }
      nodes.push(
        <mark key={`mark${i}`} className={`gdk-schreiben__mark gdk-schreiben__mark--${c.category}`}>
          {value.slice(c.startIndex, c.endIndex)}
        </mark>
      );
      cursor = c.endIndex;
    }

    if (cursor < value.length) {
      nodes.push(<span key="post">{value.slice(cursor)}</span>);
    }

    return nodes;
  };

  return (
    <div ref={wrapRef} className="gdk-schreiben__editor-wrap">
      {/* Mirror — highlights, text is transparent */}
      <div ref={mirrorRef} className="gdk-schreiben__mirror" aria-hidden="true">
        {buildMirror()}
        {/* zero-width space keeps trailing newline height */}
        &#8203;
      </div>

      {/* Actual textarea — transparent bg, user types here */}
      <textarea
        ref={textareaRef}
        className="gdk-schreiben__textarea"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? "Schreiben Sie hier auf Deutsch…"}
        spellCheck={false}
        rows={3}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Correction row — matches mockup layout exactly                   */
/*                                                                    */
/*  Mockup row structure:                                             */
/*  • [dot] [Category bold] [original chip] → [suggestion chip]      */
/*    [note text]                          [acc% green right-aligned] */
/*  Sub-row (Lexik only):                                             */
/*    [original text]   [Semantic consistency]                        */
/* ------------------------------------------------------------------ */

function CorrectionRow({ c }: { c: CorrectionSuggestion }) {
  const dot = CAT_DOT[c.category];
  return (
    <div className="gdk-schreiben__row">
      {/* Main line */}
      <div className="gdk-schreiben__row-main">
        <span className="gdk-schreiben__row-dot" style={{ background: dot }} />
        <span className="gdk-schreiben__row-cat">{CAT_LABEL[c.category]}</span>

        {c.original && (
          <span className="gdk-schreiben__chip gdk-schreiben__chip--original">
            {c.original}
          </span>
        )}

        <span className="gdk-schreiben__row-arrow">→</span>

        <span className="gdk-schreiben__chip gdk-schreiben__chip--suggestion">
          {c.suggestion}
        </span>

        <span className="gdk-schreiben__row-note">{c.explanation}</span>
        <span className="gdk-schreiben__row-acc">{c.accuracy}% acc</span>
      </div>

      {/* Sub-line — shown for lexik / koharenz */}
      {(c.category === "lexik" || c.category === "koharenz") && c.original && (
        <div className="gdk-schreiben__row-sub">
          <span>{c.original}</span>
          <span>Semantic consistency</span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Score panel                                                       */
/* ------------------------------------------------------------------ */

function ScorePanel({
  scores, estimatedLevel, suggestionsCount,
}: {
  scores: SchreibenScores;
  estimatedLevel: CECRLLevel;
  suggestionsCount: number;
}) {
  return (
    <div className="gdk-schreiben__scores">
      <div className="gdk-schreiben__score-block">
        <p className="gdk-schreiben__score-heading">GRAMMATIK</p>
        <ul className="gdk-schreiben__score-list">
          <li><span className="gdk-schreiben__score-dot" style={{ background: "#ef4444" }} />OSD: {scores.osd}</li>
          <li><span className="gdk-schreiben__score-dot" style={{ background: "#ef4444" }} />Ernlor: {scores.grammarErrors}</li>
          <li><span className="gdk-schreiben__score-dot" style={{ background: "#f97316" }} />Suggestions: <SpeakerIcon /></li>
        </ul>
      </div>
      <div className="gdk-schreiben__score-block">
        <p className="gdk-schreiben__score-heading">WORTSCHATZ</p>
        <ul className="gdk-schreiben__score-list">
          <li><span className="gdk-schreiben__score-dot" style={{ background: "#f97316" }} />OSD: {estimatedLevel}</li>
          <li><span className="gdk-schreiben__score-dot" style={{ background: "#f97316" }} />Grade: {scores.vocabularyGrade}</li>
          <li><span className="gdk-schreiben__score-dot" style={{ background: "#f97316" }} />Graden: {suggestionsCount}</li>
        </ul>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  SCHREIBEN                                                         */
/* ================================================================== */

export function Schreiben({
  initialText = "",
  placeholder,
  level,
  showCorrections = true,
  showScores = true,
  className,
  onTextChange,
  onCorrections,
  onError,
}: SchreibenProps) {
  const { ai } = useGermanSDK();
  const feedbackConfig = FeedbackAdapter.getConfig(level);

  const [text,           setText]           = useState(initialText);
  const [corrections,    setCorrections]    = useState<CorrectionSuggestion[]>([]);
  const [scores,         setScores]         = useState<SchreibenScores | null>(null);
  const [estimatedLevel, setEstimatedLevel] = useState<CECRLLevel>(level);
  const [isAnalyzing,    setIsAnalyzing]    = useState(false);
  const [feedbackText,   setFeedbackText]   = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const analyze = useCallback(async (value: string) => {
    if (value.trim().length < 10) {
      setCorrections([]); setScores(null); setFeedbackText(""); return;
    }
    setIsAnalyzing(true);
    try {
      const result = await ai.correction.correctText({
        text: value, level,
        includeScores: showScores && feedbackConfig.showScores,
        feedbackLocale: "de",
      });
      const filtered = FeedbackAdapter.filterCorrections(
        result.corrections as CorrectionSuggestion[], level,
      ) as CorrectionSuggestion[];
      setCorrections(filtered);
      if (result.scores)         setScores(result.scores as SchreibenScores);
      if (result.estimatedLevel) setEstimatedLevel(result.estimatedLevel);
      if (result.feedback)       setFeedbackText(result.feedback);
      onCorrections?.(filtered);
    } catch (err) {
      onError?.(err as Error);
    } finally {
      setIsAnalyzing(false);
    }
  }, [ai, level, showScores, feedbackConfig, onCorrections, onError]);

  const handleChange = useCallback((value: string) => {
    setText(value);
    onTextChange?.(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => analyze(value), 900);
  }, [analyze, onTextChange]);

  useEffect(() => {
    if (initialText.trim().length >= 10) analyze(initialText);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (text.trim().length > 20) {
      setEstimatedLevel(ComplexityScorer.analyze(text).estimatedLevel);
    }
  }, [text]);

  const resolvedScores: SchreibenScores = scores ?? {
    osd: level,
    grammarErrors: corrections.filter(c => c.category === "grammatik").length,
    vocabularyGrade: 2,
    suggestionsCount: corrections.length,
  };

  const rootCls = [
    "gdk-card", "gdk-schreiben", "gdk-animate-in",
    isAnalyzing && "gdk-schreiben--analyzing",
    className,
  ].filter(Boolean).join(" ");

  return (
    <div className={rootCls}>

      {/* ── Header ── */}
      <div className="gdk-component-header">
        <div className="gdk-component-header__left">
          <span className="gdk-schreiben__title">Schreiben</span>
          <span className="gdk-level-badge" data-level={level}>{level}</span>
        </div>
        <div className="gdk-component-header__right gdk-schreiben__header-action">
          <span>Textkorrektur</span>
          <EditIcon />
        </div>
      </div>

      {/* ── Body ── */}
      <div className="gdk-schreiben__body">

        {/* Left: editor + corrections panel */}
        <div className="gdk-schreiben__col-left">

          <Editor
            value={text}
            corrections={showCorrections ? corrections : []}
            onChange={handleChange}
            placeholder={placeholder}
          />

          {/* Corrections panel */}
          {showCorrections && corrections.length > 0 && (
            <div className="gdk-schreiben__panel">
              <div className="gdk-schreiben__panel-header">
                <span className="gdk-schreiben__panel-title">Korrektur Vorschläge</span>
                <span className="gdk-schreiben__panel-std">TestDaF/Goethe</span>
              </div>

              <div className="gdk-schreiben__panel-rows">
                {corrections.map((c, i) => <CorrectionRow key={i} c={c} />)}
              </div>

              {feedbackText && (
                <div className="gdk-schreiben__panel-footer">
                  <div className="gdk-schreiben__avatar" aria-hidden="true">
                    <svg viewBox="0 0 32 32" width="30" height="30">
                      <circle cx="16" cy="16" r="16" fill="rgba(99,102,241,0.18)" />
                      <circle cx="16" cy="13" r="5.5" fill="rgba(99,102,241,0.55)" />
                      <path d="M5 29c0-6.075 4.925-11 11-11s11 4.925 11 11" fill="rgba(99,102,241,0.35)" />
                    </svg>
                  </div>
                  <p className="gdk-schreiben__panel-feedback">{feedbackText}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: scores */}
        {showScores && feedbackConfig.showScores && (
          <ScorePanel
            scores={resolvedScores}
            estimatedLevel={estimatedLevel}
            suggestionsCount={corrections.length}
          />
        )}
      </div>
    </div>
  );
}

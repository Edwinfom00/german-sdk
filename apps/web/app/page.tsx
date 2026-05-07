"use client";

import React, { useState } from "react";
import { GermanProvider, Horen, Sprechen, Schreiben } from "@edwinfom/german-ui";
import "@edwinfom/german-ui/styles.css";
import type { CECRLLevel, PronunciationResult } from "@edwinfom/german-core";

/* ------------------------------------------------------------------ */
/*  Config panel                                                      */
/* ------------------------------------------------------------------ */

const LEVELS: CECRLLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

function ConfigPanel({
  level,
  onLevel,
}: {
  level: CECRLLevel;
  onLevel: (l: CECRLLevel) => void;
}) {
  return (
    <div style={styles.configPanel}>
      <span style={styles.configLabel}>CECRL Level</span>
      <div style={styles.levelGroup}>
        {LEVELS.map((l) => (
          <button
            key={l}
            onClick={() => onLevel(l)}
            style={{
              ...styles.levelBtn,
              ...(l === level ? styles.levelBtnActive : {}),
            }}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Playground                                                        */
/* ------------------------------------------------------------------ */

export default function PlaygroundPage() {
  const [level, setLevel] = useState<CECRLLevel>("B1");
  const [lastResult, setLastResult] = useState<PronunciationResult | null>(null);

  return (
    <GermanProvider config={{ theme: "dark", defaultLevel: level, defaultAccent: "DE-HD" }}>
      <div style={styles.root}>
        {/* ── Top bar ── */}
        <header style={styles.header}>
          <div style={styles.headerLeft}>
            <span style={styles.headerBrand}>EdwinFom</span>
            <span style={styles.headerSep}>/</span>
            <span style={styles.headerTitle}>German SDK v1.0</span>
          </div>
          <ConfigPanel level={level} onLevel={setLevel} />
        </header>

        {/* ── Grid ── */}
        <main style={styles.grid}>
          {/* Schreiben */}
          <section style={styles.section}>
            <p style={styles.sectionLabel}>Schreiben · {level}</p>
            <Schreiben
              initialText="Ich habe einen Apfel und eine Orange gekaufen."
              level={level}
              showCorrections
              showScores
              onCorrections={(c) => console.log("[Schreiben] corrections:", c.length)}
              onError={(e) => console.error("[Schreiben]", e)}
            />
          </section>

          {/* Hören — single text */}
          <section style={styles.section}>
            <p style={styles.sectionLabel}>Hören · Single text · {level}</p>
            <Horen
              text="Zwei Kaffee bitte. Akzent: Wien."
              level={level}
              accent="AT-VIE"
              showAccentSelector
              showProsodyControl
              wordHighlight
              onError={(e) => console.error("[Hören]", e)}
              onLoadingChange={(v) => console.log("[Hören] loading:", v)}
            />
          </section>

          {/* Sprechen */}
          <section style={styles.section}>
            <p style={styles.sectionLabel}>Sprechen · {level}</p>
            <Sprechen
              targetText="Ich möchte einen Apfel."
              level={level}
              accent="DE-HD"
              passingScore={80}
              maxRecordingDuration={15000}
              onResult={setLastResult}
              onPass={(r) => console.log("[Sprechen] PASS", r.overallScore)}
              onFail={(r) => console.log("[Sprechen] FAIL", r.overallScore)}
              onRetry={() => setLastResult(null)}
              onError={(e) => console.error("[Sprechen]", e)}
            />
          </section>

          {/* Hören — dialog mode */}
          <section style={styles.section}>
            <p style={styles.sectionLabel}>Hören · Dialog mode · CH-ZH</p>
            <Horen
              level={level}
              accent="CH-ZH"
              hideSpeedControl
              dialogs={[
                { speaker: "Kellner", text: "Grüezi, was darf's si?" },
                { speaker: "Gast",    text: "Ich hätti gern es Kafi." },
                { speaker: "Kellner", text: "Gern. Süst no öpis?" },
                { speaker: "Gast",    text: "Nei danke, das isch alles." },
              ]}
              onError={(e) => console.error("[Hören dialog]", e)}
            />
          </section>

          {/* Last result inspector */}
          <section style={styles.section}>
            <p style={styles.sectionLabel}>Last Sprechen result</p>
            <div style={styles.resultCard}>
              {lastResult ? (
                <>
                  <div style={styles.resultRow}>
                    <span style={styles.resultKey}>Overall</span>
                    <span style={styles.resultVal}>{lastResult.overallScore}%</span>
                  </div>
                  <div style={styles.resultRow}>
                    <span style={styles.resultKey}>Accuracy</span>
                    <span style={styles.resultVal}>{lastResult.accuracyScore}%</span>
                  </div>
                  <div style={styles.resultRow}>
                    <span style={styles.resultKey}>Fluency</span>
                    <span style={styles.resultVal}>{lastResult.fluencyScore}%</span>
                  </div>
                  <div style={styles.resultRow}>
                    <span style={styles.resultKey}>Completeness</span>
                    <span style={styles.resultVal}>{lastResult.completenessScore}%</span>
                  </div>
                  <div style={{ ...styles.resultRow, marginTop: 12 }}>
                    <span style={{ ...styles.resultKey, color: "#a1a1aa" }}>{lastResult.feedbackDe}</span>
                  </div>
                </>
              ) : (
                <span style={styles.resultEmpty}>
                  Tap the mic in Sprechen to see results here.
                </span>
              )}
            </div>
          </section>
        </main>

        {/* ── Footer ── */}
        <footer style={styles.footer}>
          SDK Powered by <strong>LAIA</strong>
        </footer>
      </div>
    </GermanProvider>
  );
}

/* ------------------------------------------------------------------ */
/*  Inline styles — dark theme matching the mockup                   */
/* ------------------------------------------------------------------ */

const styles: Record<string, React.CSSProperties> = {
  root: {
    minHeight: "100vh",
    background: "#0a0a0f",
    color: "#e4e4e7",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 32px",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(255,255,255,0.02)",
    backdropFilter: "blur(12px)",
    position: "sticky",
    top: 0,
    zIndex: 10,
  },
  headerLeft: { display: "flex", alignItems: "center", gap: 8 },
  headerBrand: { fontSize: 14, fontWeight: 600, color: "#a1a1aa" },
  headerSep: { color: "#3f3f46", fontSize: 14 },
  headerTitle: { fontSize: 14, fontWeight: 600, color: "#e4e4e7" },
  configPanel: {
    display: "flex",
    alignItems: "center",
    gap: 12,
  },
  configLabel: { fontSize: 12, color: "#71717a", letterSpacing: "0.05em" },
  levelGroup: { display: "flex", gap: 4 },
  levelBtn: {
    padding: "4px 10px",
    borderRadius: 6,
    border: "1px solid rgba(255,255,255,0.1)",
    background: "transparent",
    color: "#a1a1aa",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.15s",
  },
  levelBtnActive: {
    background: "rgba(255,255,255,0.1)",
    color: "#e4e4e7",
    borderColor: "rgba(255,255,255,0.2)",
  },
  grid: {
    flex: 1,
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))",
    gap: 24,
    padding: "32px",
    alignItems: "start",
  },
  section: { display: "flex", flexDirection: "column", gap: 10 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: "#52525b",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    margin: 0,
  },
  resultCard: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 16,
    padding: "20px 24px",
    minHeight: 120,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: 8,
  },
  resultRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  resultKey: { fontSize: 13, color: "#71717a" },
  resultVal: { fontSize: 13, fontWeight: 700, color: "#e4e4e7" },
  resultEmpty: { fontSize: 13, color: "#3f3f46", textAlign: "center" },
  footer: {
    textAlign: "center",
    padding: "16px",
    fontSize: 12,
    color: "#3f3f46",
    borderTop: "1px solid rgba(255,255,255,0.04)",
  },
};

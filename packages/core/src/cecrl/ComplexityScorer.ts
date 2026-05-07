/**
 * Complexity Scorer
 *
 * Estimates the CECRL level of a German text based on linguistic features:
 * - Vocabulary richness (type-token ratio)
 * - Sentence length and structure
 * - Presence of complex grammatical constructions
 * - Phonetic difficulty
 *
 * Used by the Schreiben component to estimate the level of submitted text.
 */

import type { CECRLLevel } from "../types/cecrl";
import { PhoneticEngine } from "../engine/PhoneticEngine";

/* ------------------------------------------------------------------ */
/*  Complexity Metrics                                                */
/* ------------------------------------------------------------------ */

/** Detailed complexity metrics for a German text */
export interface ComplexityMetrics {
  /** Average sentence length in words */
  readonly avgSentenceLength: number;
  /** Type-token ratio (vocabulary richness, 0-1) */
  readonly typeTokenRatio: number;
  /** Percentage of long words (>8 chars) */
  readonly longWordRatio: number;
  /** Phonetic difficulty score (0-100) */
  readonly phoneticDifficulty: number;
  /** Presence of complex structures (Konjunktiv, Passiv, etc.) */
  readonly hasComplexStructures: boolean;
  /** Estimated CECRL level */
  readonly estimatedLevel: CECRLLevel;
  /** Confidence score (0-1) */
  readonly confidence: number;
}

/* ------------------------------------------------------------------ */
/*  Complex Grammar Patterns                                          */
/* ------------------------------------------------------------------ */

/** Patterns that indicate higher CECRL levels */
const COMPLEX_PATTERNS: Readonly<Record<string, CECRLLevel>> = Object.freeze({
  // Konjunktiv II (B2+)
  "\\b(wäre|hätte|würde|könnte|müsste|sollte|dürfte)\\b": "B2",
  // Passiv (B1+)
  "\\b(wird|werden|wurde|wurden|worden)\\b": "B1",
  // Relativsätze mit Genitiv (C1+)
  "\\b(dessen|deren|derer)\\b": "C1",
  // Partizipialkonstruktionen (C1+)
  "\\b\\w+(end|enden|endem|ender|endes)\\b": "C1",
  // Nominalisierungen (C1+)
  "\\b(das|die|dem|den|des)\\s+\\w+(ung|heit|keit|schaft|tum|nis)\\b": "C1",
  // Infinitivkonstruktionen (B2+)
  "\\bum\\s+zu\\b|\\bohne\\s+zu\\b|\\banstatt\\s+zu\\b": "B2",
});

/* ------------------------------------------------------------------ */
/*  Scorer                                                            */
/* ------------------------------------------------------------------ */

export class ComplexityScorer {
  /**
   * Analyze a German text and return detailed complexity metrics.
   */
  static analyze(text: string): ComplexityMetrics {
    const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const words = text.split(/\s+/).filter((w) => w.length > 0);
    const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[.,!?;:]/g, "")));

    const avgSentenceLength = sentences.length > 0
      ? words.length / sentences.length
      : words.length;

    const typeTokenRatio = words.length > 0
      ? uniqueWords.size / words.length
      : 0;

    const longWordRatio = words.length > 0
      ? words.filter((w) => w.length > 8).length / words.length
      : 0;

    const phoneticDifficulty = PhoneticEngine.analyzeTextDifficulty(text);

    const hasComplexStructures = Object.keys(COMPLEX_PATTERNS).some((pattern) =>
      new RegExp(pattern, "i").test(text)
    );

    const estimatedLevel = ComplexityScorer.estimateLevel({
      avgSentenceLength,
      typeTokenRatio,
      longWordRatio,
      phoneticDifficulty,
      hasComplexStructures,
    });

    return {
      avgSentenceLength,
      typeTokenRatio,
      longWordRatio,
      phoneticDifficulty,
      hasComplexStructures,
      estimatedLevel,
      confidence: ComplexityScorer.computeConfidence(words.length),
    };
  }

  /**
   * Estimate the CECRL level from computed metrics.
   */
  private static estimateLevel(metrics: Omit<ComplexityMetrics, "estimatedLevel" | "confidence">): CECRLLevel {
    let score = 0;

    // Sentence length scoring
    if (metrics.avgSentenceLength < 6) score += 1;
    else if (metrics.avgSentenceLength < 10) score += 2;
    else if (metrics.avgSentenceLength < 15) score += 3;
    else if (metrics.avgSentenceLength < 20) score += 4;
    else score += 5;

    // Vocabulary richness
    if (metrics.typeTokenRatio > 0.8) score += 3;
    else if (metrics.typeTokenRatio > 0.6) score += 2;
    else score += 1;

    // Long word ratio (German compound words)
    if (metrics.longWordRatio > 0.3) score += 3;
    else if (metrics.longWordRatio > 0.15) score += 2;
    else score += 1;

    // Phonetic difficulty
    if (metrics.phoneticDifficulty > 60) score += 2;
    else if (metrics.phoneticDifficulty > 30) score += 1;

    // Complex structures
    if (metrics.hasComplexStructures) score += 3;

    // Map score to CECRL level
    if (score <= 4) return "A1";
    if (score <= 7) return "A2";
    if (score <= 10) return "B1";
    if (score <= 13) return "B2";
    if (score <= 16) return "C1";
    return "C2";
  }

  /**
   * Compute confidence based on text length.
   * Short texts yield lower confidence estimates.
   */
  private static computeConfidence(wordCount: number): number {
    if (wordCount < 10) return 0.4;
    if (wordCount < 30) return 0.6;
    if (wordCount < 100) return 0.75;
    return 0.9;
  }
}

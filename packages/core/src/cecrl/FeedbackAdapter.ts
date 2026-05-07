/**
 * Feedback Adapter
 *
 * Adapts the granularity and style of feedback to the learner's CECRL level.
 * Ensures that feedback is pedagogically appropriate:
 * - A1/A2: Simple, encouraging, minimal technical terminology
 * - B1/B2: Balanced, constructive, introduces grammar terms
 * - C1/C2: Technical, precise, uses IPA and linguistic terminology
 */

import type { CECRLLevel } from "../types/cecrl";
import type { PronunciationResult } from "../types/ai";
import type { CorrectionSuggestion } from "../types/components";

/* ------------------------------------------------------------------ */
/*  Feedback Config                                                   */
/* ------------------------------------------------------------------ */

/** Feedback configuration for a given CECRL level */
export interface FeedbackConfig {
  /** Maximum number of corrections to show at once */
  readonly maxCorrections: number;
  /** Whether to show IPA transcriptions */
  readonly showIPA: boolean;
  /** Whether to show grammar rule names */
  readonly showGrammarRules: boolean;
  /** Whether to show OSD/Goethe scores */
  readonly showScores: boolean;
  /** Whether to show phoneme-level breakdown */
  readonly showPhonemes: boolean;
  /** Tone of feedback messages */
  readonly tone: "encouraging" | "neutral" | "technical";
  /** Language for feedback (always German for content, but meta-language varies) */
  readonly feedbackStyle: "simple" | "standard" | "academic";
}

/** Feedback configs per CECRL level */
export const FEEDBACK_CONFIGS: Readonly<Record<CECRLLevel, FeedbackConfig>> = Object.freeze({
  A1: Object.freeze({
    maxCorrections: 2,
    showIPA: false,
    showGrammarRules: false,
    showScores: false,
    showPhonemes: false,
    tone: "encouraging",
    feedbackStyle: "simple",
  }),
  A2: Object.freeze({
    maxCorrections: 3,
    showIPA: false,
    showGrammarRules: false,
    showScores: false,
    showPhonemes: false,
    tone: "encouraging",
    feedbackStyle: "simple",
  }),
  B1: Object.freeze({
    maxCorrections: 4,
    showIPA: false,
    showGrammarRules: true,
    showScores: true,
    showPhonemes: true,
    tone: "neutral",
    feedbackStyle: "standard",
  }),
  B2: Object.freeze({
    maxCorrections: 5,
    showIPA: false,
    showGrammarRules: true,
    showScores: true,
    showPhonemes: true,
    tone: "neutral",
    feedbackStyle: "standard",
  }),
  C1: Object.freeze({
    maxCorrections: 8,
    showIPA: true,
    showGrammarRules: true,
    showScores: true,
    showPhonemes: true,
    tone: "technical",
    feedbackStyle: "academic",
  }),
  C2: Object.freeze({
    maxCorrections: 10,
    showIPA: true,
    showGrammarRules: true,
    showScores: true,
    showPhonemes: true,
    tone: "technical",
    feedbackStyle: "academic",
  }),
});

/* ------------------------------------------------------------------ */
/*  Adapter                                                           */
/* ------------------------------------------------------------------ */

export class FeedbackAdapter {
  /**
   * Get the feedback configuration for a given CECRL level.
   */
  static getConfig(level: CECRLLevel): FeedbackConfig {
    return FEEDBACK_CONFIGS[level];
  }

  /**
   * Filter and prioritize corrections based on CECRL level.
   * Returns only the most relevant corrections for the learner's level.
   */
  static filterCorrections(
    corrections: readonly CorrectionSuggestion[],
    level: CECRLLevel
  ): readonly CorrectionSuggestion[] {
    const config = FEEDBACK_CONFIGS[level];

    // Priority order: orthographie > grammatik > koharenz > lexik
    const priorityOrder: CorrectionSuggestion["category"][] = [
      "orthographie",
      "grammatik",
      "koharenz",
      "lexik",
    ];

    const sorted = [...corrections].sort((a, b) => {
      const aPriority = priorityOrder.indexOf(a.category);
      const bPriority = priorityOrder.indexOf(b.category);
      if (aPriority !== bPriority) return aPriority - bPriority;
      // Secondary sort: higher accuracy = more confident correction = show first
      return b.accuracy - a.accuracy;
    });

    return sorted.slice(0, config.maxCorrections);
  }

  /**
   * Generate a level-appropriate summary message for a pronunciation result.
   */
  static summarizePronunciation(
    result: PronunciationResult,
    level: CECRLLevel,
    locale: "de" | "en" | "fr" = "de"
  ): string {
    const config = FEEDBACK_CONFIGS[level];
    const score = result.overallScore;

    const messages: Record<"de" | "en" | "fr", Record<"excellent" | "good" | "fair" | "poor", string>> = {
      de: {
        excellent: config.tone === "technical"
          ? `Ausgezeichnet (${score}/100). Prosodie und Phonemgenauigkeit auf Muttersprachler-Niveau.`
          : `Sehr gut! ${score} von 100 Punkten.`,
        good: config.tone === "encouraging"
          ? `Gut gemacht! ${score} von 100. Weiter so!`
          : `Gut (${score}/100). Einige Phoneme können noch verbessert werden.`,
        fair: config.tone === "encouraging"
          ? `Guter Versuch! ${score} von 100. Üben Sie weiter!`
          : `Ausreichend (${score}/100). Konzentrieren Sie sich auf die markierten Bereiche.`,
        poor: config.tone === "encouraging"
          ? `Nicht aufgeben! ${score} von 100. Hören Sie sich das Beispiel nochmals an.`
          : `Verbesserungsbedarf (${score}/100). Systematisches Üben empfohlen.`,
      },
      en: {
        excellent: `Excellent (${score}/100). Pronunciation at native speaker level.`,
        good: `Good (${score}/100). Minor improvements possible.`,
        fair: `Fair (${score}/100). Focus on the highlighted phonemes.`,
        poor: `Needs work (${score}/100). Listen to the example and try again.`,
      },
      fr: {
        excellent: `Excellent (${score}/100). Prononciation au niveau d'un locuteur natif.`,
        good: `Bien (${score}/100). Quelques améliorations possibles.`,
        fair: `Passable (${score}/100). Concentrez-vous sur les phonèmes marqués.`,
        poor: `À améliorer (${score}/100). Écoutez l'exemple et réessayez.`,
      },
    };

    const tier: "excellent" | "good" | "fair" | "poor" =
      score >= 90 ? "excellent" : score >= 75 ? "good" : score >= 50 ? "fair" : "poor";

    return messages[locale][tier];
  }
}

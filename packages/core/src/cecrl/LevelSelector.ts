/**
 * Level Selector
 *
 * Dynamic CECRL level selection and progression logic.
 * Determines the appropriate level for content, adapts difficulty
 * based on performance, and provides level transition recommendations.
 */

import type { CECRLLevel } from "../types/cecrl";
import { CECRL_LEVELS } from "../types/cecrl";

/* ------------------------------------------------------------------ */
/*  Level Ordering                                                    */
/* ------------------------------------------------------------------ */

/** Ordered array of CECRL levels from lowest to highest */
export const LEVEL_ORDER: readonly CECRLLevel[] = Object.freeze([
  "A1", "A2", "B1", "B2", "C1", "C2",
]);

/* ------------------------------------------------------------------ */
/*  Performance Tracking                                              */
/* ------------------------------------------------------------------ */

/** Performance snapshot for level progression decisions */
export interface LevelPerformanceSnapshot {
  /** Current CECRL level */
  readonly level: CECRLLevel;
  /** Average pronunciation score over recent sessions (0-100) */
  readonly avgPronunciationScore: number;
  /** Average writing score over recent sessions (0-100) */
  readonly avgWritingScore: number;
  /** Number of sessions at this level */
  readonly sessionCount: number;
  /** Consecutive sessions above the promotion threshold */
  readonly consecutiveHighScores: number;
}

/** Level transition recommendation */
export interface LevelTransitionRecommendation {
  /** Whether a level change is recommended */
  readonly shouldTransition: boolean;
  /** Direction of the recommended transition */
  readonly direction: "promote" | "demote" | "stay";
  /** The recommended target level */
  readonly targetLevel: CECRLLevel;
  /** Human-readable reason for the recommendation */
  readonly reasonDe: string;
  readonly reasonEn: string;
}

/* ------------------------------------------------------------------ */
/*  Thresholds                                                        */
/* ------------------------------------------------------------------ */

/** Score thresholds for level promotion */
const PROMOTION_THRESHOLD = 85;
/** Score thresholds for level demotion */
const DEMOTION_THRESHOLD = 50;
/** Minimum sessions before a promotion is recommended */
const MIN_SESSIONS_FOR_PROMOTION = 5;
/** Consecutive high scores required for promotion */
const CONSECUTIVE_HIGH_SCORES_REQUIRED = 3;

/* ------------------------------------------------------------------ */
/*  Selector                                                          */
/* ------------------------------------------------------------------ */

export class LevelSelector {
  /**
   * Get the numeric index of a CECRL level (0 = A1, 5 = C2).
   */
  static getLevelIndex(level: CECRLLevel): number {
    return LEVEL_ORDER.indexOf(level);
  }

  /**
   * Get the level above the given level, or the same level if already at C2.
   */
  static getNextLevel(level: CECRLLevel): CECRLLevel {
    const idx = LevelSelector.getLevelIndex(level);
    return LEVEL_ORDER[Math.min(idx + 1, LEVEL_ORDER.length - 1)]!;
  }

  /**
   * Get the level below the given level, or the same level if already at A1.
   */
  static getPreviousLevel(level: CECRLLevel): CECRLLevel {
    const idx = LevelSelector.getLevelIndex(level);
    return LEVEL_ORDER[Math.max(idx - 1, 0)]!;
  }

  /**
   * Check whether level A is higher than level B.
   */
  static isHigherThan(a: CECRLLevel, b: CECRLLevel): boolean {
    return LevelSelector.getLevelIndex(a) > LevelSelector.getLevelIndex(b);
  }

  /**
   * Analyze a performance snapshot and recommend a level transition.
   */
  static recommendTransition(
    snapshot: LevelPerformanceSnapshot
  ): LevelTransitionRecommendation {
    const avgScore = (snapshot.avgPronunciationScore + snapshot.avgWritingScore) / 2;
    const currentLevel = snapshot.level;

    // Promotion check
    if (
      avgScore >= PROMOTION_THRESHOLD &&
      snapshot.sessionCount >= MIN_SESSIONS_FOR_PROMOTION &&
      snapshot.consecutiveHighScores >= CONSECUTIVE_HIGH_SCORES_REQUIRED &&
      currentLevel !== "C2"
    ) {
      const targetLevel = LevelSelector.getNextLevel(currentLevel);
      return {
        shouldTransition: true,
        direction: "promote",
        targetLevel,
        reasonDe: `Ihre Leistung (Ø ${Math.round(avgScore)}/100) rechtfertigt den Aufstieg zu ${targetLevel}.`,
        reasonEn: `Your performance (avg ${Math.round(avgScore)}/100) justifies advancing to ${targetLevel}.`,
      };
    }

    // Demotion check
    if (avgScore < DEMOTION_THRESHOLD && snapshot.sessionCount >= 3 && currentLevel !== "A1") {
      const targetLevel = LevelSelector.getPreviousLevel(currentLevel);
      return {
        shouldTransition: true,
        direction: "demote",
        targetLevel,
        reasonDe: `Die Übungen auf ${currentLevel}-Niveau scheinen zu schwierig. Wir empfehlen ${targetLevel}.`,
        reasonEn: `${currentLevel} exercises seem too challenging. We recommend ${targetLevel}.`,
      };
    }

    return {
      shouldTransition: false,
      direction: "stay",
      targetLevel: currentLevel,
      reasonDe: `Weiter auf ${currentLevel}-Niveau üben.`,
      reasonEn: `Continue practicing at ${currentLevel} level.`,
    };
  }

  /**
   * Get all levels between two CECRL levels (inclusive).
   */
  static getLevelRange(from: CECRLLevel, to: CECRLLevel): readonly CECRLLevel[] {
    const fromIdx = LevelSelector.getLevelIndex(from);
    const toIdx = LevelSelector.getLevelIndex(to);
    const [start, end] = fromIdx <= toIdx ? [fromIdx, toIdx] : [toIdx, fromIdx];
    return LEVEL_ORDER.slice(start, end + 1);
  }

  /**
   * Get the CECRL level metadata.
   */
  static getMeta(level: CECRLLevel) {
    return CECRL_LEVELS[level];
  }
}

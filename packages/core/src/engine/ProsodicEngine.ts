/**
 * Prosodic Engine
 *
 * Manages speech rate, rhythm, and prosodic complexity based on CECRL level.
 * This engine ensures that audio playback and TTS synthesis are pedagogically
 * appropriate for the learner's proficiency level.
 *
 * Standards: OSD (Österreichisches Sprachdiplom), Goethe-Institut, TestDaF.
 */

import type { CECRLLevel } from "../types/cecrl";
import type { PlaybackSpeed } from "../types/components";

/* ------------------------------------------------------------------ */
/*  Prosodic Profile                                                  */
/* ------------------------------------------------------------------ */

/** Prosodic parameters for a given CECRL level */
export interface ProsodicProfile {
  /** Recommended default playback speed */
  readonly defaultSpeed: PlaybackSpeed;
  /** Minimum allowed speed (prevents too-slow playback) */
  readonly minSpeed: PlaybackSpeed;
  /** Maximum allowed speed (prevents overwhelming beginners) */
  readonly maxSpeed: PlaybackSpeed;
  /** Available speed presets for the UI */
  readonly availableSpeeds: readonly PlaybackSpeed[];
  /** Whether prosody control (intonation/stress) is enabled */
  readonly prosodyControlEnabled: boolean;
  /** Pause duration between sentences in milliseconds */
  readonly interSentencePauseMs: number;
  /** Pause duration between dialog turns in milliseconds */
  readonly interTurnPauseMs: number;
  /** Whether to highlight words during playback */
  readonly wordHighlightEnabled: boolean;
  /** Feedback verbosity: how detailed the pronunciation feedback should be */
  readonly feedbackVerbosity: "minimal" | "standard" | "detailed" | "expert";
}

/* ------------------------------------------------------------------ */
/*  Level Profiles                                                    */
/* ------------------------------------------------------------------ */

/**
 * Prosodic profiles for each CECRL level.
 * Immutable — these are the pedagogical constants of the SDK.
 */
export const PROSODIC_PROFILES: Readonly<Record<CECRLLevel, ProsodicProfile>> = {
  A1: {
    defaultSpeed: 0.7,
    minSpeed: 0.5,
    maxSpeed: 1.0,
    availableSpeeds: [0.5, 0.6, 0.7, 0.8, 1.0] as const,
    prosodyControlEnabled: false,
    interSentencePauseMs: 1500,
    interTurnPauseMs: 2000,
    wordHighlightEnabled: true,
    feedbackVerbosity: "minimal",
  },
  A2: {
    defaultSpeed: 0.8,
    minSpeed: 0.6,
    maxSpeed: 1.0,
    availableSpeeds: [0.6, 0.7, 0.8, 0.9, 1.0] as const,
    prosodyControlEnabled: false,
    interSentencePauseMs: 1200,
    interTurnPauseMs: 1800,
    wordHighlightEnabled: true,
    feedbackVerbosity: "minimal",
  },
  B1: {
    defaultSpeed: 0.9,
    minSpeed: 0.7,
    maxSpeed: 1.2,
    availableSpeeds: [0.7, 0.8, 0.9, 1.0, 1.1, 1.2] as const,
    prosodyControlEnabled: true,
    interSentencePauseMs: 800,
    interTurnPauseMs: 1200,
    wordHighlightEnabled: true,
    feedbackVerbosity: "standard",
  },
  B2: {
    defaultSpeed: 1.0,
    minSpeed: 0.8,
    maxSpeed: 1.5,
    availableSpeeds: [0.8, 0.9, 1.0, 1.1, 1.2, 1.5] as const,
    prosodyControlEnabled: true,
    interSentencePauseMs: 600,
    interTurnPauseMs: 1000,
    wordHighlightEnabled: false,
    feedbackVerbosity: "standard",
  },
  C1: {
    defaultSpeed: 1.0,
    minSpeed: 0.9,
    maxSpeed: 2.0,
    availableSpeeds: [0.9, 1.0, 1.1, 1.2, 1.5, 2.0] as const,
    prosodyControlEnabled: true,
    interSentencePauseMs: 400,
    interTurnPauseMs: 700,
    wordHighlightEnabled: false,
    feedbackVerbosity: "detailed",
  },
  C2: {
    defaultSpeed: 1.0,
    minSpeed: 1.0,
    maxSpeed: 2.0,
    availableSpeeds: [1.0, 1.1, 1.2, 1.5, 2.0] as const,
    prosodyControlEnabled: true,
    interSentencePauseMs: 300,
    interTurnPauseMs: 500,
    wordHighlightEnabled: false,
    feedbackVerbosity: "expert",
  },
};

/* ------------------------------------------------------------------ */
/*  Engine                                                            */
/* ------------------------------------------------------------------ */

export class ProsodicEngine {
  /**
   * Get the prosodic profile for a given CECRL level.
   */
  static getProfile(level: CECRLLevel): ProsodicProfile {
    return PROSODIC_PROFILES[level];
  }

  /**
   * Clamp a requested speed to the allowed range for a given level.
   * Prevents pedagogically inappropriate speeds.
   */
  static clampSpeed(speed: number, level: CECRLLevel): PlaybackSpeed {
    const profile = PROSODIC_PROFILES[level];
    const clamped = Math.min(Math.max(speed, profile.minSpeed), profile.maxSpeed);
    // Snap to nearest available speed
    return profile.availableSpeeds.reduce((prev, curr) =>
      Math.abs(curr - clamped) < Math.abs(prev - clamped) ? curr : prev
    ) as PlaybackSpeed;
  }

  /**
   * Compute the effective TTS speed for a given level and user preference.
   * Applies a pedagogical multiplier to ensure appropriate pacing.
   */
  static computeEffectiveSpeed(requestedSpeed: PlaybackSpeed, level: CECRLLevel): number {
    const profile = PROSODIC_PROFILES[level];
    // If the requested speed exceeds the level's max, cap it
    return Math.min(requestedSpeed, profile.maxSpeed);
  }

  /**
   * Determine whether prosody control should be shown for a given level.
   */
  static isProsodyControlAvailable(level: CECRLLevel): boolean {
    return PROSODIC_PROFILES[level].prosodyControlEnabled;
  }

  /**
   * Get the inter-sentence pause duration for a given level.
   * Used when playing multi-sentence or dialog content.
   */
  static getInterSentencePause(level: CECRLLevel): number {
    return PROSODIC_PROFILES[level].interSentencePauseMs;
  }

  /**
   * Get the inter-turn pause duration for dialog playback.
   */
  static getInterTurnPause(level: CECRLLevel): number {
    return PROSODIC_PROFILES[level].interTurnPauseMs;
  }

  /**
   * Split a German text into sentences, respecting abbreviations.
   * Handles common German abbreviations (z.B., d.h., u.a., etc.)
   */
  static splitIntoSentences(text: string): readonly string[] {
    // Protect common German abbreviations from being split
    const protected_ = text
      .replace(/\bz\.B\./g, "z__B__")
      .replace(/\bd\.h\./g, "d__h__")
      .replace(/\bu\.a\./g, "u__a__")
      .replace(/\bca\./g, "ca__")
      .replace(/\bDr\./g, "Dr__")
      .replace(/\bProf\./g, "Prof__")
      .replace(/\bSt\./g, "St__")
      .replace(/\bMr\./g, "Mr__")
      .replace(/\bMrs\./g, "Mrs__");

    const sentences = protected_
      .split(/(?<=[.!?])\s+/)
      .map((s) =>
        s
          .replace(/z__B__/g, "z.B.")
          .replace(/d__h__/g, "d.h.")
          .replace(/u__a__/g, "u.a.")
          .replace(/ca__/g, "ca.")
          .replace(/Dr__/g, "Dr.")
          .replace(/Prof__/g, "Prof.")
          .replace(/St__/g, "St.")
          .replace(/Mr__/g, "Mr.")
          .replace(/Mrs__/g, "Mrs.")
          .trim()
      )
      .filter((s) => s.length > 0);

    return sentences;
  }
}

/**
 * TextCorrectionAdapter Interface
 *
 * The canonical contract every text correction / grammar analysis provider
 * must implement. Covers Schreiben (writing) and Lesen (reading) components.
 *
 * Implementing a new correction provider = implementing this interface.
 * Switching providers = swapping the implementation in registry.ts.
 */

import type { LLMProvider } from "../../types/ai";
import type { CECRLLevel } from "../../types/cecrl";
import type { CorrectionSuggestion, SchreibenScores, VocabularyEntry, ComprehensionQuestion } from "../../types/components";

/* ------------------------------------------------------------------ */
/*  Correction Options                                                */
/* ------------------------------------------------------------------ */

/** Options for text correction analysis */
export interface TextCorrectionOptions {
  /** The German text to analyze */
  readonly text: string;
  /** CECRL level — determines feedback granularity and vocabulary */
  readonly level: CECRLLevel;
  /** Whether to include OSD/Goethe scoring */
  readonly includeScores?: boolean;
  /** Whether to include vocabulary suggestions */
  readonly includeVocabulary?: boolean;
  /** Language for feedback text */
  readonly feedbackLocale?: "de" | "en" | "fr";
}

/** Options for vocabulary lookup */
export interface VocabularyLookupOptions {
  /** The German word or phrase to look up */
  readonly word: string;
  /** Surrounding sentence for context */
  readonly context?: string;
  /** CECRL level — influences explanation complexity */
  readonly level: CECRLLevel;
  /** Languages to include in the response */
  readonly targetLocales?: ReadonlyArray<"en" | "fr" | "es">;
}

/** Options for comprehension question generation */
export interface ComprehensionQuestionOptions {
  /** The German text to generate questions from */
  readonly text: string;
  /** CECRL level — determines question complexity */
  readonly level: CECRLLevel;
  /** Number of questions to generate */
  readonly count?: number;
  /** Preferred question types */
  readonly types?: ReadonlyArray<"open" | "multiple-choice" | "true-false">;
}

/* ------------------------------------------------------------------ */
/*  Correction Result                                                 */
/* ------------------------------------------------------------------ */

/** Complete result from a text correction analysis */
export interface TextCorrectionResult {
  /** List of correction suggestions */
  readonly corrections: readonly CorrectionSuggestion[];
  /** OSD/Goethe scores (if requested) */
  readonly scores?: SchreibenScores;
  /** Corrected version of the full text */
  readonly correctedText?: string;
  /** Overall feedback in the requested locale */
  readonly feedback?: string;
  /** Estimated CECRL level of the submitted text */
  readonly estimatedLevel?: CECRLLevel;
}

/* ------------------------------------------------------------------ */
/*  Adapter Contract                                                  */
/* ------------------------------------------------------------------ */

export interface TextCorrectionAdapter {
  /** Identifies the underlying provider */
  readonly provider: LLMProvider | "mock";

  /**
   * Analyze a German text and return correction suggestions.
   * Must respect the CECRL level for feedback granularity.
   */
  correctText(options: TextCorrectionOptions): Promise<TextCorrectionResult>;

  /**
   * Look up vocabulary for a German word or phrase.
   * Returns null if the word is not found.
   */
  lookupVocabulary(options: VocabularyLookupOptions): Promise<VocabularyEntry | null>;

  /**
   * Generate comprehension questions from a German text.
   * Returns an empty array if the provider does not support this.
   */
  generateQuestions(options: ComprehensionQuestionOptions): Promise<readonly ComprehensionQuestion[]>;

  /**
   * Check whether the adapter is ready to accept requests.
   */
  isReady(): Promise<boolean>;

  /**
   * Gracefully dispose of any resources held by the adapter.
   */
  dispose?(): void;
}

/* ------------------------------------------------------------------ */
/*  Typed Error                                                       */
/* ------------------------------------------------------------------ */

export type CorrectionErrorCode =
  | "API_KEY_MISSING"
  | "API_KEY_INVALID"
  | "RATE_LIMIT_EXCEEDED"
  | "TEXT_TOO_LONG"
  | "NETWORK_ERROR"
  | "PROVIDER_UNAVAILABLE"
  | "UNKNOWN";

export class CorrectionError extends Error {
  readonly code: CorrectionErrorCode;
  readonly provider: string;
  readonly retryable: boolean;

  constructor(
    message: string,
    code: CorrectionErrorCode,
    provider: string,
    retryable = false
  ) {
    super(message);
    this.name = "CorrectionError";
    this.code = code;
    this.provider = provider;
    this.retryable = retryable;
  }
}

/**
 * Phonetic Engine
 *
 * German-specific phonetic analysis utilities.
 * Handles Umlauts, special characters, consonant clusters,
 * and phoneme-level feedback generation.
 *
 * This engine is used by the Sprechen component to provide
 * accurate, pedagogically grounded pronunciation feedback.
 */

import type { CECRLLevel } from "../types/cecrl";
import type { PhonemeAnalysis, PronunciationResult } from "../types/ai";

/* ------------------------------------------------------------------ */
/*  German Phoneme Patterns                                           */
/* ------------------------------------------------------------------ */

/** German phoneme patterns with their IPA representations */
export interface GermanPhoneme {
  /** The grapheme (written form) */
  readonly grapheme: string;
  /** IPA transcription */
  readonly ipa: string;
  /** Common difficulty for non-native speakers */
  readonly difficulty: "easy" | "medium" | "hard";
  /** Tip for pronunciation */
  readonly tipDe: string;
  readonly tipEn: string;
}

/** Curated German phoneme reference table */
export const GERMAN_PHONEMES: readonly GermanPhoneme[] = Object.freeze([
  { grapheme: "ä", ipa: "ɛ", difficulty: "medium", tipDe: "Wie 'e' in 'Bett', aber offener.", tipEn: "Like 'e' in 'bed', but more open." },
  { grapheme: "ö", ipa: "ø", difficulty: "hard", tipDe: "Lippen wie für 'o', Zunge wie für 'e'.", tipEn: "Round lips as for 'o', tongue position as for 'e'." },
  { grapheme: "ü", ipa: "y", difficulty: "hard", tipDe: "Lippen wie für 'u', Zunge wie für 'i'.", tipEn: "Round lips as for 'u', tongue position as for 'i'." },
  { grapheme: "ch", ipa: "x / ç", difficulty: "hard", tipDe: "Nach a/o/u: hinten im Rachen. Nach e/i: vorne, wie ein Hauch.", tipEn: "After a/o/u: back of throat. After e/i: front, like a soft hiss." },
  { grapheme: "r", ipa: "ʁ", difficulty: "hard", tipDe: "Uvulares R: im hinteren Rachen gerollt.", tipEn: "Uvular R: rolled at the back of the throat." },
  { grapheme: "ei", ipa: "aɪ", difficulty: "easy", tipDe: "Wie 'ai' in 'Mai'.", tipEn: "Like 'eye' in English." },
  { grapheme: "ie", ipa: "iː", difficulty: "easy", tipDe: "Langes 'i', wie in 'Tier'.", tipEn: "Long 'ee' sound, as in 'see'." },
  { grapheme: "eu/äu", ipa: "ɔʏ", difficulty: "medium", tipDe: "Wie 'oi' in 'Oi!'.", tipEn: "Similar to 'oy' in 'boy'." },
  { grapheme: "au", ipa: "aʊ", difficulty: "easy", tipDe: "Wie 'ow' in 'now'.", tipEn: "Like 'ow' in 'now'." },
  { grapheme: "ß", ipa: "s", difficulty: "easy", tipDe: "Immer stimmlos, wie 'ss'.", tipEn: "Always voiceless, like 'ss'." },
  { grapheme: "sp/st", ipa: "ʃp / ʃt", difficulty: "medium", tipDe: "Am Wortanfang: 'sch' + p/t.", tipEn: "At word start: pronounced 'shp' / 'sht'." },
  { grapheme: "w", ipa: "v", difficulty: "medium", tipDe: "Wie das englische 'v'.", tipEn: "Like English 'v', not 'w'." },
  { grapheme: "v", ipa: "f / v", difficulty: "medium", tipDe: "In deutschen Wörtern: 'f'. In Fremdwörtern: 'w'.", tipEn: "In native words: 'f'. In loanwords: 'v'." },
  { grapheme: "z", ipa: "ts", difficulty: "medium", tipDe: "Immer 'ts', wie in 'Pizza'.", tipEn: "Always 'ts', like in 'pizza'." },
  { grapheme: "ng", ipa: "ŋ", difficulty: "easy", tipDe: "Wie 'ng' in 'sing', kein 'g' am Ende.", tipEn: "Like 'ng' in 'sing', no hard 'g'." },
]);

/* ------------------------------------------------------------------ */
/*  Phonetic Analysis                                                 */
/* ------------------------------------------------------------------ */

/** Result of a phonetic analysis of a German word */
export interface WordPhoneticAnalysis {
  readonly word: string;
  readonly ipa: string;
  readonly phonemes: readonly GermanPhoneme[];
  readonly difficultyScore: number; // 0-100, higher = harder
}

/* ------------------------------------------------------------------ */
/*  Engine                                                            */
/* ------------------------------------------------------------------ */

export class PhoneticEngine {
  /**
   * Analyze the phonetic difficulty of a German text.
   * Returns a score from 0 (trivial) to 100 (very difficult).
   */
  static analyzeTextDifficulty(text: string): number {
    const words = text.toLowerCase().split(/\s+/);
    let totalScore = 0;

    for (const word of words) {
      totalScore += PhoneticEngine.analyzeWordDifficulty(word);
    }

    return Math.min(Math.round(totalScore / words.length), 100);
  }

  /**
   * Analyze the phonetic difficulty of a single German word.
   */
  static analyzeWordDifficulty(word: string): number {
    let score = 0;
    const lower = word.toLowerCase();

    for (const phoneme of GERMAN_PHONEMES) {
      if (lower.includes(phoneme.grapheme)) {
        score += phoneme.difficulty === "hard" ? 30 : phoneme.difficulty === "medium" ? 15 : 5;
      }
    }

    // Bonus difficulty for long words (German compound words)
    if (word.length > 12) score += 20;
    if (word.length > 20) score += 30;

    return Math.min(score, 100);
  }

  /**
   * Get phoneme tips for a given text, filtered by CECRL level.
   * Higher levels receive more technical IPA-based feedback.
   */
  static getPhonemeHints(
    text: string,
    level: CECRLLevel
  ): readonly GermanPhoneme[] {
    const lower = text.toLowerCase();
    const found = GERMAN_PHONEMES.filter((p) => lower.includes(p.grapheme));

    // Filter by difficulty based on level
    const levelDifficultyFilter: Record<CECRLLevel, readonly GermanPhoneme["difficulty"][]> = {
      A1: ["easy"],
      A2: ["easy", "medium"],
      B1: ["easy", "medium"],
      B2: ["easy", "medium", "hard"],
      C1: ["easy", "medium", "hard"],
      C2: ["easy", "medium", "hard"],
    };

    return found.filter((p) => levelDifficultyFilter[level].includes(p.difficulty));
  }

  /**
   * Generate a pronunciation feedback message in German based on phoneme scores.
   * Adapts verbosity to the CECRL level.
   */
  static generateFeedback(
    result: PronunciationResult,
    level: CECRLLevel
  ): string {
    const score = result.overallScore;

    if (score >= 90) {
      return level === "C2" || level === "C1"
        ? "Ausgezeichnete Aussprache. Prosodie und Intonation entsprechen dem Muttersprachler-Niveau."
        : "Sehr gut! Ihre Aussprache ist klar und verständlich.";
    }

    if (score >= 75) {
      const weakPhonemes = result.phonemes
        .filter((p) => p.quality === "fair" || p.quality === "poor")
        .map((p) => `"${p.phoneme}"`)
        .slice(0, 3)
        .join(", ");

      return weakPhonemes
        ? `Gute Aussprache! Achten Sie besonders auf: ${weakPhonemes}.`
        : "Gute Aussprache! Weiter so.";
    }

    if (score >= 50) {
      return level === "A1" || level === "A2"
        ? "Üben Sie weiter! Sprechen Sie langsam und deutlich."
        : "Solide Basis. Konzentrieren Sie sich auf die markierten Phoneme.";
    }

    return "Noch etwas Übung nötig. Hören Sie sich das Beispiel an und wiederholen Sie.";
  }

  /**
   * Normalize German text for phonetic processing.
   * Expands abbreviations and normalizes special characters.
   */
  static normalizeText(text: string): string {
    return text
      .replace(/ß/g, "ss")
      .replace(/Ä/g, "Ae")
      .replace(/Ö/g, "Oe")
      .replace(/Ü/g, "Ue")
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .trim();
  }

  /**
   * Check whether a text contains phonetically challenging patterns
   * that warrant a warning for a given CECRL level.
   */
  static hasChallengingPatterns(text: string, level: CECRLLevel): boolean {
    const difficulty = PhoneticEngine.analyzeTextDifficulty(text);
    const thresholds: Record<CECRLLevel, number> = {
      A1: 20, A2: 30, B1: 45, B2: 60, C1: 75, C2: 90,
    };
    return difficulty > thresholds[level];
  }
}

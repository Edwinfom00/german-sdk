/**
 * GermanAIEngine
 *
 * The central orchestrator for all AI capabilities in the German SDK.
 * Composes TTS, STT, and text correction adapters into a unified interface.
 *
 * This class is the primary entry point for UI components.
 * It is constructed via the provider registry — never directly.
 *
 * @example
 * ```ts
 * import { GermanAIEngine } from "@edwinfom/german-core";
 *
 * // Full mock mode (no API keys required)
 * const engine = GermanAIEngine.create();
 *
 * // Production mode with ElevenLabs + OpenAI
 * const engine = GermanAIEngine.create({
 *   tts: { provider: "elevenlabs", apiKey: "...", model: "eleven_multilingual_v2", enabled: true },
 *   llm: { provider: "openai", apiKey: "...", model: "gpt-4o", enabled: true },
 * });
 * ```
 */

import type { PronunciationResult, PhonemeAnalysis } from "../types/ai";
import type { CECRLLevel } from "../types/cecrl";
import type { SDKProviderConfig } from "../types/providers";
import type { SpeechSynthesisAdapter } from "./interfaces/SpeechSynthesisAdapter";
import type { SpeechToTextAdapter } from "./interfaces/SpeechToTextAdapter";
import type { TextCorrectionAdapter } from "./interfaces/TextCorrectionAdapter";
import { resolveAdapters } from "./registry";
import { ProsodicEngine } from "../engine/ProsodicEngine";
import { PhoneticEngine } from "../engine/PhoneticEngine";
import { FeedbackAdapter } from "../cecrl/FeedbackAdapter";

export interface GermanAIConfig {
  /** @deprecated Use SDKProviderConfig via GermanAIEngine.create() */
  ttsProvider?: SpeechSynthesisAdapter;
  /** @deprecated Use SDKProviderConfig via GermanAIEngine.create() */
  sttProvider?: SpeechToTextAdapter;
  /** @deprecated Use SDKProviderConfig via GermanAIEngine.create() */
  llmProvider?: TextCorrectionAdapter;
}

export class GermanAIEngine {
  /** The resolved TTS adapter */
  public readonly tts: SpeechSynthesisAdapter;
  /** The resolved STT adapter */
  public readonly stt: SpeechToTextAdapter;
  /** The resolved text correction adapter */
  public readonly correction: TextCorrectionAdapter;

  private constructor(
    tts: SpeechSynthesisAdapter,
    stt: SpeechToTextAdapter,
    correction: TextCorrectionAdapter
  ) {
    this.tts = tts;
    this.stt = stt;
    this.correction = correction;
  }

  /**
   * Create a GermanAIEngine from a provider config.
   * Falls back to smart mocks for any unconfigured provider.
   *
   * @param config - Optional provider configuration. Omit for full mock mode.
   */
  static create(config?: SDKProviderConfig): GermanAIEngine {
    const { tts, stt, correction } = resolveAdapters(config);
    return new GermanAIEngine(tts, stt, correction);
  }

  /**
   * Assess pronunciation by comparing a recording against a target text.
   *
   * If a specialized pronunciation API is configured, it will be used.
   * Otherwise, falls back to a high-quality mock assessment that uses
   * the target text and CECRL level to generate realistic scores.
   *
   * @param targetText - The German text the user was asked to pronounce
   * @param level - The learner's CECRL level (influences feedback granularity)
   * @param audioBlob - Optional audio recording (used by server-side adapters)
   */
  async assessPronunciation(
    targetText: string,
    level: CECRLLevel,
    audioBlob?: Blob
  ): Promise<PronunciationResult> {
    // If the STT adapter supports blob transcription, use it for real assessment
    if (audioBlob && this.stt.transcribeBlob) {
      const transcript = await this.stt.transcribeBlob(audioBlob, "de-DE");
      if (transcript) {
        return this.buildPronunciationResult(targetText, transcript.transcript, level);
      }
    }

    // Fallback: generate a mock assessment based on text analysis
    return this.generateMockAssessment(targetText, level);
  }

  /**
   * Check whether all configured providers are ready.
   * Returns a map of provider readiness states.
   */
  async checkReadiness(): Promise<Readonly<Record<"tts" | "stt" | "correction", boolean>>> {
    const [ttsReady, sttReady, correctionReady] = await Promise.all([
      this.tts.isReady(),
      this.stt.isReady(),
      this.correction.isReady(),
    ]);

    return Object.freeze({ tts: ttsReady, stt: sttReady, correction: correctionReady });
  }

  /**
   * Gracefully dispose of all adapter resources.
   */
  dispose(): void {
    this.tts.dispose?.();
    this.stt.dispose?.();
    this.correction.dispose?.();
  }

  /* ---------------------------------------------------------------- */
  /*  Private Helpers                                                 */
  /* ---------------------------------------------------------------- */

  /**
   * Build a pronunciation result by comparing the target text with
   * the actual transcript from STT.
   */
  private buildPronunciationResult(
    targetText: string,
    actualTranscript: string,
    level: CECRLLevel
  ): PronunciationResult {
    const targetWords = targetText.toLowerCase().replace(/[.,!?]/g, "").split(/\s+/);
    const actualWords = actualTranscript.toLowerCase().replace(/[.,!?]/g, "").split(/\s+/);

    let matchCount = 0;
    const phonemes: PhonemeAnalysis[] = [];

    for (const word of targetWords) {
      const matched = actualWords.includes(word);
      if (matched) matchCount++;

      const parts = word.match(/.{1,2}/g) ?? [word];
      for (const part of parts) {
        const accuracy = matched ? 90 + Math.random() * 10 : 40 + Math.random() * 20;
        phonemes.push({
          phoneme: part,
          accuracy: Math.round(accuracy),
          quality: accuracy >= 85 ? "excellent" : accuracy >= 70 ? "good" : accuracy >= 55 ? "fair" : "poor",
        });
      }
    }

    const accuracyScore = Math.round((matchCount / targetWords.length) * 100);
    const overallScore = Math.round(accuracyScore * 0.7 + 85 * 0.3); // Blend with fluency estimate

    const result: PronunciationResult = {
      overallScore,
      accuracyScore,
      fluencyScore: Math.min(overallScore + 5, 100),
      completenessScore: Math.round((actualWords.length / targetWords.length) * 100),
      phonemes,
      feedbackDe: FeedbackAdapter.summarizePronunciation({ overallScore, accuracyScore, fluencyScore: overallScore, completenessScore: 100, phonemes, feedbackDe: "" }, level, "de"),
    };

    return result;
  }

  /**
   * Generate a mock pronunciation assessment for development/playground.
   * Uses phonetic analysis to produce realistic, level-appropriate scores.
   */
  private generateMockAssessment(
    targetText: string,
    level: CECRLLevel
  ): Promise<PronunciationResult> {
    return new Promise((resolve) => {
      // Simulate realistic API latency
      const latency = 600 + targetText.length * 2;

      setTimeout(() => {
        const words = targetText.replace(/[.,!?]/g, "").split(/\s+/).filter(Boolean);
        const phonemes: PhonemeAnalysis[] = [];

        // Use phonetic engine to determine difficulty
        const difficulty = PhoneticEngine.analyzeTextDifficulty(targetText);
        const baseAccuracy = Math.max(60, 95 - difficulty * 0.3);

        for (const word of words) {
          const parts = word.match(/.{1,2}/g) ?? [word];
          for (const part of parts) {
            const variance = (Math.random() - 0.5) * 30;
            const accuracy = Math.min(100, Math.max(0, Math.round(baseAccuracy + variance)));
            phonemes.push({
              phoneme: part,
              accuracy,
              quality:
                accuracy >= 85 ? "excellent"
                : accuracy >= 70 ? "good"
                : accuracy >= 55 ? "fair"
                : "poor",
            });
          }
        }

        const avgAccuracy = phonemes.reduce((sum, p) => sum + p.accuracy, 0) / phonemes.length;
        const overallScore = Math.round(avgAccuracy);

        const result: PronunciationResult = {
          overallScore,
          accuracyScore: Math.round(avgAccuracy),
          fluencyScore: Math.min(overallScore + 5, 100),
          completenessScore: 100,
          prosodyScore: ProsodicEngine.isProsodyControlAvailable(level) ? Math.round(avgAccuracy - 5) : undefined,
          phonemes,
          feedbackDe: PhoneticEngine.generateFeedback({ overallScore, accuracyScore: Math.round(avgAccuracy), fluencyScore: overallScore, completenessScore: 100, phonemes, feedbackDe: "" }, level),
        };

        resolve(result);
      }, latency);
    });
  }
}

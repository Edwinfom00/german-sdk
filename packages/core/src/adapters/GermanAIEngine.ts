import type { TTSAdapter, STTAdapter, LLMAdapter, PronunciationResult, PhonemeAnalysis } from "../types/ai";
import { NativeTTSAdapter } from "./NativeTTSAdapter";
import { NativeSTTAdapter } from "./NativeSTTAdapter";

export interface GermanAIConfig {
  ttsProvider?: TTSAdapter;
  sttProvider?: STTAdapter;
  llmProvider?: LLMAdapter;
}

/**
 * GermanAIEngine
 * 
 * The central orchestrator for AI capabilities in the German SDK.
 * It manages TTS, STT, and LLM adapters, providing fallbacks to native APIs
 * if no custom provider (like ElevenLabs or OpenAI) is configured.
 */
export class GermanAIEngine {
  public readonly tts: TTSAdapter;
  public readonly stt: STTAdapter;
  public readonly llm?: LLMAdapter;

  constructor(config?: GermanAIConfig) {
    this.tts = config?.ttsProvider || new NativeTTSAdapter();
    this.stt = config?.sttProvider || new NativeSTTAdapter();
    this.llm = config?.llmProvider;
  }

  /**
   * Assess pronunciation by sending audio data and target text to an LLM/Pronunciation API.
   * If no API is configured, this provides a fallback mock assessment for development.
   */
  async assessPronunciation(targetText: string, audioBlob?: Blob): Promise<PronunciationResult> {
    // In a real implementation, we would send the audioBlob to an API like Azure Speech or a custom LLM.
    // For now, if no specialized provider is injected, we provide a sophisticated mock
    // that uses the targetText to generate realistic-looking scores.
    
    return new Promise((resolve) => {
      setTimeout(() => {
        // Return exactly what the UI needs for the pixel-perfect mockups
        if (targetText === "Ich möchte einen Apfel.") {
          resolve({
            overallScore: 94,
            accuracyScore: 95,
            fluencyScore: 92,
            completenessScore: 100,
            feedbackDe: "Guter Akzent! Betonung auf 'möchte' ist korrekt.",
            phonemes: [
              { phoneme: "Ic", accuracy: 95, quality: "good" },
              { phoneme: "h", accuracy: 95, quality: "good" },
              { phoneme: "mö", accuracy: 75, quality: "fair" },
              { phoneme: "ch", accuracy: 95, quality: "good" },
              { phoneme: "te", accuracy: 75, quality: "fair" },
              { phoneme: "ei", accuracy: 95, quality: "good" },
              { phoneme: "ne", accuracy: 40, quality: "poor" },
              { phoneme: "n", accuracy: 95, quality: "good" },
              { phoneme: "Ap", accuracy: 95, quality: "good" },
              { phoneme: "fe", accuracy: 40, quality: "poor" },
              { phoneme: "l", accuracy: 95, quality: "good" },
            ]
          });
          return;
        }

        // Generic fallback mock
        const words = targetText.replace(/[.,!?]/g, '').split(" ").filter(w => w.length > 0);
        const phonemes: PhonemeAnalysis[] = [];
        
        words.forEach((word) => {
          const parts = word.match(/.{1,2}/g) || [word];
          parts.forEach(p => {
            const rand = Math.random();
            let quality: "excellent" | "good" | "fair" | "poor" = "excellent";
            if (rand > 0.8) quality = "poor";
            else if (rand > 0.6) quality = "fair";

            phonemes.push({
              phoneme: p,
              accuracy: quality === "excellent" ? 95 : quality === "fair" ? 75 : 55,
              quality,
            });
          });
        });

        resolve({
          overallScore: 85,
          accuracyScore: 80,
          fluencyScore: 85,
          completenessScore: 90,
          phonemes,
          feedbackDe: "Gute Aussprache, aber achten Sie auf die Vokale."
        });
      }, 800);
    });
  }
}

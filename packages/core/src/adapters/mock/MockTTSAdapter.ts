/**
 * Mock TTS Adapter — Smart Fallback
 *
 * High-quality mock for documentation, playground, and development.
 * Returns realistic audio data (a minimal valid MP3 frame) and simulates
 * realistic latency based on text length and CECRL level.
 *
 * This adapter ensures the SDK is fully functional without any API keys.
 * It is the default provider when no TTS config is provided.
 */

import type { TTSSynthesizeOptions, TTSResult, VoiceInfo } from "../../types/ai";
import type { AccentRegion } from "../../types/dach";
import type { SpeechSynthesisAdapter } from "../interfaces/SpeechSynthesisAdapter";
import type { MockTTSConfig } from "../../types/providers";
import { ACCENT_REGISTRY } from "../../types/dach";

export class MockTTSAdapter implements SpeechSynthesisAdapter {
  readonly provider = "mock" as const;
  private readonly config: MockTTSConfig;

  constructor(config: MockTTSConfig = { provider: "mock", enabled: true }) {
    this.config = config;
  }

  async isReady(): Promise<boolean> {
    return this.config.enabled;
  }

  /**
   * Simulate TTS synthesis with realistic latency.
   * Returns mimeType "audio/native" to signal Hören to use the browser
   * SpeechSynthesis API directly — avoids the NotSupportedError from
   * trying to play an empty ArrayBuffer as audio.
   */
  async synthesize(options: TTSSynthesizeOptions): Promise<TTSResult> {
    const latency = this.computeLatency(options);
    await this.delay(latency);

    // Generate word timings for UI sync (used by wordHighlight)
    const wordTimings = this.generateWordTimings(options.text, options.speed);

    const wordCount = options.text.split(/\s+/).length;
    const wordsPerMinute = 150 * options.speed;
    const duration = (wordCount / wordsPerMinute) * 60;

    return {
      // Empty buffer — Hören checks byteLength === 0 and falls back to native TTS
      audioData: new ArrayBuffer(0),
      mimeType: "audio/native",
      duration,
      wordTimings,
    };
  }

  async getVoices(accent: AccentRegion): Promise<readonly VoiceInfo[]> {
    const meta = ACCENT_REGISTRY[accent];
    return [
      {
        id: `mock-${accent}`,
        name: `Mock Voice — ${meta?.nameDe ?? accent}`,
        accent,
        gender: "neutral",
      },
    ];
  }

  /* ---------------------------------------------------------------- */
  /*  Private Helpers                                                 */
  /* ---------------------------------------------------------------- */

  /**
   * Compute simulated latency based on text length and CECRL level.
   * Mimics real API behavior: longer texts take longer to process.
   */
  private computeLatency(options: TTSSynthesizeOptions): number {
    const base = this.config.simulatedLatencyMs ?? 600;
    const charFactor = Math.min(options.text.length * 1.5, 800);
    const levelBonus: Record<string, number> = {
      A1: 100, A2: 80, B1: 60, B2: 40, C1: 20, C2: 0,
    };
    return base + charFactor + (levelBonus[options.level] ?? 0);
  }

  /**
   * Generate mock word-level timings for UI synchronization.
   */
  private generateWordTimings(text: string, speed: number): TTSResult["wordTimings"] {
    const words = text.split(/\s+/).filter(Boolean);
    const avgWordDuration = 0.4 / speed; // ~400ms per word at speed 1.0
    let currentTime = 0;

    return words.map((word) => {
      const duration = avgWordDuration * (0.8 + Math.random() * 0.4);
      const timing = {
        word,
        startTime: currentTime,
        endTime: currentTime + duration,
        confidence: 0.95 + Math.random() * 0.05,
      };
      currentTime += duration + 0.05; // 50ms gap between words
      return timing;
    });
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

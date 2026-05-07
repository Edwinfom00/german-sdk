/**
 * Mock STT Adapter — Smart Fallback
 *
 * Simulates speech recognition with realistic German transcription results.
 * Used in documentation, playground, and CI environments where microphone
 * access is unavailable.
 */

import type { STTRecognizeOptions, STTResult } from "../../types/ai";
import type { SpeechToTextAdapter } from "../interfaces/SpeechToTextAdapter";
import { RecognitionError } from "../interfaces/SpeechToTextAdapter";
import type { MockSTTConfig } from "../../types/providers";

/** Realistic German sentences for mock transcription */
const MOCK_TRANSCRIPTIONS: readonly string[] = [
  "Ich möchte einen Apfel.",
  "Guten Morgen, wie geht es Ihnen?",
  "Das Wetter ist heute sehr schön.",
  "Ich lerne seit drei Monaten Deutsch.",
  "Können Sie das bitte wiederholen?",
  "Die Bibliothek ist um neun Uhr geöffnet.",
  "Ich fahre morgen nach Berlin.",
  "Das ist eine sehr interessante Frage.",
];

export class MockSTTAdapter implements SpeechToTextAdapter {
  readonly provider = "mock" as const;
  private readonly config: MockSTTConfig;
  private onResultCb?: (result: STTResult) => void;
  private onErrorCb?: (error: RecognitionError) => void;
  private onEndCb?: () => void;
  private listeningTimer?: ReturnType<typeof setTimeout>;

  constructor(config: MockSTTConfig = { provider: "mock", enabled: true }) {
    this.config = config;
  }

  async isReady(): Promise<boolean> {
    return this.config.enabled;
  }

  /**
   * Simulate listening: fires an interim result after 500ms,
   * then a final result after the configured latency.
   */
  startListening(_options: STTRecognizeOptions): void {
    const latency = this.config.simulatedLatencyMs ?? 1500;
    const transcript = MOCK_TRANSCRIPTIONS[
      Math.floor(Math.random() * MOCK_TRANSCRIPTIONS.length)
    ]!;

    // Interim result
    this.listeningTimer = setTimeout(() => {
      this.onResultCb?.({
        transcript: transcript.slice(0, Math.floor(transcript.length * 0.6)),
        confidence: 0.7,
        isFinal: false,
      });
    }, latency * 0.4);

    // Final result
    this.listeningTimer = setTimeout(() => {
      this.onResultCb?.({
        transcript,
        confidence: 0.96,
        isFinal: true,
      });
      this.onEndCb?.();
    }, latency);
  }

  stopListening(): void {
    if (this.listeningTimer) {
      clearTimeout(this.listeningTimer);
    }
    this.onEndCb?.();
  }

  onResult(callback: (result: STTResult) => void): void {
    this.onResultCb = callback;
  }

  onError(callback: (error: RecognitionError) => void): void {
    this.onErrorCb = callback;
  }

  onEnd(callback: () => void): void {
    this.onEndCb = callback;
  }

  async transcribeBlob(_audioBlob: Blob, _locale: string): Promise<STTResult> {
    await this.delay(this.config.simulatedLatencyMs ?? 1200);
    const transcript = MOCK_TRANSCRIPTIONS[
      Math.floor(Math.random() * MOCK_TRANSCRIPTIONS.length)
    ]!;
    return {
      transcript,
      confidence: 0.94,
      isFinal: true,
    };
  }

  dispose(): void {
    if (this.listeningTimer) {
      clearTimeout(this.listeningTimer);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * OpenAI STT Adapter (Whisper)
 *
 * Speech-to-Text adapter using the OpenAI Whisper API.
 * Supports blob transcription (non-streaming) — ideal for pronunciation assessment.
 *
 * Note: Whisper does not support real-time streaming. For streaming STT,
 * use the NativeSTTAdapter or a Deepgram adapter.
 *
 * SECURITY: Must be called exclusively from Next.js Server Actions.
 */

import type { STTRecognizeOptions, STTResult } from "../../types/ai";
import type { SpeechToTextAdapter } from "../interfaces/SpeechToTextAdapter";
import { RecognitionError } from "../interfaces/SpeechToTextAdapter";
import type { OpenAISTTConfig } from "../../types/providers";

const OPENAI_STT_URL = "https://api.openai.com/v1/audio/transcriptions";

export class OpenAISTTAdapter implements SpeechToTextAdapter {
  readonly provider = "whisper" as const;
  private readonly config: OpenAISTTConfig;
  private onResultCb?: (result: STTResult) => void;
  private onErrorCb?: (error: RecognitionError) => void;
  private onEndCb?: () => void;

  constructor(config: OpenAISTTConfig) {
    this.config = config;
  }

  async isReady(): Promise<boolean> {
    return Boolean(this.config.apiKey?.trim()) && this.config.enabled;
  }

  /**
   * Whisper does not support real-time streaming.
   * This method is a no-op — use transcribeBlob() instead.
   */
  startListening(_options: STTRecognizeOptions): void {
    console.warn(
      "[OpenAISTTAdapter] Whisper does not support real-time streaming. " +
      "Use transcribeBlob() for audio file transcription, or switch to NativeSTTAdapter for live input."
    );
  }

  stopListening(): void {
    // No-op for Whisper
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

  /**
   * Transcribe a pre-recorded audio blob using Whisper.
   * This is the primary method for this adapter.
   *
   * @param audioBlob - The audio recording to transcribe
   * @param locale - BCP 47 locale (e.g. "de-DE", "de-AT")
   */
  async transcribeBlob(audioBlob: Blob, locale: string): Promise<STTResult | null> {
    if (!this.config.apiKey) {
      throw new RecognitionError(
        "OpenAI API key is missing.",
        "API_KEY_MISSING",
        "whisper"
      );
    }

    // Extract language code from locale (e.g. "de-DE" → "de")
    const language = locale.split("-")[0];

    const formData = new FormData();
    formData.append("file", audioBlob, "recording.webm");
    formData.append("model", this.config.model);
    formData.append("language", language);
    formData.append("response_format", this.config.responseFormat ?? "verbose_json");
    if (this.config.temperature !== undefined) {
      formData.append("temperature", String(this.config.temperature));
    }

    let response: Response;
    try {
      response = await fetch(this.config.baseUrl ?? OPENAI_STT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: formData,
        signal: AbortSignal.timeout(this.config.timeoutMs ?? 30_000),
      });
    } catch (err) {
      throw new RecognitionError(
        `Network error contacting Whisper: ${(err as Error).message}`,
        "NETWORK_ERROR",
        "whisper",
        true
      );
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      if (response.status === 401) {
        throw new RecognitionError("OpenAI API key is invalid.", "API_KEY_INVALID", "whisper");
      }
      throw new RecognitionError(
        `Whisper API error ${response.status}: ${body}`,
        "UNKNOWN",
        "whisper"
      );
    }

    const data = await response.json();

    // verbose_json returns word-level timestamps
    const words = data.words?.map((w: { word: string; start: number; end: number }) => ({
      word: w.word,
      confidence: 1.0, // Whisper verbose_json does not return per-word confidence
      startTime: w.start,
      endTime: w.end,
    }));

    const result: STTResult = {
      transcript: data.text ?? "",
      confidence: 1.0,
      isFinal: true,
      words,
    };

    this.onResultCb?.(result);
    this.onEndCb?.();

    return result;
  }
}

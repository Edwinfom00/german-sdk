/**
 * SpeechToTextAdapter Interface
 *
 * The canonical contract every STT provider must implement.
 * Supports both streaming (continuous) and one-shot recognition modes.
 *
 * Implementing a new STT provider = implementing this interface.
 * Switching providers = swapping the implementation in registry.ts.
 */

import type { STTProvider, STTRecognizeOptions, STTResult } from "../../types/ai";

export interface SpeechToTextAdapter {
  /** Identifies the underlying provider */
  readonly provider: STTProvider | "mock";

  /**
   * Begin listening for speech input.
   * Fires onResult callbacks as audio is processed.
   */
  startListening(options: STTRecognizeOptions): void;

  /**
   * Stop listening and finalize any pending recognition.
   */
  stopListening(): void;

  /**
   * Register a callback for recognition results.
   * May be called multiple times for interim results.
   */
  onResult(callback: (result: STTResult) => void): void;

  /**
   * Register a callback for recognition errors.
   */
  onError(callback: (error: RecognitionError) => void): void;

  /**
   * Register a callback for when recognition ends (final or aborted).
   */
  onEnd?(callback: () => void): void;

  /**
   * Check whether the adapter is ready to accept requests.
   */
  isReady(): Promise<boolean>;

  /**
   * Transcribe a pre-recorded audio blob (non-streaming mode).
   * Not all providers support this — returns null if unsupported.
   */
  transcribeBlob?(audioBlob: Blob, locale: string): Promise<STTResult | null>;

  /**
   * Gracefully dispose of any resources held by the adapter.
   */
  dispose?(): void;
}

/* ------------------------------------------------------------------ */
/*  Typed Error                                                       */
/* ------------------------------------------------------------------ */

export type RecognitionErrorCode =
  | "MICROPHONE_DENIED"
  | "MICROPHONE_UNAVAILABLE"
  | "API_KEY_MISSING"
  | "API_KEY_INVALID"
  | "NETWORK_ERROR"
  | "NO_SPEECH_DETECTED"
  | "AUDIO_CAPTURE_FAILED"
  | "PROVIDER_UNAVAILABLE"
  | "UNKNOWN";

export class RecognitionError extends Error {
  readonly code: RecognitionErrorCode;
  readonly provider: string;
  readonly retryable: boolean;

  constructor(
    message: string,
    code: RecognitionErrorCode,
    provider: string,
    retryable = false
  ) {
    super(message);
    this.name = "RecognitionError";
    this.code = code;
    this.provider = provider;
    this.retryable = retryable;
  }
}

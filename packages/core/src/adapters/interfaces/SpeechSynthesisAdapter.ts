/**
 * SpeechSynthesisAdapter Interface
 *
 * The canonical contract every TTS provider must implement.
 * Consumers (UI components, engine) depend ONLY on this interface —
 * never on a concrete implementation.
 *
 * Implementing a new TTS provider = implementing this interface.
 * Switching providers = swapping the implementation in registry.ts.
 */

import type { TTSProvider, TTSSynthesizeOptions, TTSResult, VoiceInfo } from "../../types/ai";
import type { AccentRegion } from "../../types/dach";

export interface SpeechSynthesisAdapter {
  /** Identifies the underlying provider */
  readonly provider: TTSProvider | "mock" | "elevenlabs";

  /**
   * Synthesize text to audio.
   * Must resolve with a TTSResult containing the audio data.
   * Must reject with a typed SynthesisError on failure.
   */
  synthesize(options: TTSSynthesizeOptions): Promise<TTSResult>;

  /**
   * List available voices for a given accent region.
   * Returns an empty array if the provider does not support voice listing.
   */
  getVoices(accent: AccentRegion): Promise<readonly VoiceInfo[]>;

  /**
   * Check whether the adapter is ready to accept requests.
   * Should validate API key presence, network availability, etc.
   */
  isReady(): Promise<boolean>;

  /**
   * Gracefully dispose of any resources held by the adapter
   * (WebSocket connections, audio contexts, etc.).
   */
  dispose?(): void;
}

/* ------------------------------------------------------------------ */
/*  Typed Error                                                       */
/* ------------------------------------------------------------------ */

export type SynthesisErrorCode =
  | "API_KEY_MISSING"
  | "API_KEY_INVALID"
  | "RATE_LIMIT_EXCEEDED"
  | "NETWORK_ERROR"
  | "UNSUPPORTED_ACCENT"
  | "TEXT_TOO_LONG"
  | "PROVIDER_UNAVAILABLE"
  | "UNKNOWN";

export class SynthesisError extends Error {
  readonly code: SynthesisErrorCode;
  readonly provider: string;
  readonly retryable: boolean;

  constructor(
    message: string,
    code: SynthesisErrorCode,
    provider: string,
    retryable = false
  ) {
    super(message);
    this.name = "SynthesisError";
    this.code = code;
    this.provider = provider;
    this.retryable = retryable;
  }
}

/**
 * Server Action Bridge
 *
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  SECURITY BOUNDARY — READ BEFORE MODIFYING                     ║
 * ║                                                                  ║
 * ║  All API calls to ElevenLabs, OpenAI, and other providers MUST  ║
 * ║  be routed through this bridge via Next.js Server Actions.      ║
 * ║                                                                  ║
 * ║  API keys MUST NEVER be passed to client components.            ║
 * ║  This file defines the safe invocation patterns.                ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * Usage in your Next.js app:
 *
 * ```ts
 * // app/actions/german-sdk.ts
 * "use server";
 *
 * import { createServerTTSAction, createServerCorrectionAction } from "@edwinfom/german-core/security";
 *
 * export const synthesizeSpeech = createServerTTSAction({
 *   provider: "elevenlabs",
 *   apiKey: process.env.ELEVENLABS_API_KEY!,
 *   model: "eleven_multilingual_v2",
 *   enabled: true,
 * });
 *
 * export const correctText = createServerCorrectionAction({
 *   provider: "openai",
 *   apiKey: process.env.OPENAI_API_KEY!,
 *   model: "gpt-4o",
 *   enabled: true,
 * });
 * ```
 *
 * Then in your client component:
 * ```tsx
 * import { synthesizeSpeech } from "@/app/actions/german-sdk";
 * // Call as a normal async function — Next.js handles the server boundary
 * const result = await synthesizeSpeech({ text: "Guten Morgen", accent: "DE-HD", ... });
 * ```
 */

import type { TTSSynthesizeOptions, TTSResult, STTResult } from "../types/ai";
import type { TextCorrectionOptions, TextCorrectionResult, VocabularyLookupOptions, ComprehensionQuestionOptions } from "../adapters/interfaces/TextCorrectionAdapter";
import type { TTSProviderConfig, STTProviderConfig, LLMProviderConfig } from "../types/providers";
import { resolveTTSAdapter, resolveSTTAdapter, resolveCorrectionAdapter } from "../adapters/registry";
import type { VocabularyEntry, ComprehensionQuestion } from "../types/components";

/* ------------------------------------------------------------------ */
/*  Server Action Factories                                           */
/* ------------------------------------------------------------------ */

/**
 * Create a server-side TTS action.
 *
 * The returned function is safe to use as a Next.js Server Action.
 * The API key is captured in the server-side closure and never sent to the client.
 *
 * @param config - TTS provider configuration (contains API key)
 * @returns An async function that synthesizes speech server-side
 */
export function createServerTTSAction(
  config: TTSProviderConfig
): (options: TTSSynthesizeOptions) => Promise<ServerTTSResult> {
  const adapter = resolveTTSAdapter(config);

  return async function serverTTSAction(
    options: TTSSynthesizeOptions
  ): Promise<ServerTTSResult> {
    const result = await adapter.synthesize(options);

    // Convert ArrayBuffer to Base64 for safe JSON serialization across the server boundary
    const audioBase64 = arrayBufferToBase64(result.audioData);

    return {
      audioBase64,
      mimeType: result.mimeType,
      duration: result.duration,
      wordTimings: result.wordTimings,
    };
  };
}

/**
 * Create a server-side STT transcription action.
 *
 * @param config - STT provider configuration (contains API key)
 * @returns An async function that transcribes audio server-side
 */
export function createServerSTTAction(
  config: STTProviderConfig
): (audioBase64: string, locale: string) => Promise<STTResult | null> {
  const adapter = resolveSTTAdapter(config);

  return async function serverSTTAction(
    audioBase64: string,
    locale: string
  ): Promise<STTResult | null> {
    if (!adapter.transcribeBlob) {
      return null;
    }

    // Convert Base64 back to Blob for the adapter
    const audioBlob = base64ToBlob(audioBase64, "audio/webm");
    return adapter.transcribeBlob(audioBlob, locale);
  };
}

/**
 * Create a server-side text correction action.
 *
 * @param config - LLM provider configuration (contains API key)
 * @returns An async function that corrects text server-side
 */
export function createServerCorrectionAction(
  config: LLMProviderConfig
): (options: TextCorrectionOptions) => Promise<TextCorrectionResult> {
  const adapter = resolveCorrectionAdapter(config);

  return async function serverCorrectionAction(
    options: TextCorrectionOptions
  ): Promise<TextCorrectionResult> {
    return adapter.correctText(options);
  };
}

/**
 * Create a server-side vocabulary lookup action.
 */
export function createServerVocabularyAction(
  config: LLMProviderConfig
): (options: VocabularyLookupOptions) => Promise<VocabularyEntry | null> {
  const adapter = resolveCorrectionAdapter(config);

  return async function serverVocabularyAction(
    options: VocabularyLookupOptions
  ): Promise<VocabularyEntry | null> {
    return adapter.lookupVocabulary(options);
  };
}

/**
 * Create a server-side comprehension question generation action.
 */
export function createServerQuestionsAction(
  config: LLMProviderConfig
): (options: ComprehensionQuestionOptions) => Promise<readonly ComprehensionQuestion[]> {
  const adapter = resolveCorrectionAdapter(config);

  return async function serverQuestionsAction(
    options: ComprehensionQuestionOptions
  ): Promise<readonly ComprehensionQuestion[]> {
    return adapter.generateQuestions(options);
  };
}

/* ------------------------------------------------------------------ */
/*  Transfer Types                                                    */
/* ------------------------------------------------------------------ */

/**
 * TTS result safe for JSON serialization across the Next.js server boundary.
 * ArrayBuffer is converted to Base64 string.
 */
export interface ServerTTSResult {
  /** Base64-encoded audio data */
  readonly audioBase64: string;
  readonly mimeType: string;
  readonly duration: number;
  readonly wordTimings?: TTSResult["wordTimings"];
}

/**
 * Convert a ServerTTSResult back to a TTSResult on the client.
 * Call this in your client component after receiving the server action result.
 */
export function deserializeServerTTSResult(result: ServerTTSResult): TTSResult {
  return {
    audioData: base64ToArrayBuffer(result.audioBase64),
    mimeType: result.mimeType,
    duration: result.duration,
    wordTimings: result.wordTimings,
  };
}

/* ------------------------------------------------------------------ */
/*  Utility Functions                                                 */
/* ------------------------------------------------------------------ */

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  // btoa is available in both modern Node.js (v16+) and browsers
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const buffer = base64ToArrayBuffer(base64);
  return new Blob([buffer], { type: mimeType });
}

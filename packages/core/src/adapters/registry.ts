/**
 * Provider Registry
 *
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  THIS IS THE ONLY FILE YOU NEED TO MODIFY TO SWITCH PROVIDERS  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * The registry resolves provider configs to concrete adapter instances.
 * All UI components and engine modules receive adapters from here —
 * they never instantiate adapters directly.
 *
 * @example Switching from ElevenLabs to OpenAI TTS:
 * ```ts
 * // Before:
 * tts: { provider: "elevenlabs", apiKey: "...", model: "eleven_multilingual_v2" }
 *
 * // After (one line change):
 * tts: { provider: "openai", apiKey: "...", model: "tts-1-hd", voice: "nova" }
 * ```
 */

import type { SpeechSynthesisAdapter } from "./interfaces/SpeechSynthesisAdapter";
import type { SpeechToTextAdapter } from "./interfaces/SpeechToTextAdapter";
import type { TextCorrectionAdapter } from "./interfaces/TextCorrectionAdapter";

import type {
  SDKProviderConfig,
  TTSProviderConfig,
  STTProviderConfig,
  LLMProviderConfig,
} from "../types/providers";
import {
  DEFAULT_MOCK_TTS_CONFIG,
  DEFAULT_NATIVE_STT_CONFIG,
  DEFAULT_MOCK_LLM_CONFIG,
} from "../types/providers";

// Concrete adapters
import { ElevenLabsTTSAdapter } from "./elevenlabs/ElevenLabsTTSAdapter";
import { OpenAITTSAdapter } from "./openai/OpenAITTSAdapter";
import { OpenAISTTAdapter } from "./openai/OpenAISTTAdapter";
import { OpenAICorrectionAdapter } from "./openai/OpenAICorrectionAdapter";
import { NativeTTSAdapter } from "./NativeTTSAdapter";
import { NativeSTTAdapter } from "./NativeSTTAdapter";
import { MockTTSAdapter } from "./mock/MockTTSAdapter";
import { MockSTTAdapter } from "./mock/MockSTTAdapter";
import { MockCorrectionAdapter } from "./mock/MockCorrectionAdapter";

/* ------------------------------------------------------------------ */
/*  Resolved Adapters                                                 */
/* ------------------------------------------------------------------ */

/** The fully resolved set of adapters for the SDK */
export interface ResolvedAdapters {
  readonly tts: SpeechSynthesisAdapter;
  readonly stt: SpeechToTextAdapter;
  readonly correction: TextCorrectionAdapter;
}

/* ------------------------------------------------------------------ */
/*  Registry                                                          */
/* ------------------------------------------------------------------ */

/**
 * Resolve a complete set of adapters from a provider config.
 *
 * Falls back gracefully:
 * - TTS: Mock → Native → ElevenLabs → OpenAI
 * - STT: Native → Whisper → Mock
 * - Correction: Mock → OpenAI
 *
 * @param config - The SDK provider configuration (or undefined for full mock mode)
 */
export function resolveAdapters(config?: SDKProviderConfig): ResolvedAdapters {
  return {
    tts: resolveTTSAdapter(config?.tts ?? DEFAULT_MOCK_TTS_CONFIG),
    stt: resolveSTTAdapter(config?.stt ?? DEFAULT_NATIVE_STT_CONFIG),
    correction: resolveCorrectionAdapter(config?.llm ?? DEFAULT_MOCK_LLM_CONFIG),
  };
}

/**
 * Resolve a TTS adapter from a provider config.
 * This is the single dispatch point for TTS provider selection.
 */
export function resolveTTSAdapter(config: TTSProviderConfig): SpeechSynthesisAdapter {
  switch (config.provider) {
    case "elevenlabs":
      return new ElevenLabsTTSAdapter(config);

    case "openai":
      return new OpenAITTSAdapter(config);

    case "native":
      return new NativeTTSAdapter();

    case "mock":
      return new MockTTSAdapter(config);

    default: {
      // Exhaustive check — TypeScript will error if a new provider is added
      // to TTSProviderConfig without being handled here.
      const _exhaustive: never = config;
      console.warn("[GermanSDK] Unknown TTS provider, falling back to mock.", _exhaustive);
      return new MockTTSAdapter();
    }
  }
}

/**
 * Resolve an STT adapter from a provider config.
 */
export function resolveSTTAdapter(config: STTProviderConfig): SpeechToTextAdapter {
  switch (config.provider) {
    case "whisper":
      return new OpenAISTTAdapter(config);

    case "native":
      return new NativeSTTAdapter();

    case "mock":
      return new MockSTTAdapter(config);

    default: {
      const _exhaustive: never = config;
      console.warn("[GermanSDK] Unknown STT provider, falling back to native.", _exhaustive);
      return new NativeSTTAdapter();
    }
  }
}

/**
 * Resolve a text correction adapter from a provider config.
 */
export function resolveCorrectionAdapter(config: LLMProviderConfig): TextCorrectionAdapter {
  switch (config.provider) {
    case "openai":
      return new OpenAICorrectionAdapter(config);

    case "mock":
      return new MockCorrectionAdapter(config);

    default: {
      const _exhaustive: never = config;
      console.warn("[GermanSDK] Unknown LLM provider, falling back to mock.", _exhaustive);
      return new MockCorrectionAdapter();
    }
  }
}

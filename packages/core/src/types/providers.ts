/**
 * Provider Configuration Types
 *
 * Immutable configuration contracts for all supported AI providers.
 * These types define the shape of provider configs passed to the registry.
 *
 * Design principle: All configs are `readonly` — mutation is forbidden.
 * Changing providers means replacing the config object, not mutating it.
 */

import type { TTSProvider, STTProvider, LLMProvider } from "./ai";
import type { AccentRegion } from "./dach";

/* ------------------------------------------------------------------ */
/*  Base Provider Config                                              */
/* ------------------------------------------------------------------ */

/** Base configuration shared by all providers */
export interface BaseProviderConfig {
  /** Whether this provider is enabled */
  readonly enabled: boolean;
  /** Optional base URL override (for self-hosted / proxied endpoints) */
  readonly baseUrl?: string;
  /** Request timeout in milliseconds */
  readonly timeoutMs?: number;
}

/* ------------------------------------------------------------------ */
/*  ElevenLabs                                                        */
/* ------------------------------------------------------------------ */

/** ElevenLabs voice model identifiers */
export type ElevenLabsModel =
  | "eleven_multilingual_v2"   // Best quality, supports German natively
  | "eleven_turbo_v2_5"        // Low latency, good for real-time
  | "eleven_flash_v2_5"        // Ultra-low latency
  | "eleven_monolingual_v1";   // Legacy

/** Curated ElevenLabs voice IDs for DACH accents */
export interface ElevenLabsVoiceMap {
  readonly "DE-HD"?: string;   // Hochdeutsch
  readonly "DE-BY"?: string;   // Bayerisch
  readonly "AT-VIE"?: string;  // Österreichisch
  readonly "CH-ZH"?: string;   // Schweizerdeutsch
  readonly [key: string]: string | undefined;
}

/** ElevenLabs TTS provider configuration */
export interface ElevenLabsTTSConfig extends BaseProviderConfig {
  readonly provider: "elevenlabs";
  readonly apiKey: string;
  readonly model: ElevenLabsModel;
  /** Voice ID map per accent region */
  readonly voiceMap?: ElevenLabsVoiceMap;
  /** Default voice ID (fallback when accent not in voiceMap) */
  readonly defaultVoiceId?: string;
  /** Output audio format */
  readonly outputFormat?: "mp3_44100_128" | "mp3_44100_192" | "pcm_16000" | "pcm_22050";
  /** Stability (0-1): higher = more consistent, lower = more expressive */
  readonly stability?: number;
  /** Similarity boost (0-1): how closely to match the original voice */
  readonly similarityBoost?: number;
  /** Style exaggeration (0-1): amplifies the voice's style */
  readonly style?: number;
  /** Use speaker boost for enhanced clarity */
  readonly useSpeakerBoost?: boolean;
}

/* ------------------------------------------------------------------ */
/*  OpenAI                                                            */
/* ------------------------------------------------------------------ */

/** OpenAI TTS voice identifiers */
export type OpenAITTSVoice = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";

/** OpenAI TTS model identifiers */
export type OpenAITTSModel = "tts-1" | "tts-1-hd";

/** OpenAI STT model identifiers */
export type OpenAISTTModel = "whisper-1";

/** OpenAI LLM model identifiers */
export type OpenAILLMModel =
  | "gpt-4o"
  | "gpt-4o-mini"
  | "gpt-4-turbo"
  | "gpt-4"
  | "gpt-3.5-turbo";

/** OpenAI TTS provider configuration */
export interface OpenAITTSConfig extends BaseProviderConfig {
  readonly provider: "openai";
  readonly apiKey: string;
  readonly model: OpenAITTSModel;
  readonly voice: OpenAITTSVoice;
  /** Output audio format */
  readonly responseFormat?: "mp3" | "opus" | "aac" | "flac" | "wav" | "pcm";
}

/** OpenAI STT (Whisper) provider configuration */
export interface OpenAISTTConfig extends BaseProviderConfig {
  readonly provider: "whisper";
  readonly apiKey: string;
  readonly model: OpenAISTTModel;
  /** Response format */
  readonly responseFormat?: "json" | "text" | "srt" | "verbose_json" | "vtt";
  /** Sampling temperature (0-1) */
  readonly temperature?: number;
}

/** OpenAI LLM provider configuration */
export interface OpenAILLMConfig extends BaseProviderConfig {
  readonly provider: "openai";
  readonly apiKey: string;
  readonly model: OpenAILLMModel;
  readonly maxTokens?: number;
  readonly temperature?: number;
}

/* ------------------------------------------------------------------ */
/*  Native (Browser) Fallback                                         */
/* ------------------------------------------------------------------ */

/** Native browser TTS configuration */
export interface NativeTTSConfig extends BaseProviderConfig {
  readonly provider: "native";
  /** Preferred voice name (partial match against browser voice names) */
  readonly preferredVoiceName?: string;
}

/** Native browser STT configuration */
export interface NativeSTTConfig extends BaseProviderConfig {
  readonly provider: "native";
}

/* ------------------------------------------------------------------ */
/*  Mock (Smart Fallback)                                             */
/* ------------------------------------------------------------------ */

/** Mock provider configuration — used when no API key is provided */
export interface MockTTSConfig extends BaseProviderConfig {
  readonly provider: "mock";
  /** Simulated latency in milliseconds */
  readonly simulatedLatencyMs?: number;
}

export interface MockSTTConfig extends BaseProviderConfig {
  readonly provider: "mock";
  readonly simulatedLatencyMs?: number;
}

export interface MockLLMConfig extends BaseProviderConfig {
  readonly provider: "mock";
  readonly simulatedLatencyMs?: number;
}

/* ------------------------------------------------------------------ */
/*  Union Types                                                       */
/* ------------------------------------------------------------------ */

/** All supported TTS configurations */
export type TTSProviderConfig =
  | ElevenLabsTTSConfig
  | OpenAITTSConfig
  | NativeTTSConfig
  | MockTTSConfig;

/** All supported STT configurations */
export type STTProviderConfig =
  | OpenAISTTConfig
  | NativeSTTConfig
  | MockSTTConfig;

/** All supported LLM configurations */
export type LLMProviderConfig =
  | OpenAILLMConfig
  | MockLLMConfig;

/* ------------------------------------------------------------------ */
/*  SDK Provider Registry Config                                      */
/* ------------------------------------------------------------------ */

/**
 * The single source of truth for provider selection.
 * This is the ONLY object you need to modify to switch providers.
 *
 * @example
 * // Switch from ElevenLabs to OpenAI TTS in one line:
 * const config: SDKProviderConfig = { tts: openAITTSConfig, ... }
 */
export interface SDKProviderConfig {
  /** TTS provider — defaults to MockTTSConfig if omitted */
  readonly tts?: TTSProviderConfig;
  /** STT provider — defaults to NativeSTTConfig if omitted */
  readonly stt?: STTProviderConfig;
  /** LLM provider — defaults to MockLLMConfig if omitted */
  readonly llm?: LLMProviderConfig;
}

/* ------------------------------------------------------------------ */
/*  Default Configs (exported for convenience)                        */
/* ------------------------------------------------------------------ */

/** Default mock TTS config — used in documentation and playground */
export const DEFAULT_MOCK_TTS_CONFIG: MockTTSConfig = Object.freeze({
  provider: "mock",
  enabled: true,
  simulatedLatencyMs: 600,
});

/** Default native STT config */
export const DEFAULT_NATIVE_STT_CONFIG: NativeSTTConfig = Object.freeze({
  provider: "native",
  enabled: true,
});

/** Default mock LLM config */
export const DEFAULT_MOCK_LLM_CONFIG: MockLLMConfig = Object.freeze({
  provider: "mock",
  enabled: true,
  simulatedLatencyMs: 800,
});

/** Default SDK config — fully functional without any API keys */
export const DEFAULT_SDK_PROVIDER_CONFIG: SDKProviderConfig = Object.freeze({
  tts: DEFAULT_MOCK_TTS_CONFIG,
  stt: DEFAULT_NATIVE_STT_CONFIG,
  llm: DEFAULT_MOCK_LLM_CONFIG,
});

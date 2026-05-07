/**
 * @edwinfom/german-core
 *
 * Core types, interfaces, adapters, and engine for the German SDK.
 * This package has zero React dependencies — pure TypeScript.
 *
 * Architecture:
 * - types/       → Immutable contracts (CECRL, DACH, AI, Providers, Components)
 * - adapters/    → Concrete provider implementations + registry
 * - engine/      → Prosodic and phonetic logic
 * - cecrl/       → Level selection, complexity scoring, feedback adaptation
 * - security/    → Next.js Server Action bridge (API key isolation)
 */

/* ------------------------------------------------------------------ */
/*  CECRL Level System                                                */
/* ------------------------------------------------------------------ */
export {
  type CECRLLevel,
  type CECRLLevelMeta,
  CECRL_LEVELS,
} from "./types/cecrl";

/* ------------------------------------------------------------------ */
/*  DACH Region System                                                */
/* ------------------------------------------------------------------ */
export {
  type DACHCountry,
  type AccentRegion,
  type AccentMeta,
  ACCENT_REGISTRY,
  getAccentsByCountry,
  getSupportedAccents,
} from "./types/dach";

/* ------------------------------------------------------------------ */
/*  AI Adapter Interfaces (Contracts)                                 */
/* ------------------------------------------------------------------ */
export {
  type TTSProvider,
  type STTProvider,
  type LLMProvider,
  type ProviderKeyConfig,
  type APIKeysConfig,
  type TTSSynthesizeOptions,
  type TTSResult,
  type WordTiming,
  type TTSAdapter,
  type VoiceInfo,
  type STTRecognizeOptions,
  type STTResult,
  type STTWord,
  type STTAdapter,
  type PhonemeAnalysis,
  type PronunciationResult,
  type LLMGenerateOptions,
  type LLMAdapter,
} from "./types/ai";

/* ------------------------------------------------------------------ */
/*  Provider Configuration Types                                      */
/* ------------------------------------------------------------------ */
export {
  type BaseProviderConfig,
  type ElevenLabsModel,
  type ElevenLabsVoiceMap,
  type ElevenLabsTTSConfig,
  type OpenAITTSVoice,
  type OpenAITTSModel,
  type OpenAISTTModel,
  type OpenAILLMModel,
  type OpenAITTSConfig,
  type OpenAISTTConfig,
  type OpenAILLMConfig,
  type NativeTTSConfig,
  type NativeSTTConfig,
  type MockTTSConfig,
  type MockSTTConfig,
  type MockLLMConfig,
  type TTSProviderConfig,
  type STTProviderConfig,
  type LLMProviderConfig,
  type SDKProviderConfig,
  DEFAULT_MOCK_TTS_CONFIG,
  DEFAULT_NATIVE_STT_CONFIG,
  DEFAULT_MOCK_LLM_CONFIG,
  DEFAULT_SDK_PROVIDER_CONFIG,
} from "./types/providers";

/* ------------------------------------------------------------------ */
/*  Adapter Interfaces (Enriched Contracts)                           */
/* ------------------------------------------------------------------ */
export type { SpeechSynthesisAdapter } from "./adapters/interfaces/SpeechSynthesisAdapter";
export { SynthesisError } from "./adapters/interfaces/SpeechSynthesisAdapter";
export type { SynthesisErrorCode } from "./adapters/interfaces/SpeechSynthesisAdapter";

export type { SpeechToTextAdapter } from "./adapters/interfaces/SpeechToTextAdapter";
export { RecognitionError } from "./adapters/interfaces/SpeechToTextAdapter";
export type { RecognitionErrorCode } from "./adapters/interfaces/SpeechToTextAdapter";

export type {
  TextCorrectionAdapter,
  TextCorrectionOptions,
  TextCorrectionResult,
  VocabularyLookupOptions,
  ComprehensionQuestionOptions,
} from "./adapters/interfaces/TextCorrectionAdapter";
export { CorrectionError } from "./adapters/interfaces/TextCorrectionAdapter";
export type { CorrectionErrorCode } from "./adapters/interfaces/TextCorrectionAdapter";

/* ------------------------------------------------------------------ */
/*  Concrete Adapters                                                 */
/* ------------------------------------------------------------------ */

// Native (Browser)
export { NativeTTSAdapter } from "./adapters/NativeTTSAdapter";
export { NativeSTTAdapter } from "./adapters/NativeSTTAdapter";

// ElevenLabs
export { ElevenLabsTTSAdapter } from "./adapters/elevenlabs/ElevenLabsTTSAdapter";
export { ELEVENLABS_DACH_VOICES, ELEVENLABS_DEFAULT_MODEL } from "./adapters/elevenlabs/ElevenLabsConfig";

// OpenAI
export { OpenAITTSAdapter } from "./adapters/openai/OpenAITTSAdapter";
export { OpenAISTTAdapter } from "./adapters/openai/OpenAISTTAdapter";
export { OpenAICorrectionAdapter } from "./adapters/openai/OpenAICorrectionAdapter";

// Mock (Smart Fallbacks)
export { MockTTSAdapter } from "./adapters/mock/MockTTSAdapter";
export { MockSTTAdapter } from "./adapters/mock/MockSTTAdapter";
export { MockCorrectionAdapter } from "./adapters/mock/MockCorrectionAdapter";

/* ------------------------------------------------------------------ */
/*  Provider Registry — The Single Dispatch Point                     */
/* ------------------------------------------------------------------ */
export {
  resolveAdapters,
  resolveTTSAdapter,
  resolveSTTAdapter,
  resolveCorrectionAdapter,
  type ResolvedAdapters,
} from "./adapters/registry";

/* ------------------------------------------------------------------ */
/*  Engine                                                            */
/* ------------------------------------------------------------------ */
export {
  GermanAIEngine,
  type GermanAIConfig,
} from "./adapters/GermanAIEngine";

export {
  ProsodicEngine,
  PROSODIC_PROFILES,
  type ProsodicProfile,
} from "./engine/ProsodicEngine";

export {
  PhoneticEngine,
  GERMAN_PHONEMES,
  type GermanPhoneme,
  type WordPhoneticAnalysis,
} from "./engine/PhoneticEngine";

/* ------------------------------------------------------------------ */
/*  CECRL Logic                                                       */
/* ------------------------------------------------------------------ */
export {
  LevelSelector,
  LEVEL_ORDER,
  type LevelPerformanceSnapshot,
  type LevelTransitionRecommendation,
} from "./cecrl/LevelSelector";

export {
  ComplexityScorer,
  type ComplexityMetrics,
} from "./cecrl/ComplexityScorer";

export {
  FeedbackAdapter,
  FEEDBACK_CONFIGS,
  type FeedbackConfig,
} from "./cecrl/FeedbackAdapter";

/* ------------------------------------------------------------------ */
/*  Security — Server Action Bridge                                   */
/* ------------------------------------------------------------------ */
export {
  createServerTTSAction,
  createServerSTTAction,
  createServerCorrectionAction,
  createServerVocabularyAction,
  createServerQuestionsAction,
  deserializeServerTTSResult,
  type ServerTTSResult,
} from "./security/ServerActionBridge";

/* ------------------------------------------------------------------ */
/*  Component Types                                                   */
/* ------------------------------------------------------------------ */
export {
  type PlaybackSpeed,
  type HorenDialogTurn,
  type HorenProps,
  type HorenState,
  type SprechenProps,
  type CorrectionCategory,
  type CorrectionSuggestion,
  type SchreibenScores,
  type SchreibenProps,
  type VocabularyEntry,
  type ComprehensionQuestion,
  type LesenProps,
  type GermanSDKConfig,
} from "./types/components";

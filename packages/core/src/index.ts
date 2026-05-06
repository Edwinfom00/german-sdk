/**
 * @edwinfom/german-core
 *
 * Core types, interfaces and utilities for the German SDK.
 * This package contains no React dependencies — it's pure TypeScript.
 */

// CECRL Level System
export {
  type CECRLLevel,
  type CECRLLevelMeta,
  CECRL_LEVELS,
} from "./types/cecrl";

// DACH Region System
export {
  type DACHCountry,
  type AccentRegion,
  type AccentMeta,
  ACCENT_REGISTRY,
  getAccentsByCountry,
  getSupportedAccents,
} from "./types/dach";

// AI Adapter Interfaces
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

// Adapters
export { NativeTTSAdapter } from "./adapters/NativeTTSAdapter";
export { NativeSTTAdapter } from "./adapters/NativeSTTAdapter";
export { GermanAIEngine, type GermanAIConfig } from "./adapters/GermanAIEngine";

// Component Types
export {
  type PlaybackSpeed,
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

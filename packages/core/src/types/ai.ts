/**
 * AI Adapter Interfaces
 *
 * Defines the contracts that any AI provider must implement.
 * The SDK is AI-agnostic — users bring their own API keys,
 * or fall back to native browser APIs.
 */

import type { AccentRegion } from "./dach";
import type { CECRLLevel } from "./cecrl";

/* ------------------------------------------------------------------ */
/*  Provider Configuration                                            */
/* ------------------------------------------------------------------ */

/** Supported TTS provider identifiers */
export type TTSProvider = "native" | "elevenlabs" | "azure" | "google" | "openai";

/** Supported STT provider identifiers */
export type STTProvider = "native" | "deepgram" | "whisper" | "azure" | "google";

/** Supported LLM provider identifiers */
export type LLMProvider = "openai" | "anthropic" | "google" | "local";

/** API key configuration for a single provider */
export interface ProviderKeyConfig {
  provider: string;
  apiKey: string;
  /** Optional base URL override (for self-hosted models) */
  baseUrl?: string;
  /** Optional model name override */
  model?: string;
}

/** Complete API keys configuration */
export interface APIKeysConfig {
  tts?: ProviderKeyConfig;
  stt?: ProviderKeyConfig;
  llm?: ProviderKeyConfig;
  pronunciation?: ProviderKeyConfig;
}

/* ------------------------------------------------------------------ */
/*  TTS (Text-to-Speech) Adapter                                      */
/* ------------------------------------------------------------------ */

/** Options for TTS synthesis */
export interface TTSSynthesizeOptions {
  /** The text to synthesize */
  text: string;
  /** Target accent/region */
  accent: AccentRegion;
  /** Playback speed multiplier (0.5 - 2.0) */
  speed: number;
  /** CECRL level — influences prosody complexity */
  level: CECRLLevel;
  /** Voice gender preference */
  gender?: "male" | "female" | "neutral";
  /** Enable prosody control (intonation, stress, rhythm) */
  prosodyControl?: boolean;
}

/** Result from TTS synthesis */
export interface TTSResult {
  /** Audio data as ArrayBuffer */
  audioData: ArrayBuffer;
  /** MIME type of the audio */
  mimeType: string;
  /** Duration in seconds */
  duration: number;
  /** Word-level timing data (if available) */
  wordTimings?: WordTiming[];
}

/** Word-level timing for audio sync */
export interface WordTiming {
  word: string;
  startTime: number;
  endTime: number;
  /** Confidence score 0-1 */
  confidence?: number;
}

/** Contract for TTS providers */
export interface TTSAdapter {
  readonly provider: TTSProvider;
  /** Synthesize text to audio */
  synthesize(options: TTSSynthesizeOptions): Promise<TTSResult>;
  /** Get available voices for an accent */
  getVoices(accent: AccentRegion): Promise<VoiceInfo[]>;
  /** Check if the adapter is ready */
  isReady(): Promise<boolean>;
}

/** Voice information */
export interface VoiceInfo {
  id: string;
  name: string;
  accent: AccentRegion;
  gender: "male" | "female" | "neutral";
  /** Preview audio URL (if available) */
  previewUrl?: string;
}

/* ------------------------------------------------------------------ */
/*  STT (Speech-to-Text) Adapter                                      */
/* ------------------------------------------------------------------ */

/** Options for STT recognition */
export interface STTRecognizeOptions {
  /** Target language locale */
  locale: string;
  /** Enable continuous recognition */
  continuous?: boolean;
  /** Enable interim results */
  interimResults?: boolean;
}

/** Result from STT recognition */
export interface STTResult {
  /** Recognized transcript */
  transcript: string;
  /** Confidence score 0-1 */
  confidence: number;
  /** Whether this is a final or interim result */
  isFinal: boolean;
  /** Word-level results (if available) */
  words?: STTWord[];
}

export interface STTWord {
  word: string;
  confidence: number;
  startTime: number;
  endTime: number;
}

/** Contract for STT providers */
export interface STTAdapter {
  readonly provider: STTProvider;
  /** Start listening for speech */
  startListening(options: STTRecognizeOptions): void;
  /** Stop listening */
  stopListening(): void;
  /** Callback for results */
  onResult(callback: (result: STTResult) => void): void;
  /** Callback for errors */
  onError(callback: (error: Error) => void): void;
  /** Check if the adapter is ready */
  isReady(): Promise<boolean>;
}

/* ------------------------------------------------------------------ */
/*  Pronunciation Assessment                                          */
/* ------------------------------------------------------------------ */

/** Phoneme-level analysis result */
export interface PhonemeAnalysis {
  /** The phoneme character(s) */
  phoneme: string;
  /** Accuracy score 0-100 */
  accuracy: number;
  /** Quality classification */
  quality: "excellent" | "good" | "fair" | "poor";
}

/** Complete pronunciation assessment result */
export interface PronunciationResult {
  /** Overall pronunciation score 0-100 */
  overallScore: number;
  /** Accuracy score 0-100 */
  accuracyScore: number;
  /** Fluency score 0-100 */
  fluencyScore: number;
  /** Completeness score 0-100 */
  completenessScore: number;
  /** Prosody (intonation/rhythm) score 0-100 */
  prosodyScore?: number;
  /** Per-phoneme breakdown */
  phonemes: PhonemeAnalysis[];
  /** Human-readable feedback in German */
  feedbackDe: string;
  /** Human-readable feedback in the user's language */
  feedbackLocalized?: string;
}

/* ------------------------------------------------------------------ */
/*  LLM (Large Language Model) Adapter                                */
/* ------------------------------------------------------------------ */

/** Options for LLM text generation */
export interface LLMGenerateOptions {
  prompt: string;
  systemPrompt?: string;
  maxTokens?: number;
  temperature?: number;
}

/** Contract for LLM providers */
export interface LLMAdapter {
  readonly provider: LLMProvider;
  generate(options: LLMGenerateOptions): Promise<string>;
  isReady(): Promise<boolean>;
}

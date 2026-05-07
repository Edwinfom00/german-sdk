/**
 * Component-level Type Definitions
 *
 * Defines props and state interfaces for all German SDK UI components.
 * These types are consumed by @edwinfom/german-ui.
 */

import type { CECRLLevel } from "./cecrl";
import type { AccentRegion } from "./dach";

/* ------------------------------------------------------------------ */
/*  Hören (Listening) Component                                       */
/* ------------------------------------------------------------------ */

/** Audio playback speed preset */
export type PlaybackSpeed = 0.5 | 0.6 | 0.7 | 0.8 | 0.9 | 1.0 | 1.1 | 1.2 | 1.5 | 2.0;

/** A single turn in a listening dialog */
export interface HorenDialogTurn {
  /** Speaker identifier or name */
  speaker?: string;
  /** German text to be spoken */
  text: string;
  /** Optional pre-recorded audio for this specific turn */
  audioSrc?: string;
}

/** Props for the Hören component */
export interface HorenProps {
  /** German text to be spoken (if single text) */
  text?: string;
  /** Dialog turns to be spoken sequentially (if dialog mode) */
  dialogs?: HorenDialogTurn[];
  /** CECRL proficiency level */
  level: CECRLLevel;
  /** Regional accent for the voice */
  accent?: AccentRegion;
  /** Pre-recorded audio URL (bypasses TTS) */
  audioSrc?: string;
  /** Available speed options — defaults to ProsodicEngine profile for the level */
  speeds?: PlaybackSpeed[];
  /** Default playback speed — defaults to ProsodicEngine profile for the level */
  defaultSpeed?: PlaybackSpeed;
  /** Enable prosody control toggle (only rendered for B1+ levels) */
  showProsodyControl?: boolean;
  /** Enable accent selector dropdown */
  showAccentSelector?: boolean;
  /** Hide speed controls to enforce a fixed speed */
  hideSpeedControl?: boolean;
  /** Highlight the current word during playback (uses wordTimings from TTS result) */
  wordHighlight?: boolean;
  /** Automatically start playback on mount */
  autoPlay?: boolean;
  /** UI locale for labels ("Speed", "Prosody Control", etc.) */
  locale?: "de" | "en" | "fr";
  /** Custom CSS class name for Tailwind or overriding styles */
  className?: string;
  /** Custom inline styles (useful for overriding CSS variables) */
  style?: Record<string, any>;
  /** Callback when audio starts playing */
  onPlay?: () => void;
  /** Callback when audio stops */
  onStop?: () => void;
  /** Callback when audio completes */
  onComplete?: () => void;
  /** Callback when speed changes */
  onSpeedChange?: (speed: PlaybackSpeed) => void;
  /** Callback when TTS synthesis or audio playback fails */
  onError?: (error: Error) => void;
  /** Callback when loading state changes (useful for showing external spinners) */
  onLoadingChange?: (isLoading: boolean) => void;
}

/** Internal state for the Hören component */
export interface HorenState {
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  speed: PlaybackSpeed;
  selectedAccent: AccentRegion;
  waveformData: number[];
  error: string | null;
}

/* ------------------------------------------------------------------ */
/*  Sprechen (Speaking) Component                                     */
/* ------------------------------------------------------------------ */

/** Props for the Sprechen component */
export interface SprechenProps {
  /** Target sentence the user should say */
  targetText: string;
  /** CECRL proficiency level */
  level: CECRLLevel;
  /** Expected accent (for scoring context) */
  accent?: AccentRegion;
  /** Show phoneme-level breakdown (also gated by FeedbackAdapter for A1/A2) */
  showPhonemes?: boolean;
  /** Show pronunciation score */
  showScore?: boolean;
  /**
   * Minimum acceptable score (0-100).
   * When set, the result panel shows a pass/fail indicator
   * and the onPass / onFail callbacks are triggered.
   */
  passingScore?: number;
  /** Maximum recording duration in milliseconds. Defaults to 30000 (30s). */
  maxRecordingDuration?: number;
  /** Custom CSS class name */
  className?: string;
  /** Callback with the full pronunciation result */
  onResult?: (result: import("./ai").PronunciationResult) => void;
  /** Callback when the score meets or exceeds passingScore */
  onPass?: (result: import("./ai").PronunciationResult) => void;
  /** Callback when the score is below passingScore */
  onFail?: (result: import("./ai").PronunciationResult) => void;
  /** Callback when recording starts */
  onRecordingStart?: () => void;
  /** Callback when recording stops */
  onRecordingStop?: () => void;
  /** Callback when STT or assessment fails */
  onError?: (error: Error) => void;
  /** Callback when the user retries after seeing a result */
  onRetry?: () => void;
}

/* ------------------------------------------------------------------ */
/*  Schreiben (Writing) Component                                     */
/* ------------------------------------------------------------------ */

/** Text correction category */
export type CorrectionCategory = "grammatik" | "lexik" | "koharenz" | "orthographie";

/** A single text correction suggestion */
export interface CorrectionSuggestion {
  /** Category of the correction */
  category: CorrectionCategory;
  /** Original text segment */
  original: string;
  /** Suggested replacement */
  suggestion: string;
  /** Explanation of the correction */
  explanation: string;
  /** Confidence/accuracy percentage (0-100) */
  accuracy: number;
  /** Position in text (character index) */
  startIndex: number;
  endIndex: number;
}

/** Writing assessment scores */
export interface SchreibenScores {
  /** OSD standard score */
  osd: string;
  /** Grammar error count */
  grammarErrors: number;
  /** Vocabulary grade */
  vocabularyGrade: number;
  /** Suggestions count */
  suggestionsCount: number;
}

/** Props for the Schreiben component */
export interface SchreibenProps {
  /** Initial text (optional) */
  initialText?: string;
  /** Placeholder text */
  placeholder?: string;
  /** CECRL proficiency level */
  level: CECRLLevel;
  /** Enable text correction panel */
  showCorrections?: boolean;
  /** Enable OSD/Goethe score panel */
  showScores?: boolean;
  /** Custom CSS class name */
  className?: string;
  /** Callback when text changes */
  onTextChange?: (text: string) => void;
  /** Callback when corrections are generated */
  onCorrections?: (corrections: CorrectionSuggestion[]) => void;
  /** Callback when correction or scoring fails */
  onError?: (error: Error) => void;
}

/* ------------------------------------------------------------------ */
/*  Lesen (Reading) Component                                         */
/* ------------------------------------------------------------------ */

/** Vocabulary popup data */
export interface VocabularyEntry {
  /** The German word */
  word: string;
  /** Part of speech (Verb, Noun, Adjective, etc.) */
  partOfSpeech: string;
  /** English translation */
  translationEn: string;
  /** French translation */
  translationFr?: string;
  /** Synonyms */
  synonyms: string[];
  /** Example sentence */
  example?: string;
  /** Audio pronunciation URL */
  audioUrl?: string;
}

/** AI-generated comprehension question */
export interface ComprehensionQuestion {
  /** The question text in German */
  question: string;
  /** Expected answer type */
  type: "open" | "multiple-choice" | "true-false";
  /** Possible answers (for multiple-choice) */
  options?: string[];
  /** Correct answer */
  correctAnswer?: string;
}

/** Props for the Lesen component */
export interface LesenProps {
  /** The German text to read */
  text: string;
  /** CECRL proficiency level */
  level: CECRLLevel;
  /** Enable vocabulary popups on highlighted words */
  showVocabulary?: boolean;
  /** Pre-defined vocabulary entries */
  vocabulary?: VocabularyEntry[];
  /** Enable AI-generated questions */
  showQuestions?: boolean;
  /** Pre-defined questions (bypasses AI generation) */
  questions?: ComprehensionQuestion[];
  /** Custom CSS class name */
  className?: string;
  /** Callback when a vocabulary word is clicked */
  onVocabularyClick?: (entry: VocabularyEntry) => void;
}

/* ------------------------------------------------------------------ */
/*  Provider Configuration                                            */
/* ------------------------------------------------------------------ */

/** Global configuration for the GermanProvider */
export interface GermanSDKConfig {
  /** API keys for AI providers */
  apiKeys?: import("./ai").APIKeysConfig;
  /** Default CECRL level */
  defaultLevel?: CECRLLevel;
  /** Default accent region */
  defaultAccent?: AccentRegion;
  /** Theme mode */
  theme?: "dark" | "light" | "system";
  /** Locale for UI labels (not the German content) */
  uiLocale?: "de" | "en" | "fr";
  /** Enable debug logging */
  debug?: boolean;
}

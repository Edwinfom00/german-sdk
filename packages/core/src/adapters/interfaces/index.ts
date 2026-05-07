/**
 * Adapter Interfaces — Public Barrel
 *
 * All adapter contracts are exported from this single entry point.
 * UI components and engine modules import from here, never from concrete adapters.
 */

export type { SpeechSynthesisAdapter } from "./SpeechSynthesisAdapter";
export { SynthesisError } from "./SpeechSynthesisAdapter";
export type { SynthesisErrorCode } from "./SpeechSynthesisAdapter";

export type { SpeechToTextAdapter } from "./SpeechToTextAdapter";
export { RecognitionError } from "./SpeechToTextAdapter";
export type { RecognitionErrorCode } from "./SpeechToTextAdapter";

export type { TextCorrectionAdapter, TextCorrectionOptions, TextCorrectionResult, VocabularyLookupOptions, ComprehensionQuestionOptions } from "./TextCorrectionAdapter";
export { CorrectionError } from "./TextCorrectionAdapter";
export type { CorrectionErrorCode } from "./TextCorrectionAdapter";

/**
 * Mock Text Correction Adapter — Smart Fallback
 *
 * High-quality mock corrections for documentation and playground.
 * Returns realistic, pedagogically accurate corrections for common
 * German grammar patterns at each CECRL level.
 */

import type { TextCorrectionAdapter, TextCorrectionOptions, TextCorrectionResult, VocabularyLookupOptions, ComprehensionQuestionOptions } from "../interfaces/TextCorrectionAdapter";
import type { VocabularyEntry, ComprehensionQuestion } from "../../types/components";
import type { MockLLMConfig } from "../../types/providers";
import type { CECRLLevel } from "../../types/cecrl";

/* ------------------------------------------------------------------ */
/*  Mock Data                                                         */
/* ------------------------------------------------------------------ */

/** Curated vocabulary entries for common German words */
const MOCK_VOCABULARY: Readonly<Record<string, VocabularyEntry>> = {
  "Gemütlichkeit": {
    word: "Gemütlichkeit",
    partOfSpeech: "Nomen (f.)",
    translationEn: "coziness, warmth, conviviality",
    translationFr: "convivialité, chaleur",
    synonyms: ["Behaglichkeit", "Wohlfühlatmosphäre", "Behaglich"],
    example: "Die Gemütlichkeit des Cafés lud zum Verweilen ein.",
    audioUrl: undefined,
  },
  "Weltanschauung": {
    word: "Weltanschauung",
    partOfSpeech: "Nomen (f.)",
    translationEn: "worldview, philosophy of life",
    translationFr: "vision du monde, philosophie de vie",
    synonyms: ["Weltbild", "Lebensphilosophie", "Überzeugung"],
    example: "Seine Weltanschauung wurde durch seine Reisen geprägt.",
    audioUrl: undefined,
  },
  "Fernweh": {
    word: "Fernweh",
    partOfSpeech: "Nomen (n.)",
    translationEn: "wanderlust, longing for distant places",
    translationFr: "envie de voyager, nostalgie de l'ailleurs",
    synonyms: ["Reisesehnsucht", "Wanderlust"],
    example: "Das Fernweh trieb ihn immer wieder in neue Länder.",
    audioUrl: undefined,
  },
};

/** Mock corrections per CECRL level */
const MOCK_CORRECTIONS_BY_LEVEL: Readonly<Record<CECRLLevel, TextCorrectionResult>> = {
  A1: {
    corrections: [
      {
        category: "grammatik",
        original: "Ich bin gehen",
        suggestion: "Ich gehe",
        explanation: "Das Verb 'gehen' wird im Präsens konjugiert: ich gehe.",
        accuracy: 95,
        startIndex: 0,
        endIndex: 13,
      },
    ],
    correctedText: "Ich gehe in die Schule.",
    feedback: "Guter Versuch! Achten Sie auf die Verbkonjugation im Präsens.",
    estimatedLevel: "A1",
    scores: { osd: "A1", grammarErrors: 1, vocabularyGrade: 3, suggestionsCount: 1 },
  },
  A2: {
    corrections: [
      {
        category: "grammatik",
        original: "Ich habe gegangen",
        suggestion: "Ich bin gegangen",
        explanation: "Bewegungsverben wie 'gehen' bilden das Perfekt mit 'sein', nicht 'haben'.",
        accuracy: 92,
        startIndex: 0,
        endIndex: 17,
      },
    ],
    correctedText: "Ich bin gestern in die Stadt gegangen.",
    feedback: "Fast richtig! Beachten Sie die Hilfsverben bei Bewegungsverben.",
    estimatedLevel: "A2",
    scores: { osd: "A2", grammarErrors: 1, vocabularyGrade: 5, suggestionsCount: 1 },
  },
  B1: {
    corrections: [
      {
        category: "koharenz",
        original: "Obwohl es regnet, ich gehe spazieren.",
        suggestion: "Obwohl es regnet, gehe ich spazieren.",
        explanation: "Nach einer Konjunktion wie 'obwohl' steht das Verb an zweiter Stelle im Hauptsatz (Verbzweitstellung).",
        accuracy: 88,
        startIndex: 0,
        endIndex: 37,
      },
    ],
    correctedText: "Obwohl es regnet, gehe ich spazieren.",
    feedback: "Gute Satzstruktur! Achten Sie auf die Wortstellung nach Konjunktionen.",
    estimatedLevel: "B1",
    scores: { osd: "B1", grammarErrors: 1, vocabularyGrade: 7, suggestionsCount: 1 },
  },
  B2: {
    corrections: [
      {
        category: "lexik",
        original: "Das Problem ist sehr groß.",
        suggestion: "Das Problem ist erheblich / beträchtlich.",
        explanation: "Auf B2-Niveau empfiehlt sich ein reichhaltigerer Wortschatz. 'Erheblich' oder 'beträchtlich' sind präziser.",
        accuracy: 75,
        startIndex: 15,
        endIndex: 24,
      },
    ],
    correctedText: "Das Problem ist erheblich.",
    feedback: "Solide Grammatik. Erweitern Sie Ihren Wortschatz für mehr Ausdrucksstärke.",
    estimatedLevel: "B2",
    scores: { osd: "B2", grammarErrors: 0, vocabularyGrade: 8, suggestionsCount: 1 },
  },
  C1: {
    corrections: [
      {
        category: "koharenz",
        original: "Angesichts der Tatsache, dass die Wirtschaft wächst, sind die Aussichten positiv.",
        suggestion: "Angesichts des Wirtschaftswachstums sind die Aussichten positiv.",
        explanation: "Auf C1-Niveau wird Nominalisierung bevorzugt, um Texte prägnanter zu gestalten.",
        accuracy: 70,
        startIndex: 0,
        endIndex: 79,
      },
    ],
    correctedText: "Angesichts des Wirtschaftswachstums sind die Aussichten positiv.",
    feedback: "Ausgezeichnete Grammatik. Nominalisierungen verleihen dem Text mehr Eleganz.",
    estimatedLevel: "C1",
    scores: { osd: "C1", grammarErrors: 0, vocabularyGrade: 9, suggestionsCount: 1 },
  },
  C2: {
    corrections: [],
    correctedText: undefined,
    feedback: "Hervorragend. Der Text entspricht muttersprachlichem Niveau.",
    estimatedLevel: "C2",
    scores: { osd: "C2", grammarErrors: 0, vocabularyGrade: 10, suggestionsCount: 0 },
  },
};

/* ------------------------------------------------------------------ */
/*  Adapter                                                           */
/* ------------------------------------------------------------------ */

export class MockCorrectionAdapter implements TextCorrectionAdapter {
  readonly provider = "mock" as const;
  private readonly config: MockLLMConfig;

  constructor(config: MockLLMConfig = { provider: "mock", enabled: true }) {
    this.config = config;
  }

  async isReady(): Promise<boolean> {
    return this.config.enabled;
  }

  async correctText(options: TextCorrectionOptions): Promise<TextCorrectionResult> {
    await this.delay(this.config.simulatedLatencyMs ?? 800);
    return MOCK_CORRECTIONS_BY_LEVEL[options.level];
  }

  async lookupVocabulary(options: VocabularyLookupOptions): Promise<VocabularyEntry | null> {
    await this.delay(this.config.simulatedLatencyMs ?? 400);

    // Check curated mock data first
    const exact = MOCK_VOCABULARY[options.word];
    if (exact) return exact;

    // Generate a plausible mock entry for unknown words
    return {
      word: options.word,
      partOfSpeech: "Nomen (n.)",
      translationEn: `[Mock] Translation of "${options.word}"`,
      translationFr: `[Mock] Traduction de "${options.word}"`,
      synonyms: [],
      example: `Das ${options.word} ist ein wichtiges Konzept.`,
    };
  }

  async generateQuestions(options: ComprehensionQuestionOptions): Promise<readonly ComprehensionQuestion[]> {
    await this.delay(this.config.simulatedLatencyMs ?? 1000);
    const count = options.count ?? 3;

    const mockQuestions: ComprehensionQuestion[] = [
      {
        question: "Worum geht es in diesem Text hauptsächlich?",
        type: "open",
        correctAnswer: "Der Text handelt von einem wichtigen Thema.",
      },
      {
        question: "Welche Aussage entspricht dem Text?",
        type: "multiple-choice",
        options: [
          "Der Text beschreibt ein historisches Ereignis.",
          "Der Text erklärt ein wissenschaftliches Konzept.",
          "Der Text erzählt eine persönliche Geschichte.",
          "Der Text gibt praktische Ratschläge.",
        ],
        correctAnswer: "Der Text erklärt ein wissenschaftliches Konzept.",
      },
      {
        question: "Der Text ist für Anfänger geeignet.",
        type: "true-false",
        options: ["Wahr", "Falsch"],
        correctAnswer: "Falsch",
      },
    ];

    return mockQuestions.slice(0, count);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

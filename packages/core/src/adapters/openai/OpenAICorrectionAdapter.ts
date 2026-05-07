/**
 * OpenAI Text Correction Adapter
 *
 * Grammar correction, vocabulary lookup, and comprehension question generation
 * using the OpenAI Chat Completions API (GPT-4o recommended).
 *
 * All prompts are engineered for German language learning at the specified
 * CECRL level, following OSD and Goethe-Institut standards.
 *
 * SECURITY: Must be called exclusively from Next.js Server Actions.
 */

import type { TextCorrectionAdapter, TextCorrectionOptions, TextCorrectionResult, VocabularyLookupOptions, ComprehensionQuestionOptions } from "../interfaces/TextCorrectionAdapter";
import { CorrectionError } from "../interfaces/TextCorrectionAdapter";
import type { VocabularyEntry, ComprehensionQuestion, CorrectionSuggestion } from "../../types/components";
import type { OpenAILLMConfig } from "../../types/providers";
import type { CECRLLevel } from "../../types/cecrl";

const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";

export class OpenAICorrectionAdapter implements TextCorrectionAdapter {
  readonly provider = "openai" as const;
  private readonly config: OpenAILLMConfig;

  constructor(config: OpenAILLMConfig) {
    this.config = config;
  }

  async isReady(): Promise<boolean> {
    return Boolean(this.config.apiKey?.trim()) && this.config.enabled;
  }

  async correctText(options: TextCorrectionOptions): Promise<TextCorrectionResult> {
    const systemPrompt = this.buildCorrectionSystemPrompt(options.level, options.feedbackLocale ?? "de");
    const userPrompt = `Analysiere folgenden deutschen Text:\n\n"${options.text}"`;

    const raw = await this.callChatAPI(systemPrompt, userPrompt, options.text);

    try {
      const parsed = JSON.parse(raw);
      return {
        corrections: parsed.corrections ?? [],
        scores: options.includeScores ? parsed.scores : undefined,
        correctedText: parsed.correctedText,
        feedback: parsed.feedback,
        estimatedLevel: parsed.estimatedLevel,
      };
    } catch {
      throw new CorrectionError(
        "Failed to parse correction response from OpenAI.",
        "UNKNOWN",
        "openai"
      );
    }
  }

  async lookupVocabulary(options: VocabularyLookupOptions): Promise<VocabularyEntry | null> {
    const systemPrompt = `Du bist ein Experte für deutsche Lexikographie auf ${options.level}-Niveau.
Antworte ausschließlich mit einem JSON-Objekt im folgenden Format:
{
  "word": string,
  "partOfSpeech": string,
  "translationEn": string,
  "translationFr": string,
  "synonyms": string[],
  "example": string
}`;

    const userPrompt = options.context
      ? `Erkläre das Wort "${options.word}" im Kontext: "${options.context}"`
      : `Erkläre das Wort "${options.word}"`;

    const raw = await this.callChatAPI(systemPrompt, userPrompt, options.word);

    try {
      return JSON.parse(raw) as VocabularyEntry;
    } catch {
      return null;
    }
  }

  async generateQuestions(options: ComprehensionQuestionOptions): Promise<readonly ComprehensionQuestion[]> {
    const count = options.count ?? 3;
    const types = options.types ?? ["open", "multiple-choice", "true-false"];

    const systemPrompt = `Du bist ein Deutschlehrer auf ${options.level}-Niveau nach Goethe-Institut-Standards.
Erstelle ${count} Verständnisfragen zum folgenden Text.
Verwende diese Fragetypen: ${types.join(", ")}.
Antworte ausschließlich mit einem JSON-Array:
[{ "question": string, "type": "open"|"multiple-choice"|"true-false", "options": string[]|null, "correctAnswer": string }]`;

    const userPrompt = `Text:\n\n"${options.text}"`;

    const raw = await this.callChatAPI(systemPrompt, userPrompt, options.text);

    try {
      return JSON.parse(raw) as ComprehensionQuestion[];
    } catch {
      return [];
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Private Helpers                                                 */
  /* ---------------------------------------------------------------- */

  private buildCorrectionSystemPrompt(level: CECRLLevel, locale: string): string {
    const feedbackLang = locale === "fr" ? "Französisch" : locale === "en" ? "Englisch" : "Deutsch";
    const levelDescriptions: Record<CECRLLevel, string> = {
      A1: "Anfänger (einfache Sätze, Grundvokabular)",
      A2: "Grundlegende Kenntnisse (alltägliche Ausdrücke)",
      B1: "Mittelstufe (klare Standardsprache)",
      B2: "Obere Mittelstufe (komplexe Texte)",
      C1: "Fortgeschritten (anspruchsvolle Texte)",
      C2: "Muttersprachliches Niveau",
    };

    return `Du bist ein Experte für deutsche Grammatik und Stilistik auf ${level}-Niveau (${levelDescriptions[level]}).
Analysiere den Text und antworte ausschließlich mit einem JSON-Objekt:
{
  "corrections": [
    {
      "category": "grammatik"|"lexik"|"koharenz"|"orthographie",
      "original": string,
      "suggestion": string,
      "explanation": string (auf ${feedbackLang}),
      "accuracy": number (0-100),
      "startIndex": number,
      "endIndex": number
    }
  ],
  "correctedText": string,
  "feedback": string (auf ${feedbackLang}, max 2 Sätze),
  "estimatedLevel": "A1"|"A2"|"B1"|"B2"|"C1"|"C2",
  "scores": {
    "osd": string,
    "grammarErrors": number,
    "vocabularyGrade": number,
    "suggestionsCount": number
  }
}
Passe die Komplexität der Erklärungen dem ${level}-Niveau an.`;
  }

  private async callChatAPI(systemPrompt: string, userPrompt: string, _context: string): Promise<string> {
    if (!this.config.apiKey) {
      throw new CorrectionError("OpenAI API key is missing.", "API_KEY_MISSING", "openai");
    }

    let response: Response;
    try {
      response = await fetch(this.config.baseUrl ?? OPENAI_CHAT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          max_tokens: this.config.maxTokens ?? 2048,
          temperature: this.config.temperature ?? 0.2,
          response_format: { type: "json_object" },
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs ?? 30_000),
      });
    } catch (err) {
      throw new CorrectionError(
        `Network error contacting OpenAI: ${(err as Error).message}`,
        "NETWORK_ERROR",
        "openai",
        true
      );
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      if (response.status === 401) {
        throw new CorrectionError("OpenAI API key is invalid.", "API_KEY_INVALID", "openai");
      }
      if (response.status === 429) {
        throw new CorrectionError("OpenAI rate limit exceeded.", "RATE_LIMIT_EXCEEDED", "openai", true);
      }
      throw new CorrectionError(`OpenAI error ${response.status}: ${body}`, "UNKNOWN", "openai");
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content ?? "{}";
  }
}

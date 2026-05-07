/**
 * OpenAI TTS Adapter
 *
 * Text-to-Speech adapter using the OpenAI Audio API (tts-1 / tts-1-hd).
 *
 * SECURITY: Must be called exclusively from Next.js Server Actions.
 * See /security/ServerActionBridge.ts.
 */

import type { TTSSynthesizeOptions, TTSResult, VoiceInfo } from "../../types/ai";
import type { AccentRegion } from "../../types/dach";
import type { SpeechSynthesisAdapter } from "../interfaces/SpeechSynthesisAdapter";
import { SynthesisError } from "../interfaces/SpeechSynthesisAdapter";
import type { OpenAITTSConfig } from "../../types/providers";

const OPENAI_TTS_URL = "https://api.openai.com/v1/audio/speech";

export class OpenAITTSAdapter implements SpeechSynthesisAdapter {
  readonly provider = "openai" as const;
  private readonly config: OpenAITTSConfig;

  constructor(config: OpenAITTSConfig) {
    this.config = config;
  }

  async isReady(): Promise<boolean> {
    return Boolean(this.config.apiKey?.trim()) && this.config.enabled;
  }

  async synthesize(options: TTSSynthesizeOptions): Promise<TTSResult> {
    if (!this.config.apiKey) {
      throw new SynthesisError(
        "OpenAI API key is missing.",
        "API_KEY_MISSING",
        "openai"
      );
    }

    let response: Response;
    try {
      response = await fetch(this.config.baseUrl ?? OPENAI_TTS_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.config.model,
          input: options.text,
          voice: this.config.voice,
          response_format: this.config.responseFormat ?? "mp3",
          speed: Math.min(Math.max(options.speed, 0.25), 4.0), // OpenAI clamps to 0.25–4.0
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs ?? 15_000),
      });
    } catch (err) {
      throw new SynthesisError(
        `Network error contacting OpenAI TTS: ${(err as Error).message}`,
        "NETWORK_ERROR",
        "openai",
        true
      );
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      if (response.status === 401) {
        throw new SynthesisError("OpenAI API key is invalid.", "API_KEY_INVALID", "openai");
      }
      if (response.status === 429) {
        throw new SynthesisError("OpenAI rate limit exceeded.", "RATE_LIMIT_EXCEEDED", "openai", true);
      }
      throw new SynthesisError(`OpenAI TTS error ${response.status}: ${body}`, "UNKNOWN", "openai");
    }

    const audioData = await response.arrayBuffer();
    const fmt = this.config.responseFormat ?? "mp3";
    const mimeMap: Record<string, string> = {
      mp3: "audio/mpeg",
      opus: "audio/ogg; codecs=opus",
      aac: "audio/aac",
      flac: "audio/flac",
      wav: "audio/wav",
      pcm: "audio/pcm",
    };

    return {
      audioData,
      mimeType: mimeMap[fmt] ?? "audio/mpeg",
      duration: 0,
    };
  }

  async getVoices(_accent: AccentRegion): Promise<readonly VoiceInfo[]> {
    // OpenAI voices are not accent-specific; return all available voices
    const voices: readonly string[] = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];
    return voices.map((v) => ({
      id: v,
      name: `OpenAI — ${v}`,
      accent: _accent,
      gender: "neutral" as const,
    }));
  }
}

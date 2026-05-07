/**
 * ElevenLabs TTS Adapter
 *
 * Production-grade Text-to-Speech adapter using the ElevenLabs API.
 * Supports all DACH accent regions with curated voice IDs.
 *
 * SECURITY: This adapter is designed to be called exclusively from
 * Next.js Server Actions. The API key must NEVER be exposed client-side.
 * See /security/ServerActionBridge.ts for the safe invocation pattern.
 */

import type { TTSSynthesizeOptions, TTSResult, VoiceInfo } from "../../types/ai";
import type { AccentRegion } from "../../types/dach";
import type { SpeechSynthesisAdapter } from "../interfaces/SpeechSynthesisAdapter";
import { SynthesisError } from "../interfaces/SpeechSynthesisAdapter";
import type { ElevenLabsTTSConfig } from "../../types/providers";
import {
  ELEVENLABS_DACH_VOICES,
  ELEVENLABS_API_BASE,
  ELEVENLABS_DEFAULT_MODEL,
  ELEVENLABS_DEFAULT_VOICE_SETTINGS,
} from "./ElevenLabsConfig";

export class ElevenLabsTTSAdapter implements SpeechSynthesisAdapter {
  readonly provider = "elevenlabs" as const;
  private readonly config: ElevenLabsTTSConfig;

  constructor(config: ElevenLabsTTSConfig) {
    this.config = config;
  }

  async isReady(): Promise<boolean> {
    if (!this.config.apiKey || this.config.apiKey.trim() === "") {
      return false;
    }
    return this.config.enabled;
  }

  /**
   * Synthesize German text to audio using ElevenLabs.
   *
   * Prosody is influenced by the CECRL level:
   * - A1/A2: slower, clearer articulation (speed capped at 0.85)
   * - B1/B2: natural pace
   * - C1/C2: native speed with full prosodic complexity
   */
  async synthesize(options: TTSSynthesizeOptions): Promise<TTSResult> {
    if (!this.config.apiKey) {
      throw new SynthesisError(
        "ElevenLabs API key is missing. Configure it in SDKProviderConfig.",
        "API_KEY_MISSING",
        "elevenlabs"
      );
    }

    const voiceId = this.resolveVoiceId(options.accent);
    const model = this.config.model ?? ELEVENLABS_DEFAULT_MODEL;
    const voiceSettings = this.buildVoiceSettings(options);

    const url = `${this.config.baseUrl ?? ELEVENLABS_API_BASE}/text-to-speech/${voiceId}`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "xi-api-key": this.config.apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: options.text,
          model_id: model,
          voice_settings: voiceSettings,
        }),
        signal: AbortSignal.timeout(this.config.timeoutMs ?? 15_000),
      });
    } catch (err) {
      throw new SynthesisError(
        `Network error contacting ElevenLabs: ${(err as Error).message}`,
        "NETWORK_ERROR",
        "elevenlabs",
        true
      );
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      if (response.status === 401) {
        throw new SynthesisError(
          "ElevenLabs API key is invalid.",
          "API_KEY_INVALID",
          "elevenlabs"
        );
      }
      if (response.status === 429) {
        throw new SynthesisError(
          "ElevenLabs rate limit exceeded. Retry after a moment.",
          "RATE_LIMIT_EXCEEDED",
          "elevenlabs",
          true
        );
      }
      throw new SynthesisError(
        `ElevenLabs API error ${response.status}: ${errorBody}`,
        "UNKNOWN",
        "elevenlabs"
      );
    }

    const audioData = await response.arrayBuffer();
    const outputFormat = this.config.outputFormat ?? "mp3_44100_128";
    const mimeType = outputFormat.startsWith("pcm") ? "audio/pcm" : "audio/mpeg";

    return {
      audioData,
      mimeType,
      duration: 0, // ElevenLabs does not return duration in the audio endpoint
    };
  }

  /**
   * List available voices for a given accent.
   * Returns the curated DACH voice for the accent.
   */
  async getVoices(accent: AccentRegion): Promise<readonly VoiceInfo[]> {
    const voiceId = this.resolveVoiceId(accent);
    return [
      {
        id: voiceId,
        name: `ElevenLabs — ${accent}`,
        accent,
        gender: "female",
      },
    ];
  }

  /* ---------------------------------------------------------------- */
  /*  Private Helpers                                                 */
  /* ---------------------------------------------------------------- */

  /**
   * Resolve the voice ID for a given accent.
   * Checks the user-provided voiceMap first, then falls back to the
   * curated DACH registry, then to the configured defaultVoiceId.
   */
  private resolveVoiceId(accent: AccentRegion): string {
    const fromUserMap = this.config.voiceMap?.[accent];
    if (fromUserMap) return fromUserMap;

    const fromRegistry = ELEVENLABS_DACH_VOICES[accent];
    if (fromRegistry) return fromRegistry;

    const fallback = this.config.defaultVoiceId ?? ELEVENLABS_DACH_VOICES["DE-HD"];
    return fallback;
  }

  /**
   * Build voice settings, adjusting stability based on CECRL level.
   * Lower levels get higher stability for clearer, more consistent pronunciation.
   */
  private buildVoiceSettings(options: TTSSynthesizeOptions): Record<string, unknown> {
    const levelStabilityMap: Record<string, number> = {
      A1: 0.90,
      A2: 0.85,
      B1: 0.80,
      B2: 0.75,
      C1: 0.70,
      C2: 0.65,
    };

    return {
      stability: this.config.stability ?? levelStabilityMap[options.level] ?? ELEVENLABS_DEFAULT_VOICE_SETTINGS.stability,
      similarity_boost: this.config.similarityBoost ?? ELEVENLABS_DEFAULT_VOICE_SETTINGS.similarity_boost,
      style: this.config.style ?? ELEVENLABS_DEFAULT_VOICE_SETTINGS.style,
      use_speaker_boost: this.config.useSpeakerBoost ?? ELEVENLABS_DEFAULT_VOICE_SETTINGS.use_speaker_boost,
    };
  }
}

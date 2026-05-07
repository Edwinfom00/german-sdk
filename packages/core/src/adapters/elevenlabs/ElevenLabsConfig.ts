/**
 * ElevenLabs Voice Configuration for DACH Accents
 *
 * Curated voice IDs for German-speaking regions.
 * These are production-grade voices selected for linguistic authenticity.
 *
 * Voice IDs are stable ElevenLabs identifiers — they do not change.
 * Update this map to swap voices without touching any other file.
 */

import type { AccentRegion } from "../../types/dach";

/** Curated ElevenLabs voice IDs for DACH regions */
export const ELEVENLABS_DACH_VOICES: Readonly<Record<AccentRegion, string>> = Object.freeze({
  // Deutschland
  "DE-HD": "XB0fDUnXU5powFXDhCwa",  // Charlotte — Hochdeutsch, clear and professional
  "DE-BY": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch (no native Bavarian voice)
  "DE-BE": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch
  "DE-HH": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch
  "DE-SN": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch
  "DE-NW": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch

  // Österreich
  "AT-VIE": "pFZP5JQG7iQjIQuC4Bku",  // Lily — Austrian accent
  "AT-STM": "pFZP5JQG7iQjIQuC4Bku",  // Fallback to Austrian
  "AT-TIR": "pFZP5JQG7iQjIQuC4Bku",  // Fallback to Austrian
  "AT-SBG": "pFZP5JQG7iQjIQuC4Bku",  // Fallback to Austrian

  // Schweiz
  "CH-ZH": "jBpfuIE2acCO8z3wKNLl",  // Gigi — Swiss German
  "CH-BE": "jBpfuIE2acCO8z3wKNLl",  // Fallback to Swiss
  "CH-BS": "jBpfuIE2acCO8z3wKNLl",  // Fallback to Swiss
  "CH-GR": "jBpfuIE2acCO8z3wKNLl",  // Fallback to Swiss

  // Liechtenstein, Luxembourg, Belgium
  "LI-VA": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch
  "LU-LU": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch
  "BE-EU": "XB0fDUnXU5powFXDhCwa",  // Fallback to Hochdeutsch
});

/** ElevenLabs API base URL */
export const ELEVENLABS_API_BASE = "https://api.elevenlabs.io/v1";

/** Default ElevenLabs model for German — best quality */
export const ELEVENLABS_DEFAULT_MODEL = "eleven_multilingual_v2";

/** Default voice settings optimized for language learning */
export const ELEVENLABS_DEFAULT_VOICE_SETTINGS = Object.freeze({
  stability: 0.75,        // High stability for consistent pronunciation
  similarity_boost: 0.85, // High similarity for authentic accent
  style: 0.0,             // Neutral style for educational content
  use_speaker_boost: true,
});

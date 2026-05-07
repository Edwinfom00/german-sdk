"use client";

import React, { createContext, useContext, useMemo } from "react";
import type { GermanSDKConfig, SDKProviderConfig } from "@edwinfom/german-core";
import { GermanAIEngine } from "@edwinfom/german-core";

/* ------------------------------------------------------------------ */
/*  Context                                                           */
/* ------------------------------------------------------------------ */

/**
 * Internal context value for the German SDK.
 * Exposes the resolved AI engine and the SDK config.
 */
interface GermanContextValue {
  config: GermanSDKConfig;
  ai: GermanAIEngine;
}

const GermanContext = createContext<GermanContextValue | null>(null);

/**
 * Hook to access German SDK context.
 * @throws Error if used outside of <GermanProvider>
 */
export function useGermanSDK(): GermanContextValue {
  const ctx = useContext(GermanContext);
  if (!ctx) {
    throw new Error(
      "useGermanSDK must be used within a <GermanProvider>. " +
        "Wrap your component tree with <GermanProvider> to use German SDK components."
    );
  }
  return ctx;
}

/* ------------------------------------------------------------------ */
/*  Props                                                             */
/* ------------------------------------------------------------------ */

export interface GermanProviderProps {
  children: React.ReactNode;
  /**
   * UI/UX configuration: default level, accent, theme, locale.
   */
  config?: GermanSDKConfig;
  /**
   * AI provider configuration.
   * Omit entirely for full mock mode (no API keys required).
   *
   * @example — ElevenLabs TTS + OpenAI correction
   * ```ts
   * providers={{
   *   tts: { provider: "elevenlabs", apiKey: process.env.ELEVENLABS_API_KEY, model: "eleven_multilingual_v2", enabled: true },
   *   llm: { provider: "openai", apiKey: process.env.OPENAI_API_KEY, model: "gpt-4o", enabled: true },
   * }}
   * ```
   *
   * @example — Full mock mode (playground / docs)
   * ```ts
   * // No providers prop needed — smart mocks are the default
   * <GermanProvider config={{ defaultLevel: "B1" }}>
   * ```
   */
  providers?: SDKProviderConfig;
}

/* ------------------------------------------------------------------ */
/*  Provider                                                          */
/* ------------------------------------------------------------------ */

/**
 * GermanProvider — Root provider for all German SDK components.
 *
 * Wraps your application or component tree to provide:
 * - AI adapter injection (TTS, STT, correction)
 * - Theme and locale configuration
 * - Default CECRL level and accent settings
 *
 * @example
 * ```tsx
 * import { GermanProvider, Horen } from '@edwinfom/german-ui';
 * import '@edwinfom/german-ui/styles.css';
 *
 * function App() {
 *   return (
 *     <GermanProvider config={{ defaultLevel: 'B1', theme: 'dark' }}>
 *       <Horen text="Guten Tag!" level="B1" />
 *     </GermanProvider>
 *   );
 * }
 * ```
 */
export function GermanProvider({
  children,
  config = {},
  providers,
}: GermanProviderProps) {
  const resolvedConfig: GermanSDKConfig = useMemo(
    () => ({
      defaultLevel: "A1",
      defaultAccent: "DE-HD",
      theme: "dark",
      uiLocale: "de",
      debug: false,
      ...config,
    }),
    [config]
  );

  // GermanAIEngine.create() resolves providers to concrete adapters.
  // If `providers` is undefined, all adapters fall back to smart mocks.
  const aiEngine = useMemo(
    () => GermanAIEngine.create(providers),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // providers is intentionally stable — recreating the engine on every render would be wasteful
  );

  const contextValue = useMemo<GermanContextValue>(
    () => ({ config: resolvedConfig, ai: aiEngine }),
    [resolvedConfig, aiEngine]
  );

  const theme =
    resolvedConfig.theme === "system"
      ? typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : resolvedConfig.theme;

  return (
    <GermanContext.Provider value={contextValue}>
      <div className="gdk-root" data-gdk-theme={theme}>
        {children}
      </div>
    </GermanContext.Provider>
  );
}

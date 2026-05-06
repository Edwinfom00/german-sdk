"use client";

import React, { createContext, useContext, useMemo } from "react";
import type { GermanSDKConfig, TTSAdapter, STTAdapter, LLMAdapter } from "@edwinfom/german-core";
import { GermanAIEngine } from "@edwinfom/german-core";

/**
 * Internal context value for the German SDK
 */
interface GermanContextValue {
  config: GermanSDKConfig;
  ai: GermanAIEngine;
}

const GermanContext = createContext<GermanContextValue | null>(null);

/**
 * Hook to access German SDK context
 * @throws Error if used outside of GermanProvider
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

/**
 * Props for the GermanProvider component
 */
export interface GermanProviderProps {
  children: React.ReactNode;
  /** SDK configuration including API keys, defaults, and theme */
  config?: GermanSDKConfig;
  /** Custom TTS adapter instance */
  ttsAdapter?: TTSAdapter;
  /** Custom STT adapter instance */
  sttAdapter?: STTAdapter;
  /** Custom LLM adapter instance */
  llmAdapter?: LLMAdapter;
}

/**
 * GermanProvider — Root provider for all German SDK components
 *
 * Wraps your application or component tree to provide:
 * - API key management
 * - AI adapter injection
 * - Theme and locale configuration
 * - Default CECRL level and accent settings
 *
 * @example
 * ```tsx
 * import { GermanProvider } from '@edwinfom/german-ui';
 * import '@edwinfom/german-ui/styles.css';
 *
 * function App() {
 *   return (
 *     <GermanProvider config={{ defaultLevel: 'B1', theme: 'dark' }}>
 *       <Horen text="Guten Tag!" level="A1" />
 *     </GermanProvider>
 *   );
 * }
 * ```
 */
export function GermanProvider({
  children,
  config = {},
  ttsAdapter,
  sttAdapter,
  llmAdapter,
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

  const aiEngine = useMemo(() => {
    return new GermanAIEngine({
      ttsProvider: ttsAdapter,
      sttProvider: sttAdapter,
      llmProvider: llmAdapter,
    });
  }, [ttsAdapter, sttAdapter, llmAdapter]);

  const contextValue = useMemo<GermanContextValue>(
    () => ({
      config: resolvedConfig,
      ai: aiEngine,
    }),
    [resolvedConfig, aiEngine]
  );

  const theme = resolvedConfig.theme === "system"
    ? (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : resolvedConfig.theme;

  return (
    <GermanContext.Provider value={contextValue}>
      <div className="gdk-root" data-gdk-theme={theme}>
        {children}
      </div>
    </GermanContext.Provider>
  );
}

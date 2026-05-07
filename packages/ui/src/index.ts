/**
 * @edwinfom/german-ui
 *
 * Premium AI-powered React components for German language learning.
 * Supports Hören, Sprechen, Schreiben, and Lesen exercises
 * conforming to OSD/Goethe-Institut standards.
 *
 * @example
 * ```tsx
 * import { GermanProvider, Horen } from '@edwinfom/german-ui';
 * import '@edwinfom/german-ui/styles.css';
 *
 * function App() {
 *   return (
 *     <GermanProvider>
 *       <Horen text="Guten Tag!" level="A1" />
 *     </GermanProvider>
 *   );
 * }
 * ```
 */

// Styles (users must import separately: import '@edwinfom/german-ui/styles.css')
import "./styles/index.css";

// Provider
export { GermanProvider, useGermanSDK } from "./provider/GermanProvider";
export type { GermanProviderProps } from "./provider/GermanProvider";

// Components
export { Horen } from "./horen";
export { Sprechen } from "./sprechen/Sprechen";
export { Schreiben } from "./schreiben/Schreiben";

// Re-export core types for convenience
export type {
  CECRLLevel,
  AccentRegion,
  HorenProps,
  SprechenProps,
  SchreibenProps,
  PlaybackSpeed,
  GermanSDKConfig,
} from "@edwinfom/german-core";

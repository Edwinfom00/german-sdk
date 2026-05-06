/**
 * CECRL (CEFR) Language Proficiency Levels
 * Common European Framework of Reference for Languages
 *
 * Used across all German SDK components to define difficulty levels
 * consistent with Goethe-Institut and ÖSD examination standards.
 */

/** Standard CECRL levels from beginner (A1) to mastery (C2) */
export type CECRLLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

/** Metadata associated with each CECRL level */
export interface CECRLLevelMeta {
  /** The CECRL level identifier */
  level: CECRLLevel;
  /** Human-readable label in German */
  labelDe: string;
  /** Human-readable label in English */
  labelEn: string;
  /** Human-readable label in French */
  labelFr: string;
  /** Descriptive subtitle */
  description: string;
  /** Associated color for UI display (CSS variable reference) */
  color: string;
}

/** Complete metadata for all CECRL levels */
export const CECRL_LEVELS: Record<CECRLLevel, CECRLLevelMeta> = {
  A1: {
    level: "A1",
    labelDe: "Anfänger",
    labelEn: "Beginner",
    labelFr: "Débutant",
    description: "Breakthrough / Einstieg",
    color: "var(--gdk-level-a1)",
  },
  A2: {
    level: "A2",
    labelDe: "Grundlegende Kenntnisse",
    labelEn: "Elementary",
    labelFr: "Élémentaire",
    description: "Waystage / Grundlagen",
    color: "var(--gdk-level-a2)",
  },
  B1: {
    level: "B1",
    labelDe: "Fortgeschrittene Sprachverwendung",
    labelEn: "Intermediate",
    labelFr: "Intermédiaire",
    description: "Threshold / Mittelstufe",
    color: "var(--gdk-level-b1)",
  },
  B2: {
    level: "B2",
    labelDe: "Selbständige Sprachverwendung",
    labelEn: "Upper Intermediate",
    labelFr: "Intermédiaire avancé",
    description: "Vantage / Selbständig",
    color: "var(--gdk-level-b2)",
  },
  C1: {
    level: "C1",
    labelDe: "Fachkundige Sprachkenntnisse",
    labelEn: "Advanced",
    labelFr: "Avancé",
    description: "Effective Proficiency / Kompetent",
    color: "var(--gdk-level-c1)",
  },
  C2: {
    level: "C2",
    labelDe: "Annähernd muttersprachliche Kenntnisse",
    labelEn: "Mastery",
    labelFr: "Maîtrise",
    description: "Mastery / Muttersprachlich",
    color: "var(--gdk-level-c2)",
  },
};

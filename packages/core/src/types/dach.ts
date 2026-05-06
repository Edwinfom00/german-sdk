/**
 * DACH Region System
 * Deutschland (D), Austria (A), Confoederatio Helvetica (CH)
 *
 * Defines all German-speaking regions and their accent/dialect variants
 * for voice synthesis and speech recognition.
 */

/** Top-level DACH country codes */
export type DACHCountry = "DE" | "AT" | "CH" | "LI" | "LU" | "BE";

/** Specific regional accent codes */
export type AccentRegion =
  | "DE-HD"   // Hochdeutsch (Standard)
  | "DE-BY"   // Bayern (Bavaria)
  | "DE-BE"   // Berlin
  | "DE-HH"   // Hamburg
  | "DE-SN"   // Sachsen (Saxony)
  | "DE-NW"   // Nordrhein-Westfalen
  | "AT-VIE"  // Wien (Vienna)
  | "AT-STM"  // Steiermark (Styria)
  | "AT-TIR"  // Tirol
  | "AT-SBG"  // Salzburg
  | "CH-ZH"   // Zürich
  | "CH-BE"   // Bern
  | "CH-BS"   // Basel
  | "CH-GR"   // Graubünden
  | "LI-VA"   // Vaduz (Liechtenstein)
  | "LU-LU"   // Luxembourg
  | "BE-EU"   // Eupen (Belgium)
  ;

/** Metadata for a specific regional accent */
export interface AccentMeta {
  /** Region code */
  code: AccentRegion;
  /** Country code */
  country: DACHCountry;
  /** City/region name in German */
  nameDe: string;
  /** City/region name in English */
  nameEn: string;
  /** Flag emoji */
  flag: string;
  /** BCP 47 locale tag for speech APIs */
  locale: string;
  /** Whether this accent is widely supported by TTS providers */
  widelySupported: boolean;
}

/** Registry of all supported accents */
export const ACCENT_REGISTRY: Record<string, AccentMeta> = {
  "DE-HD": {
    code: "DE-HD",
    country: "DE",
    nameDe: "Hochdeutsch",
    nameEn: "Standard German",
    flag: "🇩🇪",
    locale: "de-DE",
    widelySupported: true,
  },
  "DE-BY": {
    code: "DE-BY",
    country: "DE",
    nameDe: "Bayerisch",
    nameEn: "Bavarian",
    flag: "🇩🇪",
    locale: "de-DE",
    widelySupported: false,
  },
  "DE-BE": {
    code: "DE-BE",
    country: "DE",
    nameDe: "Berlinerisch",
    nameEn: "Berlin German",
    flag: "🇩🇪",
    locale: "de-DE",
    widelySupported: false,
  },
  "AT-VIE": {
    code: "AT-VIE",
    country: "AT",
    nameDe: "Österreichisch (Wien)",
    nameEn: "Austrian (Vienna)",
    flag: "🇦🇹",
    locale: "de-AT",
    widelySupported: true,
  },
  "AT-STM": {
    code: "AT-STM",
    country: "AT",
    nameDe: "Steirisch",
    nameEn: "Styrian",
    flag: "🇦🇹",
    locale: "de-AT",
    widelySupported: false,
  },
  "AT-TIR": {
    code: "AT-TIR",
    country: "AT",
    nameDe: "Tirolerisch",
    nameEn: "Tyrolean",
    flag: "🇦🇹",
    locale: "de-AT",
    widelySupported: false,
  },
  "CH-ZH": {
    code: "CH-ZH",
    country: "CH",
    nameDe: "Zürichdeutsch",
    nameEn: "Zurich German",
    flag: "🇨🇭",
    locale: "de-CH",
    widelySupported: true,
  },
  "CH-BE": {
    code: "CH-BE",
    country: "CH",
    nameDe: "Berndeutsch",
    nameEn: "Bernese German",
    flag: "🇨🇭",
    locale: "de-CH",
    widelySupported: false,
  },
  "LI-VA": {
    code: "LI-VA",
    country: "LI" as DACHCountry,
    nameDe: "Liechtensteinerisch",
    nameEn: "Liechtenstein German",
    flag: "🇱🇮",
    locale: "de-LI",
    widelySupported: false,
  },
  "LU-LU": {
    code: "LU-LU",
    country: "LU",
    nameDe: "Luxemburgisch",
    nameEn: "Luxembourgish",
    flag: "🇱🇺",
    locale: "de-LU",
    widelySupported: false,
  },
};

/**
 * Get accents filtered by country
 */
export function getAccentsByCountry(country: DACHCountry): AccentMeta[] {
  return Object.values(ACCENT_REGISTRY).filter((a) => a.country === country);
}

/**
 * Get only widely supported accents (guaranteed to work with major TTS providers)
 */
export function getSupportedAccents(): AccentMeta[] {
  return Object.values(ACCENT_REGISTRY).filter((a) => a.widelySupported);
}

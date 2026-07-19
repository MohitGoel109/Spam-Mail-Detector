export type ThemeId =
  | "inferno"
  | "thunder"
  | "abyss"
  | "verdant"
  | "frost"
  | "radiant"
  | "sakura";

export type Mode = "light" | "dark";

export interface ThemeTokens {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  tagline: string;
  swatch: string; // representative color for the picker UI
  displayFont: string; // heading/display font stack
  bodyFont: string; // body copy font stack
  light: ThemeTokens;
  dark: ThemeTokens;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  inferno: {
    id: "inferno",
    label: "Inferno",
    tagline: "Blazing Fist",
    swatch: "#ff4d1a",
    displayFont: "'Bebas Neue', 'Teko', sans-serif",
    bodyFont: "'Rajdhani', sans-serif",
    dark: {
      bg: "#170905",
      surface: "#231009",
      surfaceAlt: "#2e150c",
      border: "#5a2716",
      text: "#fff1ea",
      textMuted: "#c99a87",
      primary: "#ff4d1a",
      primarySoft: "#ff8a5c",
      secondary: "#ffb703",
      accent: "#ff2d55",
      success: "#5fd068",
      warning: "#ffb703",
      danger: "#ff3b3b",
    },
    light: {
      bg: "#fff6f2",
      surface: "#ffffff",
      surfaceAlt: "#ffe8dd",
      border: "#ffceb8",
      text: "#2a120a",
      textMuted: "#8a5240",
      primary: "#e8420a",
      primarySoft: "#ff8a5c",
      secondary: "#e08e00",
      accent: "#e0164a",
      success: "#1f9e42",
      warning: "#c97c00",
      danger: "#d92626",
    },
  },
  thunder: {
    id: "thunder",
    label: "Thunder",
    tagline: "Raijin's Roar",
    swatch: "#ffd60a",
    displayFont: "'Teko', sans-serif",
    bodyFont: "'Rajdhani', sans-serif",
    dark: {
      bg: "#08090f",
      surface: "#13151f",
      surfaceAlt: "#1a1d2b",
      border: "#2e3350",
      text: "#f2f4ff",
      textMuted: "#9aa0c7",
      primary: "#ffd60a",
      primarySoft: "#ffe873",
      secondary: "#4cc9f0",
      accent: "#7b2ff7",
      success: "#4ade80",
      warning: "#ffd60a",
      danger: "#ff4d6d",
    },
    light: {
      bg: "#f7f8ff",
      surface: "#ffffff",
      surfaceAlt: "#ecefff",
      border: "#c9cdf7",
      text: "#10101f",
      textMuted: "#585c85",
      primary: "#c99400",
      primarySoft: "#e8b400",
      secondary: "#0f8bb3",
      accent: "#6218d1",
      success: "#1f9e42",
      warning: "#c97c00",
      danger: "#d92645",
    },
  },
  abyss: {
    id: "abyss",
    label: "Abyss",
    tagline: "Shadow Monarch",
    swatch: "#9d4edd",
    displayFont: "'Cinzel', serif",
    bodyFont: "'Spectral', serif",
    dark: {
      bg: "#0a0612",
      surface: "#150c24",
      surfaceAlt: "#1e1132",
      border: "#3d2160",
      text: "#efe6ff",
      textMuted: "#a693c7",
      primary: "#9d4edd",
      primarySoft: "#c084fc",
      secondary: "#5a189a",
      accent: "#ff006e",
      success: "#4ade80",
      warning: "#f9c74f",
      danger: "#ef476f",
    },
    light: {
      bg: "#f9f5ff",
      surface: "#ffffff",
      surfaceAlt: "#f0e6ff",
      border: "#d9c2f7",
      text: "#1c0f2e",
      textMuted: "#6b5487",
      primary: "#7b2ff7",
      primarySoft: "#9d4edd",
      secondary: "#5a189a",
      accent: "#c9184a",
      success: "#1f9e42",
      warning: "#b8860b",
      danger: "#d90429",
    },
  },
  verdant: {
    id: "verdant",
    label: "Verdant",
    tagline: "Poison Style",
    swatch: "#39ff14",
    displayFont: "'Righteous', cursive",
    bodyFont: "'Rajdhani', sans-serif",
    dark: {
      bg: "#050f08",
      surface: "#0d1f12",
      surfaceAlt: "#122b19",
      border: "#1f5c33",
      text: "#eafff0",
      textMuted: "#8fc7a1",
      primary: "#39ff14",
      primarySoft: "#8affa0",
      secondary: "#00b4a6",
      accent: "#b537f2",
      success: "#39ff14",
      warning: "#e6d94a",
      danger: "#ff5c5c",
    },
    light: {
      bg: "#f3fff5",
      surface: "#ffffff",
      surfaceAlt: "#e2ffe8",
      border: "#b7f0c3",
      text: "#062910",
      textMuted: "#4a7a58",
      primary: "#1a9c1a",
      primarySoft: "#39c639",
      secondary: "#00897f",
      accent: "#9333ea",
      success: "#1f9e42",
      warning: "#b58900",
      danger: "#d92626",
    },
  },
  frost: {
    id: "frost",
    label: "Frost",
    tagline: "Absolute Zero",
    swatch: "#4cc9f0",
    displayFont: "'Orbitron', sans-serif",
    bodyFont: "'Exo 2', sans-serif",
    dark: {
      bg: "#050c12",
      surface: "#0b1a24",
      surfaceAlt: "#0f2534",
      border: "#1d4a63",
      text: "#eafcff",
      textMuted: "#8fc2d6",
      primary: "#4cc9f0",
      primarySoft: "#90e0ef",
      secondary: "#0077b6",
      accent: "#ade8f4",
      success: "#52e0b8",
      warning: "#f9c74f",
      danger: "#ff6b6b",
    },
    light: {
      bg: "#f0fbff",
      surface: "#ffffff",
      surfaceAlt: "#dff5ff",
      border: "#b5e6f7",
      text: "#052733",
      textMuted: "#3f7186",
      primary: "#0077b6",
      primarySoft: "#4cc9f0",
      secondary: "#023e8a",
      accent: "#0096c7",
      success: "#1f9e6b",
      warning: "#b58900",
      danger: "#d92626",
    },
  },
  radiant: {
    id: "radiant",
    label: "Radiant",
    tagline: "Ultra Instinct",
    swatch: "#f4d9a0",
    displayFont: "'Playfair Display', serif",
    bodyFont: "'Marcellus', serif",
    dark: {
      bg: "#0f0d05",
      surface: "#1c1808",
      surfaceAlt: "#28210c",
      border: "#5c4c14",
      text: "#fffbea",
      textMuted: "#cbb977",
      primary: "#f4d9a0",
      primarySoft: "#ffedc2",
      secondary: "#c0c0c0",
      accent: "#ff9f1c",
      success: "#5fd068",
      warning: "#ffd700",
      danger: "#ff4d4d",
    },
    light: {
      bg: "#fffdf2",
      surface: "#ffffff",
      surfaceAlt: "#fff6d9",
      border: "#f0dd9c",
      text: "#241f05",
      textMuted: "#8a7a35",
      primary: "#b8860b",
      primarySoft: "#d9ac00",
      secondary: "#6b6b6b",
      accent: "#d97706",
      success: "#1f9e42",
      warning: "#b8860b",
      danger: "#d92626",
    },
  },
  sakura: {
    id: "sakura",
    label: "Sakura",
    tagline: "Cherry Blossom Style",
    swatch: "#ff5d8f",
    displayFont: "'Dela Gothic One', cursive",
    bodyFont: "'Quicksand', sans-serif",
    dark: {
      bg: "#100710",
      surface: "#1e0e1c",
      surfaceAlt: "#2b1327",
      border: "#5c2650",
      text: "#ffeef7",
      textMuted: "#d199bf",
      primary: "#ff5d8f",
      primarySoft: "#ff9ebb",
      secondary: "#c77dff",
      accent: "#ffb3c6",
      success: "#5fd068",
      warning: "#f9c74f",
      danger: "#ff3860",
    },
    light: {
      bg: "#fff5f8",
      surface: "#ffffff",
      surfaceAlt: "#ffe3ec",
      border: "#f7bdd3",
      text: "#2e0a1c",
      textMuted: "#8a4f6b",
      primary: "#d6336c",
      primarySoft: "#ff5d8f",
      secondary: "#9c36b5",
      accent: "#e64980",
      success: "#1f9e42",
      warning: "#b8860b",
      danger: "#d92626",
    },
  },
};

export const THEME_ORDER: ThemeId[] = [
  "inferno",
  "thunder",
  "abyss",
  "verdant",
  "frost",
  "radiant",
  "sakura",
];

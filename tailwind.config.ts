import type { Config } from "tailwindcss";

// One system for every page but the landing (which carries the same values in src/site/index.html).
// Colours are CSS variables from src/styles/site.css so the glass, the dock and the pages share them.
export default {
  content: ["./src/app/**/*.{ts,tsx}", "./src/components/**/*.{ts,tsx}", "./src/content/**/*.{ts,tsx}"],
  theme: {
    screens: { sm: "640px", md: "820px", lg: "1024px", xl: "1280px" },
    extend: {
      colors: {
        ground: "var(--ground)",
        surface: "var(--surface)",
        raised: "var(--raised)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        faint: "var(--faint)",
        ember: { DEFAULT: "var(--ember)", soft: "var(--ember-soft)", ink: "var(--ember-ink)" },
        steel: "var(--steel)",
        fg: "rgb(var(--fg) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: { sm: "8px", md: "14px", lg: "22px", xl: "28px" },
      maxWidth: { wrap: "1320px", prose: "62ch" },
      transitionTimingFunction: { out: "cubic-bezier(0.22, 1, 0.36, 1)", spring: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
    },
  },
  plugins: [],
} satisfies Config;

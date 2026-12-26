import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // SteelCore Editorial Identity — Midnight Harbour Navy, Warm Alabaster & Burnished Amber
        gunmetal: {
          DEFAULT: "#14213D", // Midnight Harbour Navy (15.97:1 on white)
          950: "#0B1324",
          900: "#101B33",
          800: "#14213D",
          700: "#1E3056",
          600: "#2B4270",
        },
        steel: {
          DEFAULT: "#2B4C7E", // Coastal Steel Blue (8.61:1 white text)
          hover: "#203A61",   // 11.42:1 white text
          dark: "#182D4C",
          light: "#4168A1",
          soft: "#EBF0F7",
          border: "#C9D5E6",
          // Legacy aliases preserved
          navy: "#14213D",
          "navy-dark": "#0B1324",
          graphite: "#2B4C7E",
          yellow: "#C27803",
          "yellow-hover": "#9A5B00",
          "yellow-muted": "#FBF3E4",
          "off-white": "#F7F5F0",
          surface: "#FFFFFF",
        },
        silver: {
          DEFAULT: "#E2DDD3", // Warm Stone hairline border
          light: "#ECE8DF",
          muted: "#CFC8BB",
          dark: "#9AA5B4",
        },
        mist: {
          DEFAULT: "#F7F5F0", // Warm Alabaster canvas
          deep: "#EFECE5",    // Warm Linen secondary band
          soft: "#FFFFFF",    // Pure Crisp White card
          border: "#E2DDD3",
          "border-strong": "#C8C1B4",
        },
        copper: {
          DEFAULT: "#C27803", // Burnished Amber (rules, focus, dots, highlights)
          hover: "#9A5B00",   // 5.43:1 white text on filled buttons
          dark: "#8F5300",    // 5.66:1 inline text on Alabaster (#F7F5F0)
          deep: "#9A5B00",
          light: "#F0B95A",   // 8.97:1 on Midnight Navy (#14213D)
          subtle: "#FBF3E4",
        },
        ink: {
          DEFAULT: "#1E2430",   // 14.27:1 on Alabaster
          muted: "#4A5568",     // 6.91:1 on Alabaster
          secondary: "#4A5568", // 7.53:1 on white
          subtle: "#5E6776",    // 5.24:1 on Alabaster (AA)
          rawMuted: "#94A3B8",  // Dark surface subtle label
        },
        // Semantic Status Tokens
        status: {
          success: "#2F6B55",
          "success-bg": "#E9F3EE",
          "success-border": "#B8D6C8",
          warning: "#8F5300",
          "warning-bg": "#FBF3E4",
          "warning-border": "#E8CE9C",
          error: "#9B2C2C",
          "error-bg": "#FDF0F0",
          "error-border": "#EABABA",
          info: "#2B4C7E",
          "info-bg": "#EBF0F7",
          "info-border": "#C1D1E6",
        },
        // Seamless compatibility aliases mapped across all 55 routes
        mineral: {
          DEFAULT: "#F7F5F0",
          deep: "#EFECE5",
          surface: "#FFFFFF",
          border: "#E2DDD3",
          "border-strong": "#C8C1B4",
        },
        paper: "#FFFFFF",
        forest: {
          DEFAULT: "#2B4C7E",
          hover: "#203A61",
          dark: "#182D4C",
          soft: "#EBF0F7",
          border: "#C9D5E6",
        },
        oxide: {
          DEFAULT: "#C27803",
          hover: "#9A5B00",
          dark: "#8F5300",
          light: "#F0B95A",
          soft: "#FBF3E4",
        },
        concrete: {
          DEFAULT: "#E2DDD3",
          strong: "#C8C1B4",
        },
        basalt: {
          DEFAULT: "#14213D",
          950: "#0B1324",
          900: "#101B33",
          800: "#14213D",
          700: "#1E3056",
          600: "#2B4270",
        },
        slag: {
          DEFAULT: "#4A5568",
          muted: "#5E6776",
          light: "#94A3B8",
        },
        pine: {
          DEFAULT: "#2B4C7E",
          hover: "#203A61",
          dark: "#182D4C",
          soft: "#EBF0F7",
        },
        graphite: {
          DEFAULT: "#14213D",
          950: "#0B1324",
          900: "#101B33",
          800: "#14213D",
          700: "#1E3056",
          600: "#2B4270",
        },
        steelblue: {
          DEFAULT: "#2B4C7E",
          dark: "#203A61",
          light: "#4168A1",
          muted: "#4A5568",
        },
      },
      fontFamily: {
        // Human editorial serif + warm humanist sans + clean mono for SKUs/math only
        heading: ["var(--font-newsreader)", "Georgia", "Cambria", "serif"],
        sans: ["var(--font-work-sans)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      fontSize: {
        // Expressive human-typeset scale with distinct contrast between display & body
        "display-xl": ["clamp(2.75rem, 5vw, 4.35rem)", { lineHeight: "1.06", letterSpacing: "-0.025em" }],
        "display-lg": ["clamp(2.125rem, 3.4vw, 3rem)", { lineHeight: "1.12", letterSpacing: "-0.02em" }],
        "display-md": ["clamp(1.65rem, 2.4vw, 2.25rem)", { lineHeight: "1.18", letterSpacing: "-0.015em" }],
        "editorial-sm": ["clamp(1.2rem, 1.5vw, 1.45rem)", { lineHeight: "1.28", letterSpacing: "-0.01em" }],
      },
      borderRadius: {
        none: "0px",
        xs: "4px",
        sm: "6px",
        md: "10px",
        lg: "14px",
        xl: "18px",
        "2xl": "24px",
        pill: "9999px",
      },
      boxShadow: {
        "elevation-1": "0 1px 3px rgba(20, 33, 61, 0.05), 0 1px 2px rgba(20, 33, 61, 0.03)",
        "elevation-2": "0 10px 26px -14px rgba(20, 33, 61, 0.16), 0 2px 6px rgba(20, 33, 61, 0.04)",
        "elevation-3": "0 24px 52px -18px rgba(20, 33, 61, 0.24), 0 4px 12px rgba(20, 33, 61, 0.05)",
        "glass-light": "0 12px 32px -14px rgba(20, 33, 61, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
        "glass-dark": "0 14px 36px -14px rgba(7, 12, 24, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.14)",
      },
      backgroundImage: {
        "architectural-grid":
          "linear-gradient(to right, rgba(20, 33, 61, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(20, 33, 61, 0.035) 1px, transparent 1px)",
        "architectural-grid-dark":
          "linear-gradient(to right, rgba(248, 249, 252, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(248, 249, 252, 0.04) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;

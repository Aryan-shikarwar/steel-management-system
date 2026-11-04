import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        steel: {
          navy: "#101C2C",
          "navy-dark": "#0B131E",
          "navy-light": "#18273D",
          graphite: "#252B33",
          "graphite-dark": "#1C2026",
          "graphite-light": "#323944",
          yellow: "#F5B82E",
          "yellow-hover": "#E5A91E",
          "yellow-light": "#FDE68A",
          "yellow-muted": "#FEF3C7",
          "off-white": "#F5F5F0",
          "off-white-dark": "#EAEAE3",
          muted: "#8492A6",
          border: "#E2E8F0",
          "border-dark": "#2E3846",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        subtle: "0 2px 10px rgba(16, 28, 44, 0.05)",
        card: "0 4px 20px -2px rgba(16, 28, 44, 0.08)",
        "card-hover": "0 12px 30px -4px rgba(16, 28, 44, 0.16)",
        industrial: "0 10px 30px -5px rgba(16, 28, 44, 0.25)",
        gold: "0 4px 20px rgba(245, 184, 46, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;


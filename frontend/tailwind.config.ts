import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    // Override entire border-radius scale — small and consistent, NO rounded-2xl
    borderRadius: {
      none: "0px",
      sm: "2px",
      DEFAULT: "4px",
      md: "4px",
      lg: "6px",
      xl: "6px",
      "2xl": "6px",
      "3xl": "6px",
      full: "9999px",
    },
    extend: {
      colors: {
        // ── Design tokens — verbatim from spec, do not modify ──
        ink: "#14171C",
        paper: "#EDEDE7",
        amber: "#E8A23D",
        teal: "#1F6F63",
        rust: "#C1443B",
        "text-muted": "#6B7280",
        // Semantic aliases wired to CSS vars (for shadcn compatibility)
        background: "var(--background)",
        foreground: "var(--foreground)",
        border: "var(--border)",
        input: "var(--input)",
        ring: "var(--ring)",
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
        },
      },
      fontFamily: {
        // ── Typography tokens — verbatim from spec ──
        display: ["Space Grotesk", "sans-serif"],
        body:    ["Inter", "sans-serif"],         // explicit alias used in auth pages
        sans:    ["Inter", "sans-serif"],          // body / UI default (Tailwind base)
        mono:    ["IBM Plex Mono", "monospace"],   // IDs / timestamps / amounts
      },
      // No gradient utilities in base tokens — per spec
    },
  },
  plugins: [],
};

export default config;

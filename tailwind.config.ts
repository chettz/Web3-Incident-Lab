import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["selector", '[data-theme="web3sec-dark"]'],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Pretendard Variable"',
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "sans-serif",
        ],
        mono: ["JetBrains Mono", "Menlo", "monospace"],
      },
      colors: {
        accent: {
          DEFAULT: "#2563EB", // blue-600
          muted: "#93C5FD",  // blue-300
        },
        danger: {
          DEFAULT: "#DC2626", // red-600
          muted: "#FCA5A5",  // red-300
        },
      },
      typography: (theme: (key: string) => unknown) => {
        const sans = theme("fontFamily.sans") as string[];
        const fontFamily = sans.join(", ");
        return {
          DEFAULT: {
            css: {
              fontFamily,
            },
          },
          sm: {
            css: {
              fontFamily,
            },
          },
          base: {
            css: {
              fontFamily,
            },
          },
        };
      },
    },
  },
  plugins: [require("daisyui"), require("@tailwindcss/typography")],
  daisyui: {
    themes: [
      {
        web3sec: {
          primary: "#111111",
          "primary-content": "#FFFFFF",
          secondary: "#6B7280",
          "secondary-content": "#FFFFFF",
          accent: "#2563EB",
          "accent-content": "#FFFFFF",
          neutral: "#374151",
          "neutral-content": "#F9FAFB",
          "base-100": "#FAFAF8",
          "base-200": "#F9FAFB",
          "base-300": "#F3F4F6",
          "base-content": "#111111",
          info: "#2563EB",
          success: "#059669",
          warning: "#D97706",
          error: "#DC2626",
        },
        "web3sec-dark": {
          primary: "#e2e8f0",
          "primary-content": "#0f172a",
          secondary: "#94a3b8",
          "secondary-content": "#0f172a",
          accent: "#60a5fa",
          "accent-content": "#0f172a",
          neutral: "#64748b",
          "neutral-content": "#f8fafc",
          "base-100": "#0f172a",
          "base-200": "#1e293b",
          "base-300": "#334155",
          "base-content": "#e2e8f0",
          info: "#60a5fa",
          success: "#34d399",
          warning: "#fbbf24",
          error: "#f87171",
        },
      },
    ],
    darkTheme: false,
  },
};

export default config;

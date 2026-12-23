import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#1F4E3D", deep: "#143A2C", soft: "#E7F0EC" },
        cream: "#FBF7F0",
        terracotta: { DEFAULT: "#C86B4A", soft: "#F6E7E0" },
        charcoal: "#1A1A1A",
        muted: "#6B6B6B",
      },
      borderRadius: { xl: "0.75rem", "2xl": "1rem" },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-bengali)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(26,26,26,0.04), 0 4px 16px rgba(26,26,26,0.06)",
      },
    },
  },
  plugins: [],
};

export default config;

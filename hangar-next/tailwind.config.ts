import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sage: {
          DEFAULT: "#d7ddd2",
          pale: "#eef2ea",
          mist: "#e3e8de",
          deep: "#b6c0ae",
          shadow: "#8d9984",
        },
        wine: {
          DEFAULT: "#4b1827",
          deep: "#2c0b15",
          dark: "#1b050c",
          mid: "#682539",
          soft: "#8a4257",
        },
        ember: {
          DEFAULT: "#ff6b1a",
          bright: "#ff8542",
          glow: "#ffa16e",
          deep: "#d95106",
          dark: "#9e3800",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        editorial: "0 20px 50px -18px rgba(27, 5, 12, 0.28)",
        tactile: "0 6px 18px -6px rgba(27, 5, 12, 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;

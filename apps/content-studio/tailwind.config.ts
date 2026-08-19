import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: "#0A0A0F",
        surface: "#12121A",
        border: "#1F1F2B",
        primary: "#7C3AED",
        accent: "#A78BFA",
        muted: "#8B8B9E",
      },
    },
  },
  plugins: [],
};

export default config;

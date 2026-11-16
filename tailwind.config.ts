import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Page background: a barely-warm paper neutral
        oat: "#F6F5F1",
        // Primary text; secondary/muted come from ink at 65% / 45% opacity
        ink: "#1B2420",
        // The single accent: primary actions and "on target"
        herb: "#246B52",
        // Errors and going over the calorie target only
        tomato: "#B3392B",
        // Quiet neutral fill for tracks, placeholders and hover
        mist: "#ECEBE6",
        // Macro colors, used the same way on every screen
        carb: "#B7791F",
        protein: "#3D6E8C",
        fat: "#8A5C8D",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;

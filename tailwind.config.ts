import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        oat: "#F7F1E8",
        ink: "#1F2933",
        herb: "#246B52",
        tomato: "#C2412D",
        citrus: "#E9A23B",
        mist: "#E7ECE9"
      },
      boxShadow: {
        soft: "0 12px 30px rgba(31, 41, 51, 0.08)"
      }
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#08111f",
        panel: "#0f1b31",
        accent: "#5eead4",
        blush: "#fb7185",
        gold: "#facc15"
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,255,255,0.08), 0 24px 80px rgba(6,10,18,0.45)"
      },
      backgroundImage: {
        aura:
          "radial-gradient(circle at top left, rgba(94,234,212,0.2), transparent 30%), radial-gradient(circle at top right, rgba(250,204,21,0.15), transparent 20%), linear-gradient(180deg, #08111f 0%, #0c1630 55%, #132143 100%)"
      }
    }
  },
  plugins: []
};

export default config;

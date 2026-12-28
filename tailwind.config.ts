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
        shwapno: {
          red: "#E31837",
          redDark: "#B91C1C",
          redLight: "#FEE2E2",
          emerald: "#059669",
          emeraldDark: "#047857",
          emeraldLight: "#D1FAE5",
          amber: "#F59E0B",
          amberDark: "#D97706",
          amberLight: "#FEF3C7",
        },
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans Bengali", "Hind Siliguri", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)",
        cardHover: "0 10px 25px -5px rgba(15, 23, 42, 0.1), 0 4px 10px -4px rgba(15, 23, 42, 0.05)",
      },
    },
  },
  plugins: [],
};

export default config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          red: "#d9141d",
          "red-dark": "#b30f17",
          "red-deep": "#7c070d",
          "ink-red": "#3b0306",
          yellow: "#ffd60a",
          "yellow-deep": "#ffb703",
          cream: "#fff8ee",
          sand: "#f6ead8",
          paper: "#ffffff",
          ink: "#1c0b0c",
          muted: "#6a5650",
          line: "#ecdcc8",
          wa: "#25d366"
        }
      },
      fontFamily: {
        sans: ["Manrope", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        serif: ["Fraunces", "Georgia", "serif"],
        urdu: ['"Noto Nastaliq Urdu"', "serif"]
      },
      maxWidth: {
        site: "1240px"
      },
      borderRadius: {
        card: "22px",
        panel: "28px"
      },
      boxShadow: {
        brand: "0 24px 60px -20px rgba(124, 7, 13, 0.35)",
        card: "0 10px 30px -12px rgba(60, 10, 10, 0.14)"
      }
    }
  },
  plugins: []
};

export default config;

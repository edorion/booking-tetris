import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sand: {
          50: "#faf8f4",
          100: "#f2eee6",
          200: "#e8dfd0",
          700: "#605447",
          900: "#2f2924"
        }
      },
      boxShadow: {
        soft: "0 8px 24px rgba(33, 28, 22, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;

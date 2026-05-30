import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
      },
      colors: {
        ink: "#111827",
        surface: "#F7FAF8",
        sage: {
          50: "#EEF5F1",
          200: "#D4E6DC",
          400: "#A8C4B4",
          600: "#7C9E8A",
          900: "#4A6E5A",
        },
        terracotta: {
          50: "#FDF0EC",
          100: "#FADED6",
          400: "#E8896A",
          600: "#C05C35",
          900: "#9A3412",
        },
        grey: {
          300: "#C4CAD2",
          400: "#9CA3AF",
          500: "#6B7280",
          border: "#E5E7EB",
          divider: "#E8EAED",
          light: "#F0F2F4",
        },
      },
      borderRadius: {
        card: "10px",
        btn: "7px",
        input: "7px",
        pill: "20px",
      },
      boxShadow: {
        card: "0 1px 4px rgba(0,0,0,0.06)",
        modal: "0 8px 32px rgba(0,0,0,0.10)",
      },
    },
  },
  plugins: [],
};

export default config;

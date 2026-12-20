/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', '"Manrope"', "ui-sans-serif", "system-ui", "sans-serif"],
        display: ['"Manrope"', '"DM Sans"', "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "var(--bg-canvas)",
        sidebar: "var(--bg-sidebar)",
        surface: "var(--bg-surface)",
        "surface-muted": "var(--bg-surface-muted)",
        ink: "var(--text-primary)",
        "ink-secondary": "var(--text-secondary)",
        "ink-muted": "var(--text-muted)",
        line: "var(--border-subtle)",
        "line-strong": "var(--border-strong)",
        brand: {
          DEFAULT: "var(--brand-indigo)",
          hover: "var(--brand-indigo-hover)",
          accent: "var(--brand-accent)",
          soft: "var(--brand-lavender-soft)",
        },
      },
      boxShadow: {
        card: "var(--shadow-card)",
        elevated: "var(--shadow-elevated)",
        button: "var(--shadow-button)",
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        bg: "#0f0f0f",
        surface: "#1a1a1a",
        surfaceHigh: "#242424",
        border: "#2e2e2e",
        primary: "#6c63ff",
        primaryDark: "#4f46e5",
        accent: "#f472b6",
        success: "#22c55e",
        warning: "#f59e0b",
        danger: "#ef4444",
        textPrimary: "#f5f5f5",
        textSecondary: "#9ca3af",
        textMuted: "#6b7280",
      },
    },
  },
  plugins: [],
};

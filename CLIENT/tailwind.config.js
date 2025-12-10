/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  // 1. Enable class-based dark mode so the Navbar toggle works
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // We align these with the new Indigo theme,
        // so if you use 'bg-primary' it matches 'bg-indigo-600'
        primary: "rgb(79, 70, 229)", // indigo-600
        secondary: "rgb(139, 92, 246)", // violet-600
        success: "rgb(20, 184, 166)", // teal-500
        danger: "rgb(244, 63, 94)", // rose-500

        // specific dark mode grays if needed
        dark: {
          bg: "#111827", // gray-900
          card: "#1f2937", // gray-800
        },
      },
      // 2. Add the animations used in the new components
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "fade-in-down": "fadeInDown 0.5s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInDown: {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Orbitron", "sans-serif"],
        body: ["Manrope", "sans-serif"],
      },
      boxShadow: {
        neon: "0 0 20px rgba(88, 244, 255, 0.5), 0 0 40px rgba(88, 244, 255, 0.2)",
      },
      colors: {
        neonBlue: "#58f4ff",
        neonGreen: "#8bff9f",
      },
    },
  },
  plugins: [],
};

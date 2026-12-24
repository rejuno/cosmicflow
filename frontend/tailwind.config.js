/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  // O tema vem da classe "dark" no <html>, e não da preferência do sistema
  darkMode: "selector",
  theme: {
    extend: {
      backgroundImage: {
        "sky-light": "url('/src/assets/images/fundolightmode.webp')",
        "sky-dark": "url('/src/assets/images/fundodarkmode.webp')",
      },
      colors: {
        primary: "#332062",
        secondary: "#F4F4F4",
        dark: "#C6D5F2",
        light: "#A8DCEC",
      },
    },
    fontFamily: {
      cinzel: ["Cinzel", "serif"],
      sora: ["Cormorant", "sans-serif"],
    },
  },
  plugins: [],
};

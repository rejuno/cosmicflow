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
        // Trilha Celeste: os valores ficam em src/styles/agency.css
        night: "var(--night)",
        indigo: "var(--indigo)",
        plum: "var(--plum)",
        line: "var(--line)",
        pink: "var(--pink)",
        star: "var(--star)",
        lilac: "var(--lilac)",
      },
    },
    fontFamily: {
      cinzel: ["Cinzel", "serif"],
      sora: ["Cormorant", "sans-serif"],
      // Trilha Celeste
      display: "var(--serif)",
      body: "var(--sans)",
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Fredoka"', 'sans-serif'],
        body: ['"Nunito"', 'sans-serif'],
      },
      colors: {
        brand: {
          sky: '#3B9DD9',
          mint: '#5CB8A5',
          sand: '#F6C87A',
          coral: '#E8837A',
          ink: '#2F3A45',
          paper: '#FBFAF7',
        }
      },
      boxShadow: {
        soft: '0 8px 24px rgba(47, 58, 69, 0.08)',
      }
    },
  },
  plugins: [],
}

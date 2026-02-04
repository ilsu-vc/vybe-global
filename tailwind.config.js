/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'instablue': '#0095f6',
        'herland-blue': '#1e40af', 
      },
    },
  },
  plugins: [],
}
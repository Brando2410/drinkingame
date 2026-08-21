/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          950: '#0b0f17',
          900: '#111827',
          800: '#1f2937',
          700: '#374151',
        },
        brand: {
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
        accent: {
          rose: '#f43f5e',
          amber: '#f59e0b',
          emerald: '#10b981',
          cyan: '#06b6d4',
        }
      },
      fontFamily: {
        // Two faces across the whole game: Fredoka for anything titled or
        // shouted, Plus Jakarta Sans for anything read.
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['Fredoka', 'Plus Jakarta Sans', 'sans-serif'],
        comic: ['Fredoka', 'Plus Jakarta Sans', 'sans-serif'],
        cardTitle: ['Fredoka', 'Plus Jakarta Sans', 'sans-serif'],
        cardBody: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
};

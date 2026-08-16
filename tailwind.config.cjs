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
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        heading: ['Outfit', 'sans-serif'],
        comic: ['Comic Neue', 'Patrick Hand', 'Fredoka', 'cursive', 'sans-serif'],
        cardTitle: ['Comic Neue', 'Patrick Hand', 'Fredoka', 'sans-serif'],
        cardBody: ['Comic Neue', 'Patrick Hand', 'Fredoka', 'sans-serif'],
      }
    },
  },
  plugins: [],
};

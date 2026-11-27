/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Complementary Mint / Sage Teal to Very Light Pink
        brand: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
        },
        // Very Light Pink & Soft Rose Palette
        blush: {
          50: '#fff5f7',
          100: '#ffe4ec',
          200: '#fecdd9',
          300: '#fda4ba',
          400: '#fb7195',
          500: '#f43f6e',
          600: '#e11d55',
          700: '#be1245',
          800: '#9f123d',
          900: '#881337',
        },
        surface: {
          light: '#fff5f7', // Very light pink page background
          card: '#ffffff',
          border: '#f6d5df', // Soft blush border
        }
      }
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#EA1D2C',
          dark: '#B8001D',
          light: '#FF4D4D',
          orange: '#FF6A00',
          yellow: '#FFB800',
          bg: '#FFF5F5',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        brand: '0 8px 24px rgba(234,29,44,.35)',
        card: '0 8px 24px rgba(234,29,44,.12)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blue: {
          DEFAULT: '#0E7FE8',
          dark: '#0B63B8',
          deep: '#084E96',
          soft: '#EAF4FE',
          mid: '#D6EBFE',
        },
        ink: '#12263A',
        muted: '#5B7186',
        line: '#E2EAF2',
        page: '#F7F9FC',
        card: '#FFFFFF',
        green: {
          DEFAULT: '#12B76A',
          dark: '#027A48',
          bg: '#E6F8EF',
        },
        orange: {
          DEFAULT: '#F79009',
          bg: '#FEF3E2',
        },
        red: {
          DEFAULT: '#F04438',
          bg: '#FEF3F2',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
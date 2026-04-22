/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0d0d0d',
          800: '#161616',
          700: '#1e1e1e',
          600: '#2a2a2a',
          500: '#3a3a3a',
          400: '#505050',
        },
        accent: {
          DEFAULT: '#00d4ff',
          hover: '#00bce0',
          dim: '#00d4ff22',
        },
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Vazirmatn', 'system-ui', 'sans-serif'],
      },
      colors: {
        surface: {
          950: '#0b1020',
          900: '#111830',
          800: '#192242',
          700: '#25315c',
        },
      },
      keyframes: {
        popIn: {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        bombPulse: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.06)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-4px)' },
          '75%': { transform: 'translateX(4px)' },
        },
      },
      animation: {
        'pop-in': 'popIn 0.25s ease-out',
        'bomb-pulse': 'bombPulse 0.6s ease-in-out infinite',
        shake: 'shake 0.25s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

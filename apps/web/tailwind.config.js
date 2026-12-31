/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'blume-claro': '#f2ede0',
        'blume-oscuro': '#1f4d38',
        'blume-acento': '#eb5966',
        'blume-acento-hover': '#d94f5c',
        'blume-purpura': '#52243d',
        'blume-oro': '#cdaf55',
      },
      fontFamily: {
        satoshi: ['Satoshi', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

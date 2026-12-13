const colors = require('tailwindcss/colors');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./public/**/*.{html,js}', '!./public/vendor/**'],
  theme: {
    extend: {
      colors: { brand: {
          50: colors.green[50], 100: colors.green[100], 200: colors.green[200], 300: colors.green[300],
          400: colors.green[500], 500: colors.green[600], 600: colors.green[700], 700: colors.green[800],
          800: colors.green[900], 900: '#0d3b1f',
        } },
    },
  },
  plugins: [],
};

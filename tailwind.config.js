/** @type {import('tailwindcss').Config} */
module.exports = {
content: [
  "./src/**/*.{html,ts}",
  "./node_modules/standards-components/**/*.{html,ts,mjs,js}",
  "./node_modules/standards-components/**/fesm2022/*.mjs",
],
  theme: {
    extend: {},
  },
  plugins: [require('@tailwindcss/container-queries'),],
  corePlugins: {
    // enable container queries
    containerType: true,
  },
}

/** @type {import("prettier").Config} */
const config = {
  plugins: ["prettier-plugin-tailwindcss"],
  // Tailwind v4 reads class order from the stylesheet, not a JS config.
  tailwindStylesheet: "./src/app/(site)/globals.css",
};

export default config;

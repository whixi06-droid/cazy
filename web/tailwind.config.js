/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        telegram: {
          bg: '#212121',
          secondary: '#181818',
          text: '#ffffff',
          primary: '#3390ec',
          hover: '#2d7fd1',
        },
      },
    },
  },
  plugins: [],
};


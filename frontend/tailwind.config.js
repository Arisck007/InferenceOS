/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--color-${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        card: token('card'),
        sidebar: token('sidebar'),
        overlay: token('overlay'),
        hover: token('hover'),
        line: token('line'),
        brand: { DEFAULT: token('brand'), hover: token('brand-hover') },
        profit: token('profit'),
        loss: token('loss'),
        warning: token('warning'),
        primary: token('primary'),
        secondary: token('secondary'),
      },
      borderRadius: { card: '0.9rem', control: '10px', badge: '6px' },
      fontFamily: {
        heading: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"DM Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}

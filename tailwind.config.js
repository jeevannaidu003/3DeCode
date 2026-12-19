const v = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** Every colour comes from a CSS variable defined in src/theme/tokens.css, so Light and Dark are one switch. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        lab: { 950: v('bg'), 900: v('bg-2'), 800: v('surface'), 700: v('elevated'), 600: v('elevated-2'), 500: v('border-strong') },
        line: { DEFAULT: v('border'), strong: v('border-strong') },
        zinc: { 50: v('t-50'), 100: v('t-100'), 200: v('t-200'), 300: v('t-300'), 400: v('t-400'), 500: v('t-500'), 600: v('t-600') },
        brand: { DEFAULT: v('brand'), fill: v('brand-fill'), on: v('on-brand') },
        accent: { cyan: v('brand-fill'), amber: v('amber'), green: v('green'), red: v('red'), violet: v('violet'), orange: v('orange') },
      },
      transitionProperty: { theme: 'background-color, border-color, color, fill, stroke' },
    },
  },
  plugins: [],
}

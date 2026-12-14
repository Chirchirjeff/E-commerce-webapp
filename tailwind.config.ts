import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      colors: {
        // Quza brand orange, taken from the logo — shared by every Quza app.
        primary: {
          50: '#fff6ed',
          100: '#ffead5',
          200: '#fed2aa',
          300: '#fdb574',
          400: '#fda13f',
          500: '#f47b16',
          600: '#cf540a',
          700: '#a8430b',
          800: '#87360f',
          900: '#6f2e10',
          950: '#3c1506',
        },
        // Warm neutral companion — sits next to the orange without competing.
        accent: {
          50: '#faf8f5',
          100: '#f3efe9',
          200: '#e6dfd5',
          300: '#d3c8b9',
          400: '#a99b89',
          500: '#7d6f5f',
          600: '#5f5347',
          700: '#494037',
          800: '#332d27',
          900: '#28282d',
        },
      },
      keyframes: {
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(32px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'fire-flicker': {
          '0%, 100%': { transform: 'scaleY(1) rotate(-2deg)' },
          '50%': { transform: 'scaleY(1.08) rotate(2deg)' },
        },
        'badge-pop': {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '70%': { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'slide-up': 'slide-up 0.5s ease-out both',
        'fade-in': 'fade-in 0.4s ease-out both',
        'shimmer': 'shimmer 2.5s linear infinite',
        'fire-flicker': 'fire-flicker 0.9s ease-in-out infinite',
        'badge-pop': 'badge-pop 0.4s ease-out both',
      },
    },
  },
  darkMode: 'class',
  plugins: [],
}
export default config

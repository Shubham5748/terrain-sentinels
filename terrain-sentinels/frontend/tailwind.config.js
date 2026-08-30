/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#0a0d10',
          900: '#0e1216',
          850: '#12171c',
          800: '#161c22',
          700: '#1e262d',
          600: '#2a343d',
          500: '#3a4650',
        },
        status: {
          safe: '#22c55e',
          watch: '#f59e0b',
          high: '#f97316',
          critical: '#ef4444',
          live: '#06b6d4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'glow-critical': '0 0 24px rgba(239, 68, 68, 0.35)',
        'glow-high': '0 0 20px rgba(249, 115, 22, 0.3)',
        'glow-live': '0 0 16px rgba(6, 182, 212, 0.3)',
      },
      animation: {
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
}

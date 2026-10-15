/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dusk: {
          dark: 'var(--color-bg-dusk-start)',
          violet: 'var(--color-bg-dusk-mid)',
          cyan: 'var(--color-bg-dusk-cyan)',
        },
        panel: {
          DEFAULT: 'var(--color-panel)',
          border: 'var(--color-panel-border)',
        },
        pill: {
          DEFAULT: 'var(--color-pill-bg)',
          border: 'var(--color-pill-border)',
        },
        btn: {
          sell: 'var(--color-btn-sell)',
          'sell-edge': 'var(--color-btn-sell-edge)',
          timer: 'var(--color-btn-timer)',
          'timer-edge': 'var(--color-btn-timer-edge)',
        },
        core: {
          cyan: 'var(--color-core-cyan)',
          purple: 'var(--color-core-purple)',
          gold: 'var(--color-core-gold)',
        }
      },
      borderRadius: {
        pill: 'var(--radius-pill)',
        btn: 'var(--radius-button)',
        panel: 'var(--radius-panel)',
      },
      fontFamily: {
        game: ['"Lilita One"', 'cursive', 'sans-serif'],
        label: ['"Nunito"', 'sans-serif'],
        mono: ['"Chakra Petch"', 'monospace', 'sans-serif'],
      },
      boxShadow: {
        glossy: 'inset 0 1px 1px var(--color-panel-inner-glow), 0 8px 24px rgba(0, 0, 0, 0.45)',
        'btn-3d': 'inset 0 1px 2px rgba(255, 255, 255, 0.4), inset 0 -2px 4px rgba(0, 0, 0, 0.3)',
      }
    },
  },
  plugins: [],
}

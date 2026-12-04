/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Embers Foundry Dark Forge Surfaces
        paper: {
          50: '#241C18',
          100: '#121110',
          200: '#1B1613',
          300: '#2E2420',
          400: '#463730',
        },
        // Embers Foundry Warm Parchment-Ash Text Scale (--light: #EDE3DA)
        ink: {
          900: '#EDE3DA',
          800: '#DFD2C6',
          700: '#C8B8AA',
          600: '#AC9A8B',
          500: '#8E7C6E',
          400: '#6E5F53',
        },
        // Molten Copper & Ember Bronze Accents (--soft: #C5794B, --accent: #5D3827)
        pine: {
          50: '#261B16',
          100: '#36241C',
          200: '#5D3827',
          300: '#8C5438',
          400: '#B06A45',
          500: '#C5794B',
          600: '#C5794B',
          700: '#D68B5D',
          800: '#E7A880',
          900: '#F5CBB0',
        },
        gold: {
          50: '#261B16',
          100: '#36241C',
          200: '#5D3827',
          300: '#C5794B',
          500: '#C5794B',
          600: '#D68B5D',
          700: '#EDE3DA',
        },
        obsidian: {
          700: '#2E2420',
          800: '#1F1815',
          900: '#161311',
          950: '#0D0C0B',
        },
      },
      fontFamily: {
        serif: ['"Archivo Wide"', '"Archivo"', 'sans-serif'],
        sans: ['"Onest"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'luxury-xs': '0 1px 2px rgba(0, 0, 0, 0.4)',
        'paper': '0 2px 8px rgba(0, 0, 0, 0.5), 0 12px 28px rgba(0, 0, 0, 0.4)',
        'paper-lg': '0 8px 24px rgba(0, 0, 0, 0.65), 0 28px 60px rgba(0, 0, 0, 0.6)',
        'studio-canvas': '0 4px 24px rgba(0, 0, 0, 0.65), 0 32px 72px rgba(0, 0, 0, 0.75)',
      },
      transitionTimingFunction: {
        'editorial': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};

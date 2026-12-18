import daisyui from 'daisyui';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: ['class', '[data-theme="placementiq_dark"]'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Outfit', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Outfit', 'system-ui', 'sans-serif'],
        body:    ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: [
      {
        placementiq: {
          primary:             '#2563eb',
          'primary-content':   '#ffffff',
          secondary:           '#7c3aed',
          'secondary-content': '#ffffff',
          accent:              '#0284c7',
          'accent-content':    '#ffffff',
          neutral:             '#0f172a',
          'neutral-content':   '#ffffff',
          'base-100':          '#ffffff',
          'base-200':          '#f8fafc',
          'base-300':          '#e2e8f0',
          'base-content':      '#0f172a',
          info:                '#3b82f6',
          success:             '#10b981',
          warning:             '#f59e0b',
          error:               '#ef4444',
        },
      },
      {
        placementiq_dark: {
          primary:             '#3b82f6',
          'primary-content':   '#ffffff',
          secondary:           '#8b5cf6',
          'secondary-content': '#ffffff',
          accent:              '#38bdf8',
          'accent-content':    '#0f172a',
          neutral:             '#0f172a',
          'neutral-content':   '#f8fafc',
          'base-100':          '#090d16',
          'base-200':          '#111827',
          'base-300':          '#1e293b',
          'base-content':      '#f8fafc',
          info:                '#60a5fa',
          success:             '#10b981',
          warning:             '#f59e0b',
          error:               '#ef4444',
        },
      },
    ],
    darkTheme: 'placementiq_dark',
    base: true,
    styled: true,
    utils: true,
    logs: true,
  },
};

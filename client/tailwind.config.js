/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'oklch(var(--background) / <alpha-value>)',
        surface: {
          DEFAULT: 'oklch(var(--surface) / <alpha-value>)',
          2: 'oklch(var(--surface-2) / <alpha-value>)',
        },
        foreground: {
          DEFAULT: 'oklch(var(--foreground) / <alpha-value>)',
          muted: 'oklch(var(--foreground-muted) / <alpha-value>)',
          subtle: 'oklch(var(--foreground-subtle) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'oklch(var(--border) / <alpha-value>)',
          strong: 'oklch(var(--border-strong) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'oklch(var(--primary) / <alpha-value>)',
          hover: 'oklch(var(--primary-hover) / <alpha-value>)',
          soft: 'oklch(var(--primary-soft) / <alpha-value>)',
          fg: 'oklch(var(--primary-foreground) / <alpha-value>)',
        },
        success: {
          DEFAULT: 'oklch(var(--success) / <alpha-value>)',
          soft: 'oklch(var(--success-soft) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'oklch(var(--warning) / <alpha-value>)',
          soft: 'oklch(var(--warning-soft) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'oklch(var(--danger) / <alpha-value>)',
          soft: 'oklch(var(--danger-soft) / <alpha-value>)',
        },
        ring: 'oklch(var(--ring) / <alpha-value>)',
        overlay: 'oklch(var(--overlay) / <alpha-value>)',

        // legacy aliases (existing pages still use these)
        brand: {
          DEFAULT: 'oklch(var(--primary) / <alpha-value>)',
          tint: 'oklch(var(--primary-hover) / <alpha-value>)',
          soft: 'oklch(72% 0.06 195 / <alpha-value>)',
          pale: 'oklch(var(--primary-soft) / <alpha-value>)',
        },
        canvas: 'oklch(var(--background) / <alpha-value>)',
        ink: {
          DEFAULT: 'oklch(var(--foreground) / <alpha-value>)',
          body: 'oklch(var(--foreground-muted) / <alpha-value>)',
          muted: 'oklch(var(--foreground-subtle) / <alpha-value>)',
        },
        line2: 'oklch(var(--border) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        float: 'var(--shadow-float)',
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
        card: '16px',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
        in: 'cubic-bezier(0.4, 0, 1, 1)',
      },
      transitionDuration: {
        120: '120ms',
        200: '200ms',
        320: '320ms',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg-rgb) / <alpha-value>)',
        'bg-elevated': 'rgb(var(--bg-elevated-rgb) / <alpha-value>)',
        surface: 'var(--surface)',
        'surface-strong': 'var(--surface-strong)',
        borderc: 'var(--border)',
        textc: 'rgb(var(--text-rgb) / <alpha-value>)',
        muted: 'rgb(var(--muted-rgb) / <alpha-value>)',
        accent: 'rgb(var(--accent-rgb) / <alpha-value>)',
        'accent-strong': 'var(--accent-strong)',
        warm: 'rgb(var(--warm-rgb) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Fraunces Variable"', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Fraunces Variable"', 'Georgia', 'serif'],
        // Small numbers and labels use the text face with even-width figures (see .font-mono in index.css).
        mono: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        eyebrow: ['15px', { lineHeight: '1.4' }],
        body: ['16px', { lineHeight: '1.7' }],
        small: ['14px', { lineHeight: '1.55' }],
        lead: ['19px', { lineHeight: '1.6' }],
        h3: ['26px', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
        'h2-sm': ['clamp(30px, 3.2vw, 40px)', { lineHeight: '1.1', letterSpacing: '-0.015em' }],
        h2: ['clamp(34px, 4.4vw, 54px)', { lineHeight: '1.06', letterSpacing: '-0.02em' }],
        display: ['clamp(42px, 5.2vw, 76px)', { lineHeight: '1.02', letterSpacing: '-0.025em' }],
      },
      borderRadius: {
        card: '16px',
      },
      boxShadow: {
        soft: '0 24px 60px -28px rgba(0,0,0,0.55)',
        glow: '0 0 60px -12px var(--glow)',
        'glow-sm': '0 0 24px -6px var(--glow)',
        polaroid: '0 24px 60px -18px rgba(0,0,0,0.55), 0 8px 20px -10px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
};

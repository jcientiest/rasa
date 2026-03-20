import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        saffron:  '#E8660A',
        turmeric: '#D4A017',
        coal:     '#1A1007',
        ash:      '#2C2215',
        cream:    '#F5EDD6',
        bone:     '#EAE0C8',
        smoke:    '#9C8C78',
        leaf:     '#3D5A2E',
        rust:     '#8B3A1E',
        teal:     '#5BA4A4',
      },
      fontFamily: {
        sans:    ['var(--font-dm-mono)', 'monospace'],
        serif:   ['var(--font-fraunces)', 'serif'],
        display: ['var(--font-cormorant)', 'serif'],
      },
      animation: {
        'fade-up':   'fadeUp 0.4s ease both',
        'fade-in':   'fadeIn 0.3s ease both',
        'pulse-soft':'pulseSoft 3s ease-in-out infinite',
      },
      keyframes: {
        fadeUp:    { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        fadeIn:    { from: { opacity: '0' }, to: { opacity: '1' } },
        pulseSoft: { '0%,100%': { opacity: '0.6' }, '50%': { opacity: '1' } },
      },
    },
  },
  plugins: [],
};

export default config;

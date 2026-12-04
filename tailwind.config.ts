import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F7F2E8',
        'paper-deep': '#EFE6D6',
        ink: '#1E2421',
        muted: '#6E685D',
        line: '#D8CEBC',
        forest: '#173F35',
        'forest-soft': '#2B5749',
        clay: '#A96848',
        cream: '#FFFBF3',
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        shell: '1180px',
      },
      boxShadow: {
        paper: '0 1px 0 rgba(30,36,33,0.04), 0 18px 40px -24px rgba(30,36,33,0.25)',
      },
    },
  },
  plugins: [],
};

export default config;

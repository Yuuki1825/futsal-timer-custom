/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FAFAF7',
        ink: '#1F2024',
        muted: '#6B7078',
        line: '#EAEAE6',
        accent: '#2B6CB0',
        'accent-soft': '#E5EFF8',
        'on-pitch': '#2B6CB0',
        'on-bench': '#9CA3AF',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"Hiragino Kaku Gothic ProN"',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(20, 22, 26, 0.04), 0 1px 1px rgba(20, 22, 26, 0.03)',
      },
    },
  },
  plugins: [],
};

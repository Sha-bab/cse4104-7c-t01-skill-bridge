import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bridge: { DEFAULT: '#3291B6', deep: '#1F6B88', darkest: '#164E65', mist: '#E4F2F8' },
        orchid: { DEFAULT: '#BB8ED0', deep: '#7E4F96', mist: '#F1E8F6' },
        blush: { DEFAULT: '#F1E2E2', page: '#FBF7F7', border: '#E8D6D6' },
        ink: { DEFAULT: '#2B2430', soft: '#5F5663' },
        danger: { DEFAULT: '#B91C1C', mist: '#FEE2E2' },
      },
      borderRadius: { btn: '10px', card: '16px' },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'sans-serif'] },
    },
  },
} satisfies Config;

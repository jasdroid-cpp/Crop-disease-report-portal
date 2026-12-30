/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // New palette from the master prompt.
        primary: {
          50: '#F3F8F2',
          100: '#E6F0E3',
          200: '#C9E2C4',
          300: '#A8D2A0',
          400: '#8BCB65',
          500: '#5FA85A',
          600: '#3E9650',
          700: '#25834A',
          800: '#1B6238',
          900: '#123D2A',
        },
        accent: {
          50: '#FFFBEA',
          100: '#FFF3C6',
          200: '#FCE79A',
          300: '#F8D976',
          400: '#F3C969',
          500: '#E8B84A',
          600: '#D4A02E',
          700: '#B8861F',
          800: '#7A5A12',
        },
        leaf: '#8BCB65',
        gold: '#F3C969',
        cream: '#F3F8F2',
        ink: '#123D2A',
        muted: '#5B6B5F',
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      fontSize: {
        xs: ['0.875rem', { lineHeight: '1.35rem' }],
        sm: ['1rem', { lineHeight: '1.55rem' }],
        base: ['1.0625rem', { lineHeight: '1.7rem' }],
        lg: ['1.1875rem', { lineHeight: '1.8rem' }],
        xl: ['1.3125rem', { lineHeight: '1.9rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.3rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.55rem' }],
      },
      boxShadow: {
        card: '0 1px 3px rgba(18,61,42,0.08), 0 4px 14px rgba(18,61,42,0.06)',
        'card-hover': '0 4px 8px rgba(18,61,42,0.10), 0 12px 28px rgba(18,61,42,0.12)',
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(135deg, #123D2A 0%, #25834A 60%, #8BCB65 100%)',
      },
    },
  },
  plugins: [],
};
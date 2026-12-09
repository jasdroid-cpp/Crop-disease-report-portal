/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#E8F5E9',
          100: '#C8E6C9',
          200: '#A5D6A7',
          300: '#81C784',
          400: '#66BB6A',
          500: '#4CAF50',
          600: '#43A047',
          700: '#388E3C',
          800: '#2E7D32',
          900: '#1B5E20',
        },
        accent: {
          50: '#FFFDE7',
          100: '#FFF9C4',
          200: '#FFF59D',
          300: '#FFF176',
          400: '#FFEE58',
          500: '#F9A825',
          600: '#F57F17',
          700: '#E65100',
        },
        cream: '#F7F9F4',
        ink: '#183A24',
        muted: '#647067',
      },
      fontFamily: {
        sans: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      // Slightly larger type scale so text stays comfortable to read on
      // phones and laptops.
      fontSize: {
        xs: ['0.84375rem', { lineHeight: '1.25rem' }],
        sm: ['0.96875rem', { lineHeight: '1.5rem' }],
        base: ['1.0625rem', { lineHeight: '1.7rem' }],
        lg: ['1.1875rem', { lineHeight: '1.8rem' }],
        xl: ['1.3125rem', { lineHeight: '1.9rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.3rem' }],
        '4xl': ['2.25rem', { lineHeight: '2.55rem' }],
      },
      boxShadow: {
        card: '0 1px 3px rgba(24,58,36,0.08), 0 4px 14px rgba(24,58,36,0.06)',
        'card-hover': '0 4px 8px rgba(24,58,36,0.10), 0 12px 28px rgba(24,58,36,0.12)',
      },
    },
  },
  plugins: [],
};

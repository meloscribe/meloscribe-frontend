/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#121315',
        surface: '#181A1D',
        'surface-hover': '#1E2125',
        sunken: '#0E0F11',
        ivory: '#ECE7DD',
        muted: '#9A968F',
        meta: '#84807A',
        steel: '#4E6E8E',
        'steel-hover': '#5D80A3',
        gold: '#C4A46D',
        'gold-hover': '#D1B47F',
        crimson: '#B0343E',
        'crimson-light': '#C44C54',
        sage: '#70B88C',
        'sage-light': '#86B898',
        felt: '#5E131B',
        hairline: 'rgba(236, 231, 221, 0.08)',
        'hairline-hover': 'rgba(236, 231, 221, 0.20)',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        ui: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '6px',
        btn: '4px',
        badge: '2px',
      },
    },
  },
  plugins: [],
};

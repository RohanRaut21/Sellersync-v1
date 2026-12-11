import daisyui from 'daisyui';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // DaisyUI Forest Theme Green Palette for Brand Accents
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#1eb854', // DaisyUI Forest Primary
          600: '#179644',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        // DaisyUI Forest Deep Bark & Charcoal Palette for Smooth Integration
        slate: {
          950: '#110e0e', // Deep forest night background (base-200)
          900: '#171212', // DaisyUI Forest base-100 card surface
          850: '#1d1717',
          800: '#272020', // Forest card borders
          750: '#302828',
          700: '#3f3535',
          600: '#5e5252',
          500: '#867979',
          400: '#aea1a1',
          300: '#d2c8c8',
          200: '#e8e2e2',
          100: '#f5f2f2',
          50: '#faf8f8',
        },
        // DaisyUI Forest Secondary Emerald-Teal Palette
        indigo: {
          50: '#f0fdf9',
          100: '#ccfbef',
          200: '#99f6df',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#1db88e', // DaisyUI Forest Secondary
          600: '#159876',
          700: '#137960',
          800: '#13604d',
          900: '#134e40',
          950: '#042f27',
        }
      }
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: ["forest"],
    darkTheme: "forest",
    base: true,
    styled: true,
    utils: true,
  },
}

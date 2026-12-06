/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        reserve: {
          dark: '#1B4332',      // Deep confident forest green anchor
          primary: '#2D6A4F',   // Ripe leaf green
          light: '#52B788',     // Fresh stem green
          surface: '#F4F2EC',   // Warm pale cream / harvest parchment (never pure white)
          paper: '#ECE9DF',     // Soft warm-stone card surface
          inset: '#E4E0D4',     // Muted inset card / input surface
          ink: '#18241F',       // Deep forest-charcoal primary text
          obsidian: '#0A1A14',  // Deep futuristic forest-obsidian
          urgency: '#E8A33D',   // Warm amber/marigold accent
          amberText: '#B45309', // High-contrast daylight amber text on warm cream
          critical: '#C0392B',  // High-perishability alert red
          muted: '#5A6660',     // Subtle daylight slate
        }
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

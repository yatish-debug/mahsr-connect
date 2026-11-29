/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'mahsr-crimson': '#D32F2F',    // Primary brand, main CTAs, active stepper, accessible
        'mahsr-obsidian': '#1C1C1C',   // Dark surfaces, sticky navbar, hero container, boarding pass, footer
        'mahsr-alabaster': '#F8F0E6',  // Light page background, input fields, high-contrast text
        'mahsr-gold': '#C2A24F',       // Luxury highlights, Executive badges, selected seats, status pills
        'mahsr-silver': '#AAAAAA',     // Structural borders, divider lines, muted icons, booked seats
        'mahsr-ruby': '#B71C1C',       // Button hovers, urgent alerts, delayed status
        'mahsr-white': '#FFFFFF',      // Pure white text legibility over dark/red
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}


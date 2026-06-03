/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkbg: '#0B0E11',    // Deep slate background (Binance style)
        darkcard: '#161A1E',  // Dark panel background
        darkborder: '#2A3035',// Borders separating metrics grid
        neoncyan: '#00F2FE',  // Neon Cyan for interfaces
        neongreen: '#00C076', // Bright Green for Bull markets / Buy signals
        neonred: '#FF3B30',   // Bright Red for Bear markets / Sell signals
        neonpurple: '#8A2BE2',// AI electric purple highlights
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'marquee': 'marquee 25s linear infinite',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 242, 254, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 242, 254, 0.6)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' }
        }
      }
    },
  },
  plugins: [],
}

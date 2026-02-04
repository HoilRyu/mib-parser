/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#3B82F6',   // Blue-500
        success: '#22C55E',   // Green-500
        warning: '#F59E0B',   // Amber-500
        error: '#EF4444',     // Red-500
        'bg-main': '#0F172A', // slate-900
        'bg-card': '#1E293B', // slate-800
        'text-main': '#F8FAFC', // slate-50
      },
    },
  },
  plugins: [],
}

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { tajawal: ['Tajawal', 'sans-serif'], cairo: ['Cairo', 'sans-serif'], amiri: ['Amiri', 'serif'] },
      colors: {
        bg: '#F8FAFC', ink: '#1E293B',
        teal: { DEFAULT: '#0F766E', light: '#059669' },
        gold: '#D97706',
        night: '#0F172A', card: '#1E293B', emerald: '#10B981', warm: '#F59E0B'
      }
    }
  },
  plugins: []
}

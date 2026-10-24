/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6C2BD9',
          hover: '#5B21B6',
          light: '#F3EEFF',
          subtle: '#DDD6FE',
          dark: '#4C1D95',
        },
        surface: {
          bg: '#F8F8FA',
          card: '#FFFFFF',
          sidebar: '#FFFFFF',
          border: '#E4E4E7',
          hover: '#F4F4F5',
        },
        text: {
          primary: '#18181B',
          secondary: '#71717A',
          muted: '#A1A1AA',
        },
        status: {
          success: '#16A34A',
          'success-bg': '#DCFCE7',
          warning: '#F59E0B',
          'warning-bg': '#FEF3C7',
          danger: '#DC2626',
          'danger-bg': '#FEE2E2',
          info: '#2563EB',
          'info-bg': '#DBEAFE',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px 0 rgba(0, 0, 0, 0.02)',
        'card': '0 2px 8px -2px rgba(0, 0, 0, 0.05), 0 1px 4px -1px rgba(0, 0, 0, 0.03)',
        'dropdown': '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
      },
      borderRadius: {
        'card': '12px',
        'badge': '6px',
      }
    },
  },
  plugins: [],
}

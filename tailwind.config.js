/** @type {import('tailwindcss').Config} */
// Tailwind 主题配置：自定义奶油纸张色板与字体
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,vue}'],
  theme: {
    extend: {
      colors: {
        // 奶油米白色系（页面背景）
        cream: {
          50: '#FBF7EE',
          100: '#F5EFE3',
          200: '#EDE4D0',
          300: '#DDD0B4',
        },
        // 墨黑色（主文字）
        ink: {
          900: '#1A1A1A',
          700: '#3A3A3A',
          500: '#6B6B6B',
          300: '#A9A298',
        },
        // 8 种标签颜色
        tag: {
          red: '#E85D3F',
          yellow: '#E8B53F',
          green: '#3F6E5A',
          blue: '#3F58E8',
          purple: '#9C6BD4',
          pink: '#E88AA8',
          cyan: '#6B9DA8',
          gray: '#B8B0A0',
        },
      },
      fontFamily: {
        // 展示字体（衬线，书卷气）
        display: ['Fraunces', 'Georgia', 'serif'],
        // UI 正文字体（几何无衬线）
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        // 等宽字体（链接/代码）
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        // 纸片阴影
        paper:
          '0 1px 0 rgba(0,0,0,0.04), 0 2px 6px rgba(26,26,26,0.06), 0 8px 24px rgba(26,26,26,0.08)',
        'paper-hover':
          '0 2px 0 rgba(0,0,0,0.05), 0 6px 14px rgba(26,26,26,0.10), 0 18px 40px rgba(26,26,26,0.14)',
      },
      keyframes: {
        // 卡片入场
        'card-in': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        // 碰撞：左右卡片飞入
        'fly-left': {
          '0%': { opacity: '0', transform: 'translateX(-120%) rotate(-12deg)' },
          '60%': { opacity: '1', transform: 'translateX(10px) rotate(3deg)' },
          '100%': { opacity: '1', transform: 'translateX(0) rotate(0)' },
        },
        'fly-right': {
          '0%': { opacity: '0', transform: 'translateX(120%) rotate(12deg)' },
          '60%': { opacity: '1', transform: 'translateX(-10px) rotate(-3deg)' },
          '100%': { opacity: '1', transform: 'translateX(0) rotate(0)' },
        },
        // 震屏
        shake: {
          '0%,100%': { transform: 'translate(0,0)' },
          '20%': { transform: 'translate(-4px,2px)' },
          '40%': { transform: 'translate(4px,-2px)' },
          '60%': { transform: 'translate(-3px,-2px)' },
          '80%': { transform: 'translate(3px,2px)' },
        },
        // 抽屉滑入
        'drawer-in': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'card-in': 'card-in 0.5s ease-out both',
        'fly-left': 'fly-left 0.7s cubic-bezier(.2,1.2,.3,1) both',
        'fly-right': 'fly-right 0.7s cubic-bezier(.2,1.2,.3,1) both',
        shake: 'shake 0.45s ease-in-out',
        'drawer-in': 'drawer-in 0.32s ease-out both',
        'fade-in': 'fade-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
}

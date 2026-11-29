// OS のダークモード設定を監視するフック（グラフの色を切り替えるために使う）
import { useEffect, useState } from 'react'

const QUERY = '(prefers-color-scheme: dark)'

export function useDarkMode() {
  const [isDark, setIsDark] = useState(() => window.matchMedia(QUERY).matches)

  useEffect(() => {
    const media = window.matchMedia(QUERY)
    const handleChange = (e) => setIsDark(e.matches)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  return isDark
}

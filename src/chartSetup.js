// Chart.js の共通設定（使う部品の登録と、ライト/ダークの文字・線の色）
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'

// 円グラフ・棒グラフに必要な部品だけを登録する
ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

// フォントを画面の文字に合わせる
ChartJS.defaults.font.family = getComputedStyle(document.documentElement).fontFamily

// モードごとの文字色・目盛り線・グラフ背景の色
export function getChartTheme(isDark) {
  return isDark
    ? { text: '#efefef', subText: '#9c9c9c', grid: '#383838', surface: '#1f1f1f' }
    : { text: '#191919', subText: '#666666', grid: '#e6e6e6', surface: '#ffffff' }
}

// 月別の支出を、カテゴリごとに積み上げた棒グラフで表示するコンポーネント
import { Bar } from 'react-chartjs-2'
import { getChartTheme } from '../chartSetup.js'
import { CATEGORIES, formatMonth, formatYen, getCategoryColor, toMonth } from '../utils.js'

function MonthlyBarChart({ receipts, isDark }) {
  const theme = getChartTheme(isDark)

  // 月の一覧（古い順）
  const months = [...new Set(receipts.map((receipt) => toMonth(receipt.date)))].sort()

  // 「月 × カテゴリ」ごとに金額を合計する
  const totals = {}
  for (const receipt of receipts) {
    const month = toMonth(receipt.date)
    for (const item of receipt.items) {
      const key = `${month}|${item.category}`
      totals[key] = (totals[key] ?? 0) + item.price
    }
  }

  // データのあるカテゴリだけを系列にする（色はカテゴリに固定）
  const usedCategories = CATEGORIES.filter((category) => months.some((month) => totals[`${month}|${category}`]))

  const data = {
    labels: months.map(formatMonth),
    datasets: usedCategories.map((category) => ({
      label: category,
      data: months.map((month) => totals[`${month}|${category}`] ?? 0),
      backgroundColor: getCategoryColor(category, isDark),
      // 積み上げた区切りに背景色のすき間を入れる
      borderColor: theme.surface,
      borderWidth: { top: 2 },
      borderRadius: 4,
      borderSkipped: 'bottom',
      maxBarThickness: 48,
    })),
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { color: theme.subText },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        border: { display: false },
        grid: { color: theme.grid },
        ticks: { color: theme.subText, callback: (value) => formatYen(value) },
      },
    },
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: theme.text, usePointStyle: true, pointStyle: 'rectRounded', padding: 14 },
      },
      tooltip: {
        // 金額が0のカテゴリはツールチップに出さない
        filter: (ctx) => ctx.parsed.y > 0,
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: ${formatYen(ctx.parsed.y)}`,
          // 月の合計をツールチップの最後に出す
          footer: (ctxs) => `合計: ${formatYen(ctxs.reduce((sum, ctx) => sum + ctx.parsed.y, 0))}`,
        },
      },
    },
  }

  return (
    <div className="chart-box tall" role="img" aria-label="月別の支出をカテゴリごとに積み上げた棒グラフ">
      <Bar data={data} options={options} />
    </div>
  )
}

export default MonthlyBarChart

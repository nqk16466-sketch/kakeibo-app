// カテゴリ別の支出を円グラフで表示するコンポーネント
import { Pie } from 'react-chartjs-2'
import { getChartTheme } from '../chartSetup.js'
import { CATEGORIES, formatYen, getCategoryColor, sumItems } from '../utils.js'

function CategoryPieChart({ items, isDark }) {
  const theme = getChartTheme(isDark)
  // 金額のあるカテゴリだけをグラフにする（並び順と色はカテゴリ一覧の順で固定）
  const rows = CATEGORIES.map((category) => ({
    category,
    amount: sumItems(items.filter((item) => item.category === category)),
  })).filter((row) => row.amount > 0)
  const total = sumItems(items)

  if (rows.length === 0) {
    return <p className="empty">この期間のデータはありません。</p>
  }

  const data = {
    labels: rows.map((row) => row.category),
    datasets: [
      {
        data: rows.map((row) => row.amount),
        backgroundColor: rows.map((row) => getCategoryColor(row.category, isDark)),
        // 扇形どうしの境目に背景色の線を入れて見分けやすくする
        borderColor: theme.surface,
        borderWidth: 2,
        hoverOffset: 6,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: theme.text, usePointStyle: true, pointStyle: 'rectRounded', padding: 14 },
      },
      tooltip: {
        callbacks: {
          // ツールチップに金額と割合を出す
          label: (ctx) => ` ${formatYen(ctx.parsed)}（${Math.round((ctx.parsed / total) * 100)}%）`,
        },
      },
    },
  }

  return (
    <div className="chart-box" role="img" aria-label="カテゴリ別の支出の円グラフ。数値は下の表を参照">
      <Pie data={data} options={options} />
    </div>
  )
}

export default CategoryPieChart

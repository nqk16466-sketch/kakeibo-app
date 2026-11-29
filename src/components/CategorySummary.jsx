// カテゴリ別の合計金額を表で表示するコンポーネント（グラフの数値を表でも確認できるようにする）
import { CATEGORIES, formatYen, getCategoryColor, sumItems } from '../utils.js'

function CategorySummary({ items, isDark }) {
  const total = sumItems(items)
  // 金額のあるカテゴリだけを、金額の大きい順に並べる
  const rows = CATEGORIES.map((category) => ({
    category,
    amount: sumItems(items.filter((item) => item.category === category)),
  }))
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount)

  if (rows.length === 0) return null

  return (
    <table className="summary-table">
      <thead>
        <tr>
          <th scope="col">カテゴリ</th>
          <th scope="col" className="num">金額</th>
          <th scope="col" className="num">割合</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.category}>
            <td>
              <span className="swatch" style={{ background: getCategoryColor(row.category, isDark) }} aria-hidden="true" />
              {row.category}
            </td>
            <td className="num">{formatYen(row.amount)}</td>
            <td className="num">{Math.round((row.amount / total) * 100)}%</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">合計</th>
          <td className="num">{formatYen(total)}</td>
          <td className="num">100%</td>
        </tr>
      </tfoot>
    </table>
  )
}

export default CategorySummary

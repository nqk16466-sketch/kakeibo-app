// 登録済みのレシートと商品を一覧表示するコンポーネント
// 日付・店名・カテゴリの修正や、商品・レシートの削除もここで行う
import { CATEGORIES, formatYen, sumItems, getReceiptWarnings } from '../utils.js'

function ReceiptList({ receipts, onUpdateReceipt, onDeleteReceipt, onUpdateItem, onDeleteItem }) {
  // 新しい日付順に並べる
  const sorted = [...receipts].sort((a, b) => b.date.localeCompare(a.date))

  // 削除前に確認する
  function handleDeleteReceipt(receipt) {
    if (window.confirm(`${receipt.date} ${receipt.storeName || 'レシート'} を削除しますか？`)) {
      onDeleteReceipt(receipt.id)
    }
  }

  return (
    <section className="panel">
      <h2>読み取った明細</h2>
      {sorted.length === 0 && <p className="empty">まだレシートが登録されていません。</p>}
      {sorted.map((receipt) => {
        const total = sumItems(receipt.items)
        // レシートに印字された合計と、読み取った商品の合計がずれていれば注意を出す
        const hasMismatch = receipt.printedTotal > 0 && receipt.printedTotal !== total
        // 金額のマイナス・重複登録の注意
        const warnings = getReceiptWarnings(receipt, receipts)
        return (
          <article key={receipt.id} className="receipt-card">
            <div className="receipt-header">
              <input
                type="date"
                value={receipt.date}
                aria-label="購入日"
                onChange={(e) => e.target.value && onUpdateReceipt(receipt.id, { date: e.target.value })}
              />
              <input
                type="text"
                className="store-input"
                value={receipt.storeName}
                placeholder="店名"
                aria-label="店名"
                onChange={(e) => onUpdateReceipt(receipt.id, { storeName: e.target.value })}
              />
              <strong className="receipt-total">{formatYen(total)}</strong>
              <button type="button" className="delete-button" onClick={() => handleDeleteReceipt(receipt)}>
                削除
              </button>
            </div>
            {receipt.tax > 0 && (
              <p className="receipt-tax">
                {receipt.taxType === '内税' ? 'うち消費税' : '消費税'} {formatYen(receipt.tax)}
                {receipt.taxType !== '不明' && `（${receipt.taxType}）`}
              </p>
            )}
            {hasMismatch && (
              <p className="message warning">
                レシートの合計（{formatYen(receipt.printedTotal)}）と商品の合計が一致しません。税や割引の読み取りを確認してください。
              </p>
            )}
            {warnings.map((warning) => (
              <p key={warning} className="message warning">{warning}</p>
            ))}
            <table className="item-table">
              <thead>
                <tr>
                  <th scope="col">商品名</th>
                  <th scope="col" className="num">金額</th>
                  <th scope="col">カテゴリ</th>
                  <th scope="col"><span className="visually-hidden">操作</span></th>
                </tr>
              </thead>
              <tbody>
                {receipt.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td className={item.price < 0 ? 'num negative' : 'num'}>{formatYen(item.price)}</td>
                    <td>
                      <select
                        value={item.category}
                        aria-label={`${item.name} のカテゴリ`}
                        onChange={(e) => onUpdateItem(receipt.id, item.id, { category: e.target.value })}
                      >
                        {CATEGORIES.map((category) => (
                          <option key={category} value={category}>{category}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`${item.name} を削除`}
                        onClick={() => onDeleteItem(receipt.id, item.id)}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        )
      })}
    </section>
  )
}

export default ReceiptList

// 家計簿アプリ全体：レシートデータの管理と画面の組み立て
import { useEffect, useMemo, useState } from 'react'
import ReceiptUploader from './components/ReceiptUploader.jsx'
import ReceiptList from './components/ReceiptList.jsx'
import CategorySummary from './components/CategorySummary.jsx'
import CategoryPieChart from './components/CategoryPieChart.jsx'
import MonthlyBarChart from './components/MonthlyBarChart.jsx'
import { STORAGE_KEY, toMonth, formatMonth } from './utils.js'
import { useDarkMode } from './useDarkMode.js'

// 保存済みのレシートを localStorage から読み込む（壊れていたら空にする）
function loadReceipts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function App() {
  const [receipts, setReceipts] = useState(loadReceipts)
  // 集計対象の月（'all' のときは全期間）
  const [selectedMonth, setSelectedMonth] = useState('all')
  const isDark = useDarkMode()

  // レシートが変わるたびに localStorage へ保存する
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(receipts))
  }, [receipts])

  // データがある月の一覧（新しい順）
  const months = useMemo(() => {
    const set = new Set(receipts.map((receipt) => toMonth(receipt.date)))
    return [...set].sort().reverse()
  }, [receipts])

  // 選んでいた月のデータがなくなったら、全期間表示に戻す
  const activeMonth = selectedMonth === 'all' || months.includes(selectedMonth) ? selectedMonth : 'all'

  // 選んだ月の商品だけを取り出す（円グラフ・カテゴリ集計用）
  const filteredItems = useMemo(() => {
    return receipts
      .filter((receipt) => activeMonth === 'all' || toMonth(receipt.date) === activeMonth)
      .flatMap((receipt) => receipt.items)
  }, [receipts, activeMonth])

  // 読み取ったレシートを先頭に追加する
  function addReceipt(receipt) {
    setReceipts((prev) => [receipt, ...prev])
  }

  // レシート1枚を削除する
  function deleteReceipt(receiptId) {
    setReceipts((prev) => prev.filter((receipt) => receipt.id !== receiptId))
  }

  // レシートの一部（日付・店名など）を書き換える
  function updateReceipt(receiptId, changes) {
    setReceipts((prev) =>
      prev.map((receipt) => (receipt.id === receiptId ? { ...receipt, ...changes } : receipt)),
    )
  }

  // 商品1件の内容（カテゴリなど）を書き換える
  function updateItem(receiptId, itemId, changes) {
    setReceipts((prev) =>
      prev.map((receipt) =>
        receipt.id === receiptId
          ? { ...receipt, items: receipt.items.map((item) => (item.id === itemId ? { ...item, ...changes } : item)) }
          : receipt,
      ),
    )
  }

  // 商品1件を削除する（商品がなくなったレシートは丸ごと消す）
  function deleteItem(receiptId, itemId) {
    setReceipts((prev) =>
      prev
        .map((receipt) =>
          receipt.id === receiptId
            ? { ...receipt, items: receipt.items.filter((item) => item.id !== itemId) }
            : receipt,
        )
        .filter((receipt) => receipt.items.length > 0),
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>レシート家計簿</h1>
        <p className="app-lead">レシートの写真をアップロードすると、商品と金額を自動で読み取ってカテゴリ別に集計します。</p>
      </header>

      <ReceiptUploader receipts={receipts} onAdd={addReceipt} />

      <section className="panel">
        <div className="panel-header">
          <h2>集計</h2>
          <label className="month-filter">
            期間
            <select value={activeMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
              <option value="all">すべて</option>
              {months.map((month) => (
                <option key={month} value={month}>{formatMonth(month)}</option>
              ))}
            </select>
          </label>
        </div>
        {receipts.length === 0 ? (
          <p className="empty">まだデータがありません。レシートを読み取るとここに集計が表示されます。</p>
        ) : (
          <div className="charts">
            <div className="chart-card">
              <h3>カテゴリ別の支出{activeMonth !== 'all' && `（${formatMonth(activeMonth)}）`}</h3>
              <CategoryPieChart items={filteredItems} isDark={isDark} />
              <CategorySummary items={filteredItems} isDark={isDark} />
            </div>
            <div className="chart-card">
              <h3>月別の支出</h3>
              <MonthlyBarChart receipts={receipts} isDark={isDark} />
            </div>
          </div>
        )}
      </section>

      <ReceiptList
        receipts={receipts}
        onUpdateReceipt={updateReceipt}
        onDeleteReceipt={deleteReceipt}
        onUpdateItem={updateItem}
        onDeleteItem={deleteItem}
      />
    </div>
  )
}

export default App

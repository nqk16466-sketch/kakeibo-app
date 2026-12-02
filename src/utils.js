// 画面全体で使う小さな関数・定数
import { CATEGORIES } from '../shared/categories.js'

export { CATEGORIES }

// localStorage に保存するときのキー
export const STORAGE_KEY = 'kakeibo-app.receipts'

// カテゴリごとのグラフの色（並び順は CATEGORIES と同じ。色覚の多様性に配慮して検証済みの配色）
// ライトモード用とダークモード用で、同じ色相の明るさ違いを使う
const CATEGORY_COLORS_LIGHT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']
const CATEGORY_COLORS_DARK = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263']

// カテゴリ名から色を取り出す（色は順位ではなくカテゴリに固定されるので、絞り込んでも色が変わらない）
export function getCategoryColor(category, isDark) {
  const colors = isDark ? CATEGORY_COLORS_DARK : CATEGORY_COLORS_LIGHT
  const index = CATEGORIES.indexOf(category)
  return colors[index === -1 ? colors.length - 1 : index]
}

// 金額を「¥1,234」の形にする
export function formatYen(value) {
  return `¥${value.toLocaleString('ja-JP')}`
}

// 「2026-11-29」から「2026-11」（月）を取り出す
export function toMonth(date) {
  return date.slice(0, 7)
}

// 「2026-11」を「2026年11月」の表示にする
export function formatMonth(month) {
  const [year, m] = month.split('-')
  return `${year}年${Number(m)}月`
}

// 今日の日付を YYYY-MM-DD 形式で返す（ローカル時刻基準）
export function today() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// レシート1枚の合計金額
export function sumItems(items) {
  return items.reduce((total, item) => total + item.price, 0)
}

// 金額がマイナスの商品を取り出す（割引行の読み取りミスなどの可能性がある）
export function findNegativeItems(items) {
  return items.filter((item) => item.price < 0)
}

// 同じ購入日・合計金額の別のレシートを探す（同じレシートの二重登録の可能性がある）
export function findDuplicateReceipts(receipts, target) {
  const total = sumItems(target.items)
  return receipts.filter(
    (receipt) => receipt.id !== target.id && receipt.date === target.date && sumItems(receipt.items) === total,
  )
}

// レシート1枚の注意メッセージ（金額のマイナス・重複）をまとめて返す
export function getReceiptWarnings(receipt, receipts) {
  const warnings = []
  const negativeItems = findNegativeItems(receipt.items)
  if (negativeItems.length > 0) {
    const names = negativeItems.map((item) => item.name).join('、')
    warnings.push(`金額がマイナスの商品があります（${names}）。読み取り結果を確認してください。`)
  }
  if (sumItems(receipt.items) < 0 || receipt.printedTotal < 0) {
    warnings.push('合計金額がマイナスになっています。金額を確認してください。')
  }
  if (findDuplicateReceipts(receipts, receipt).length > 0) {
    warnings.push(
      `同じ日付（${receipt.date}）・合計金額（${formatYen(sumItems(receipt.items))}）のレシートが既に登録されています。二重登録でないか確認してください。`,
    )
  }
  return warnings
}

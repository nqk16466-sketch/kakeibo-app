// レシート画像を選んでバックエンドに送り、読み取り結果を受け取るコンポーネント
import { useEffect, useState } from 'react'
import { today, formatYen, getReceiptWarnings } from '../utils.js'

function ReceiptUploader({ receipts, onAdd }) {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [warnings, setWarnings] = useState([])

  // プレビュー用のURLを作り、不要になったら解放する
  useEffect(() => {
    if (!file) {
      setPreviewUrl('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  // 画像が選ばれたとき
  function handleFileChange(e) {
    setFile(e.target.files[0] ?? null)
    setError('')
    setMessage('')
    setWarnings([])
  }

  // 「読み取る」ボタンが押されたとき：バックエンド経由で Claude API に画像を送る
  async function handleSubmit(e) {
    e.preventDefault()
    if (!file || isLoading) return

    setIsLoading(true)
    setError('')
    setMessage('')
    setWarnings([])
    try {
      const formData = new FormData()
      formData.append('image', file)
      const res = await fetch('/api/receipts/scan', { method: 'POST', body: formData })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error ?? '読み取りに失敗しました。')
      }

      // 画面で扱いやすいように、レシートと商品にIDを振って登録する
      const items = data.items.map((item) => ({ ...item, id: crypto.randomUUID() }))
      // 外税のときは商品の金額に税が含まれないので、消費税を1行として加えて合計に含める
      // （内税のときは商品の金額に含まれているため、加えると二重に数えてしまう）
      if (data.taxType === '外税' && data.tax > 0) {
        items.push({ id: crypto.randomUUID(), name: '消費税（外税）', price: data.tax, category: 'その他' })
      }
      const receipt = {
        id: crypto.randomUUID(),
        date: data.date || today(),
        storeName: data.storeName || '',
        printedTotal: data.total,
        taxType: data.taxType,
        tax: data.tax,
        items,
        createdAt: new Date().toISOString(),
      }
      // 登録は止めずに、金額のマイナスや重複の可能性があれば警告を出す
      setWarnings(getReceiptWarnings(receipt, receipts))
      onAdd(receipt)
      const taxMessage = data.tax > 0 ? `消費税（${data.taxType}）${formatYen(data.tax)}を読み取りました。` : ''
      setMessage(`${data.items.length}件の商品を読み取りました。${taxMessage}${data.date ? '' : '日付が読み取れなかったため、今日の日付で登録しました。'}`)
      setFile(null)
      e.target.reset()
    } catch (err) {
      // fetch 自体が失敗した場合（サーバー未起動など）もここに来る
      setError(err instanceof TypeError ? 'サーバーに接続できません。バックエンドが起動しているか確認してください。' : err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="panel">
      <h2>レシートを読み取る</h2>
      <form className="uploader" onSubmit={handleSubmit}>
        <label className="file-picker">
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={handleFileChange} />
          <span>{file ? file.name : '画像を選択（JPEG / PNG / WebP / GIF、5MBまで）'}</span>
        </label>
        {previewUrl && <img className="preview" src={previewUrl} alt="選択したレシートのプレビュー" />}
        <button type="submit" className="primary-button" disabled={!file || isLoading}>
          {isLoading ? '読み取り中…' : '読み取る'}
        </button>
      </form>
      {error && <p className="message error" role="alert">{error}</p>}
      {message && <p className="message success" role="status">{message}</p>}
      {warnings.map((warning) => (
        <p key={warning} className="message warning" role="alert">{warning}</p>
      ))}
    </section>
  )
}

export default ReceiptUploader

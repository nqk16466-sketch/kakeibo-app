// レシート画像を選んでバックエンドに送り、読み取り結果を受け取るコンポーネント
import { useEffect, useState } from 'react'
import { today } from '../utils.js'

function ReceiptUploader({ onAdd }) {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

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
  }

  // 「読み取る」ボタンが押されたとき：バックエンド経由で Claude API に画像を送る
  async function handleSubmit(e) {
    e.preventDefault()
    if (!file || isLoading) return

    setIsLoading(true)
    setError('')
    setMessage('')
    try {
      const formData = new FormData()
      formData.append('image', file)
      const res = await fetch('/api/receipts/scan', { method: 'POST', body: formData })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error ?? '読み取りに失敗しました。')
      }

      // 画面で扱いやすいように、レシートと商品にIDを振って登録する
      onAdd({
        id: crypto.randomUUID(),
        date: data.date || today(),
        storeName: data.storeName || '',
        printedTotal: data.total,
        items: data.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
        createdAt: new Date().toISOString(),
      })
      setMessage(`${data.items.length}件の商品を読み取りました。${data.date ? '' : '日付が読み取れなかったため、今日の日付で登録しました。'}`)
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
    </section>
  )
}

export default ReceiptUploader

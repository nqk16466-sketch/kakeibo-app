// レシート読み取り用のバックエンドサーバー
// ブラウザには APIキーを渡さず、このサーバーから Claude API を呼び出す
import 'dotenv/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import multer from 'multer'
import Anthropic from '@anthropic-ai/sdk'
import { readReceipt } from './receipt.js'

const PORT = Number(process.env.PORT) || 3001

// 受け付ける画像形式（Claude API が対応している形式）
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
// アップロードできる画像の最大サイズ（5MB）
const MAX_FILE_SIZE = 5 * 1024 * 1024

if (!process.env.ANTHROPIC_API_KEY) {
  console.warn('[警告] ANTHROPIC_API_KEY が設定されていません。.env.example を .env にコピーしてキーを設定してください。')
}

const app = express()

// 画像はディスクに保存せず、メモリ上で受け取ってそのまま Claude に渡す
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new UserError('JPEG / PNG / WebP / GIF の画像を選んでください。'))
    }
  },
})

// 利用者に見せてよいエラー（入力ミスなど）を表すクラス
class UserError extends Error {}

// レシート画像を受け取り、読み取った内容を JSON で返す
app.post('/api/receipts/scan', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new UserError('画像ファイルが送信されていません。')
    }
    // APIキー未設定のまま Claude API を呼ぶと分かりにくいエラーになるため、先に確認する
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(500).json({ error: 'サーバーにAPIキーが設定されていません。.env に ANTHROPIC_API_KEY を設定して再起動してください。' })
    }
    const result = await readReceipt(req.file.buffer, req.file.mimetype)
    res.json(result)
  } catch (error) {
    next(error)
  }
})

// 本番用：ビルド済みのフロントエンド（dist）があれば配信する
const distDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
app.use(express.static(distDir))

// エラーをまとめて処理し、画面に表示できるメッセージを返す
app.use((error, req, res, next) => {
  if (error instanceof UserError || error.name === 'ReceiptReadError') {
    return res.status(400).json({ error: error.message })
  }
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? '画像サイズが大きすぎます（5MBまで）。'
      : '画像のアップロードに失敗しました。'
    return res.status(400).json({ error: message })
  }
  // Claude API のエラーは種類ごとに分けて案内する（具体的なものから順に判定）
  if (error instanceof Anthropic.AuthenticationError) {
    console.error(error)
    return res.status(500).json({ error: 'APIキーが正しくありません。サーバーの .env を確認してください。' })
  }
  if (error instanceof Anthropic.RateLimitError) {
    return res.status(429).json({ error: 'APIの利用制限に達しました。少し待ってからもう一度お試しください。' })
  }
  if (error instanceof Anthropic.APIConnectionError) {
    console.error(error)
    return res.status(502).json({ error: 'Claude API に接続できませんでした。ネットワークを確認してください。' })
  }
  if (error instanceof Anthropic.APIError) {
    console.error(error)
    return res.status(502).json({ error: `Claude API でエラーが発生しました（${error.status ?? '不明'}）。` })
  }
  console.error(error)
  res.status(500).json({ error: 'サーバーで予期しないエラーが発生しました。' })
})

app.listen(PORT, () => {
  console.log(`バックエンドを起動しました: http://localhost:${PORT}`)
})

// Claude API を使ってレシート画像から商品名・金額・日付を読み取る処理
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { CATEGORIES } from '../shared/categories.js'

// 使用するモデル（Claude Haiku の最新版）
const MODEL = 'claude-haiku-5-5'

// APIキーは環境変数 ANTHROPIC_API_KEY（.env）から自動で読み込まれる
const client = new Anthropic()

// Claude に返してもらう JSON の形（構造化出力で、この形どおりの応答が保証される）
const ReceiptSchema = z.object({
  isReceipt: z.boolean().describe('画像がレシート・領収書であれば true'),
  storeName: z.string().describe('店名。読み取れなければ空文字'),
  date: z.string().describe('購入日（YYYY-MM-DD 形式）。読み取れなければ空文字'),
  items: z.array(
    z.object({
      name: z.string().describe('商品名'),
      price: z.number().int().describe('その行の金額（円、税込、割引適用後。数量分を含む）'),
      category: z.enum(CATEGORIES).describe('商品のカテゴリ'),
    }),
  ),
  total: z.number().int().describe('レシートに書かれた合計金額（円）。読み取れなければ 0'),
  taxType: z.enum(['内税', '外税', '不明']).describe('商品の金額が税込なら「内税」、税抜で消費税が別に加算されていれば「外税」'),
  tax: z.number().int().describe('レシートに書かれた消費税額の合計（円。8%・10%などの税率ごとの額を合計）。書かれていなければ 0'),
})

// Claude への指示文
const SYSTEM_PROMPT = `あなたは家計簿アプリのレシート読み取り担当です。
画像のレシートから、購入した商品を1行ずつ読み取ってください。

- 商品名はレシートの表記を基本とし、略称は分かる範囲で読みやすく補ってください。
- 金額は円単位の整数にしてください。値引き・割引の行は、対象の商品の金額から差し引いてください。
- 小計・合計・消費税・お預かり・お釣り・ポイントの行は商品に含めないでください。
- 外税のレシートで商品ごとの税込金額が書かれていない場合は、表示されている本体価格をそのまま使ってください。
- 消費税は商品とは別に、税額を tax に入れてください。
  - 商品の金額が税込で「うち消費税」「(内税)」などと書かれていれば taxType は「内税」
  - 商品の金額が税抜で、消費税が小計に加算されて合計になっていれば taxType は「外税」
  - 8%・10% など税率ごとに書かれている場合は、税額を合計してください
  - 消費税の記載がなければ tax は 0、taxType は「不明」にしてください
- カテゴリは次から選んでください: ${CATEGORIES.join('、')}
  - スーパーやコンビニで買った食材・飲料・お菓子は「食費」
  - 飲食店での食事やテイクアウトは「外食」
  - 洗剤・ティッシュ・文房具などの消耗品は「日用品」
  - 薬・マスク・化粧品などは「医療・衛生」
- 画像がレシートでない場合は isReceipt を false にし、items は空にしてください。`

// 読み取りに失敗したときのエラー（利用者向けのメッセージを持つ）
class ReceiptReadError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ReceiptReadError'
  }
}

/**
 * レシート画像を読み取って、商品の一覧を返す
 * @param {Buffer} imageBuffer 画像データ
 * @param {string} mediaType 画像の MIME タイプ（image/jpeg など）
 */
export async function readReceipt(imageBuffer, mediaType) {
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM_PROMPT,
    // 文字の読み取りが中心の単純な作業なので、思考の深さは低めにして速度とコストを抑える
    output_config: {
      effort: 'low',
      format: zodOutputFormat(ReceiptSchema),
    },
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: mediaType, data: imageBuffer.toString('base64') },
          },
          { type: 'text', text: 'このレシートを読み取ってください。' },
        ],
      },
    ],
  })

  // 安全上の理由で応答が拒否された場合
  if (response.stop_reason === 'refusal') {
    throw new ReceiptReadError('この画像は読み取れませんでした。別の画像でお試しください。')
  }
  // 出力が途中で切れた場合（商品数が非常に多いなど）
  if (response.stop_reason === 'max_tokens') {
    throw new ReceiptReadError('レシートの内容が多すぎて読み取りきれませんでした。')
  }

  const receipt = response.parsed_output
  if (!receipt) {
    throw new ReceiptReadError('読み取り結果を解析できませんでした。もう一度お試しください。')
  }
  if (!receipt.isReceipt) {
    throw new ReceiptReadError('レシートの画像ではないようです。')
  }
  if (receipt.items.length === 0) {
    throw new ReceiptReadError('商品を読み取れませんでした。明るく、文字がはっきり写った画像でお試しください。')
  }

  return {
    storeName: receipt.storeName,
    // 日付は YYYY-MM-DD の形式のときだけ採用する（それ以外は画面側で今日の日付を入れる）
    date: /^\d{4}-\d{2}-\d{2}$/.test(receipt.date) ? receipt.date : '',
    items: receipt.items,
    total: receipt.total,
    taxType: receipt.taxType,
    tax: receipt.tax,
  }
}

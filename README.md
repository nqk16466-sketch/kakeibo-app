# レシート家計簿

レシートの画像をアップロードすると、Claude API（Claude Haiku 5.5）が商品名・金額・日付を読み取り、カテゴリ別に自動分類して集計する家計簿アプリです。

## 機能

- レシート画像のアップロードと自動読み取り（商品名・金額・日付・店名）
- カテゴリ（食費・外食・日用品・交通費・医療・衛生・衣服・娯楽・その他）への自動分類
- カテゴリ別の円グラフと集計表（期間で絞り込み可）、月別の積み上げ棒グラフ（Chart.js）
- 読み取り結果の修正（日付・店名・カテゴリ）と削除
- データはブラウザの localStorage に保存（リロードしても消えません）

## 構成

```
server/        バックエンド（Express）。Claude API を呼び出す
  index.js     APIサーバー（画像の受け取り・エラー処理）
  receipt.js   Claude によるレシート読み取り
shared/
  categories.js  カテゴリ一覧（フロント・バックエンド共通）
src/           フロントエンド（React + Vite）
```

APIキーはバックエンドだけが持ち、ブラウザには渡しません。ブラウザは `/api/receipts/scan` に画像を送り、バックエンドが Claude API を呼び出します。

## セットアップ

1. 依存パッケージをインストール

   ```
   npm install
   ```

2. `.env.example` を `.env` にコピーし、`ANTHROPIC_API_KEY` に自分のAPIキーを設定（`.env` は `.gitignore` 済み）

3. 開発サーバーを起動（バックエンドとフロントエンドが同時に起動します）

   ```
   npm run dev
   ```

   ブラウザで http://localhost:5173 を開きます。

## 本番用の起動

```
npm run build
npm start
```

http://localhost:3001 でビルド済みの画面と API の両方を配信します。

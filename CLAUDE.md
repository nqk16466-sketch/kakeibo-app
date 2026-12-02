# CLAUDE.md

このファイルは、本リポジトリで作業する Claude Code へのガイドです。

## プロジェクト概要

- 名称: kakeibo-app（レシート家計簿）
- 概要: レシート画像をアップロードすると Claude API が商品名・金額・日付を読み取り、カテゴリ別に自動分類・集計する家計簿 Web アプリ
- データはブラウザの localStorage（キー: `kakeibo-app.receipts`）に保存され、リロードしても残る
- 消費税: 読み取り時に税額と内税/外税を受け取る。外税のときだけ「消費税（外税）」の行を明細に加えて合計に含める（内税は商品の金額に含まれるため、行を加えると二重計上になる）
- 入力チェック: 金額がマイナスの商品・同じ購入日と合計金額のレシートがあれば警告を出す（登録は止めない）。判定は `src/utils.js` の `getReceiptWarnings` に集約
- リポジトリ: https://github.com/nqk16466-sketch/kakeibo-app

## 技術スタック

- フロントエンド: React 19（JavaScript / JSX、TypeScript は未使用）+ Vite 8
- グラフ: Chart.js 4 + react-chartjs-2（円グラフ・積み上げ棒グラフ）
- バックエンド: Node.js + Express 5（画像受け取りは multer のメモリストレージ）
- Claude API: `@anthropic-ai/sdk`。モデルは `claude-haiku-5-5`（Haiku の最新版）。構造化出力（`client.messages.parse` + `zodOutputFormat`）で JSON を受け取る
- スタイル: 素の CSS（`src/index.css` に集約。ライト/ダークは OS 設定に追従）
- 状態管理: React の `useState` / `useEffect` / `useMemo` のみ
- パッケージマネージャー: npm

## よく使うコマンド

- 依存関係のインストール: `npm install`
- 開発サーバー起動: `npm run dev`（バックエンド :3001 と Vite :5173 を同時起動。`/api` は Vite のプロキシでバックエンドへ転送）
- 本番ビルド: `npm run build`
- 本番起動: `npm start`（:3001 で API とビルド済み画面 `dist/` を配信）
- Lint / テスト: 未導入。変更後は最低限 `npm run build` が通ることを確認する

## APIキーとセキュリティ

- APIキーは `.env` の `ANTHROPIC_API_KEY` で管理する（雛形は `.env.example`）。`.env` は `.gitignore` 済みで、絶対にコミットしない
- Claude API はバックエンド（`server/`）からのみ呼ぶ。ブラウザ側のコードに APIキーや Anthropic SDK を持ち込まない
- 利用者向けのエラーメッセージは日本語で、内部の詳細（スタックトレースなど）は画面に出さずサーバーのログにだけ出す

## ディレクトリ構成

```
server/
  index.js              Express サーバー（画像受け取り・エラー処理・dist 配信）
  receipt.js            Claude API によるレシート読み取り（プロンプト・出力スキーマ）
shared/
  categories.js         カテゴリ一覧（フロント・バックエンド共通。分類の選択肢とグラフの色順を兼ねる）
src/
  main.jsx              エントリーポイント
  App.jsx               レシートデータの状態管理と localStorage への保存
  utils.js              定数・金額/日付の整形・カテゴリ色・レシートの警告判定
  chartSetup.js         Chart.js の部品登録とライト/ダークの色
  useDarkMode.js        OS のダークモード設定を監視するフック
  index.css             全体のスタイル
  components/
    ReceiptUploader.jsx   画像の選択とバックエンドへの送信
    ReceiptList.jsx       明細の一覧・修正・削除
    CategorySummary.jsx   カテゴリ別の集計表
    CategoryPieChart.jsx  カテゴリ別の円グラフ
    MonthlyBarChart.jsx   月別の積み上げ棒グラフ
```

## コーディング規約

- コメントは日本語で書く
- 既存コードのスタイル・命名規則に合わせる（PascalCase のコンポーネントは `src/components/` に1ファイル1つ、`function` 宣言 + 末尾で `export default`、import は拡張子まで書く）
- props のイベント関数は `on` + 動詞（`onAdd`、`onDeleteItem`）、コンポーネント内のハンドラは `handle` + 対象（`handleSubmit`）
- localStorage のキーは `kakeibo-app.` を接頭辞にする
- UI の文言は日本語。アイコンだけのボタンなどには `aria-label` を付ける
- カテゴリを追加・変更するときは `shared/categories.js` を編集する。グラフの色は `src/utils.js` の色配列と同じ順番で対応するので、8件を超える場合は色の追加方法も検討する
- 変更は依頼された範囲に留め、無関係なリファクタリングは行わない

## Git 運用ルール

- **コードを変更したら、そのたびにコミットして GitHub（`origin` の `main`）にプッシュする。**
  - 変更が一区切りついたら（`npm run build` が通ることを確認してから）、`git add` → `git commit` → `git push` まで行う
  - 変更をコミットしないまま次の作業に進まない
  - 1コミットには1つのまとまった変更を入れる
- コミットメッセージは変更内容が分かるように簡潔に書く（日本語可）
  - 例: `レシートの手入力機能を追加`、`日付の読み取り失敗時の処理を修正`
- `.env`、認証情報、APIキーなどの秘密情報は絶対にコミットしない（`.gitignore` に追加する）
- `git push --force` や `git reset --hard` など履歴を破壊する操作は、ユーザーの明示的な指示がない限り行わない
- プッシュに失敗した場合（コンフリクト、認証エラーなど）は、勝手に強制解決せずユーザーに報告する

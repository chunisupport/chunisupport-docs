# ChuniSupport ガイド

ChuniSupportのガイドサイトです。AstroとStarlightで構築しています。

## ローカル開発

Node.js 22.23.4以上が必要です（Astro 7.4系の要件）。

```sh
npm install
npm run dev
```

ブックマークレットの配布先をローカルで変更する場合は、`.env.example` を `.env` にコピーして値を編集します。

```powershell
Copy-Item .env.example .env
```

本番ビルドは次のコマンドで確認できます。

```sh
npm run build
npm run preview
```

## コンテンツの更新

- [お知らせの書き方](docs/announcements.md)

## Cloudflare Workers

Astro の静的出力 `dist` を Workers Static Assets で配信します。本番とステージングの 2 Worker 構成で運用します。

### ローカル確認

```sh
npm run preview:workers
```

独自 404 ページ、`public/_headers`、`public/_redirects` を含む配信を確認できます。

### Workers Builds の設定

| 設定 | 本番 (`chunisupport-docs`) | ステージング (`chunisupport-docs-staging`) |
| --- | --- | --- |
| Production branch | `main` | `develop` |
| Build command | `npm run build` | `npm run build` |
| Deploy command | `npx wrangler deploy --env=""` | `npx wrangler deploy --env staging` |
| Preview builds | 無効 | 有効（Preview command: `npx wrangler preview --env staging`、PRにプレビューURLがコメントされる） |
| Custom Domain | `docs.chunisupport.net` | `docs.chunisup-dev.f5.si` |
| `NODE_VERSION` | `22.23.4` | `22.23.4` |
| `SITE_URL` | `https://docs.chunisupport.net` | `https://docs.chunisup-dev.f5.si` |

## 環境変数

- `SITE_URL`: サイトの公開URL。お知らせフィード内のリンク生成などに使用します。
- `PUBLIC_APP_URL`: ChuniSupport本体の公開URL。「ChuniSupportを開く」リンクに使用します。
- `PUBLIC_BOOKMARKLET_URL`: JavaScriptファイルを配信するベースURL
- `PUBLIC_BOOKMARKLET_ENTRYPOINT`: 読み込むJavaScriptファイル名
- `PUBLIC_STATIC_API_BASE_URL`: キャッシュ済み静的APIデータのベースURL

未設定時は `astro.config.mjs` の既定値を使用します。Cloudflare Workers Builds で変更する場合は、ビルド時の環境変数（Build variables）として設定してください。

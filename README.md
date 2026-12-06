# Study Forge

教材の写真からAIで復習問題を作成し、問題集として学習できる日本語のWebアプリです。問題集と学習状況はブラウザーの `localStorage` に保存されます。

## Render へのデプロイ

1. このリポジトリを Render に接続し、Blueprint (`render.yaml`) としてデプロイします。
2. Render の環境変数 `OPENAI_API_KEY` に OpenAI API キーを設定します。キーはブラウザーに公開されず、サーバー側で使用されます。
3. 必要に応じて `OPENAI_MODEL` を設定できます（既定値: `gpt-4o-mini`）。

Render は `npm install` で依存関係をインストールし、`npm start` でWebサービスを起動します。問題生成は最大10MBの画像を受け付けます。APIキーを設定しなくてもアプリ本体は表示できますが、写真からの問題生成にはキーが必要です。

## ローカル実行

```bash
npm install
OPENAI_API_KEY=your_api_key npm start
```

その後、`http://localhost:3000` を開きます。Windows PowerShell では環境変数を `$env:OPENAI_API_KEY="your_api_key"` で設定してください。

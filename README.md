# Discord お小遣い帳 → Google スプレッドシート

Discordに投稿したお小遣いの記録を自動的にGoogleスプレッドシートに記録するGoogle Apps Script (GAS) です。

## 📋 機能

- Discordチャンネルのメッセージを自動取得
- 収入・支出を自動解析してスプレッドシートに記録
- 日付、品目、金額、備考を自動分類
- 定期実行で継続的に同期

## 📝 対応フォーマット

以下のような形式でDiscordにメッセージを投稿すると、自動的に記録されます：

```
# 基本フォーマット
コーヒー 500
ランチ 1200

# 収入の記録
収入 給料 300000

# 日付付き
12/25 ランチ 1200
1/15 コーヒー 500

# 備考付き
コーヒー 500 スタバ
ランチ 1200 友達と

# 全部入り
収入 3/1 副業 80000 フリーランス案件
12/25 ランチ 1200 クリスマスディナー
```

## 🚀 セットアップ

### 1. Discord Bot の作成

1. [Discord Developer Portal](https://discord.com/developers/applications) にアクセス
2. 「New Application」をクリックしてBotを作成
3. 「Bot」タブから Bot Token を取得（後で使用）
4. Bot に必要な権限を付与：
   - Read Messages/View Channels
   - Read Message History
5. Botをサーバーに招待
6. 記録したいチャンネルのIDを取得（開発者モードで右クリック→IDをコピー）

### 2. Google スプレッドシート の準備

1. 新しいスプレッドシートを作成
2. シート名を「シート1」にする（変更可能）
3. 1行目にヘッダーを作成（任意）：
   ```
   | 日付 | 収入名 | 収入額 | 支出名 | 支出額 | 備考 |
   ```

### 3. GAS のセットアップ

#### 方法A: 対話形式で設定（推奨）

1. スプレッドシートから「拡張機能」→「Apps Script」を開く
2. `main.gs` の内容を貼り付け
3. スクリプトエディタで `setupProperties` 関数を実行
4. プロンプトに従って以下を入力：
   - Discord Bot Token
   - Discord Channel ID
   - シート名（デフォルト: シート1）

#### 方法B: 設定ファイルを使用

1. `config.sample.gs` を `config.gs` にコピー
2. `config.gs` を編集して実際の値を設定
3. `main.gs` の `getConfig()` 関数を以下に置き換え：
   ```javascript
   function getConfig() {
     return getConfigFromFile();
   }
   ```
4. ⚠️ **重要**: `config.gs` は `.gitignore` に追加してGitにコミットしない

### 4. トリガーの設定

1. スクリプトエディタで「トリガー」（時計アイコン）をクリック
2. 「トリガーを追加」をクリック
3. 以下のように設定：
   - 実行する関数: `main`
   - イベントのソース: `時間主導型`
   - 時間ベースのトリガー: `分タイマー`（5分ごと、10分ごとなど）
4. 「保存」をクリック

## 🔧 カスタマイズ

### メッセージ取得数の変更

`fetchDiscordMessages()` 関数の `limit` パラメータを変更：

```javascript
var url = 'https://discord.com/api/v10/channels/' + channelId + '/messages?limit=100';
// 最大100まで指定可能
```

### 金額の上限チェック

`parseMessage()` 関数内の金額チェックを調整：

```javascript
if (amountValue > 10000000) { // 1000万円以上は警告
  console.warn("高額な金額が検出されました: " + amountValue);
}
```

### 日付フォーマットの拡張

`parseMessage()` 関数の `datePattern` を変更して、年付き日付にも対応：

```javascript
var datePattern = /^(\d{4})[\/／](\d{1,2})[\/／](\d{1,2})$/; // YYYY/M/D 形式
```

## 🛠️ トラブルシューティング

### 「設定が未完了です」エラー

→ `setupProperties()` 関数を実行して設定を完了してください

### メッセージが取得できない

1. Bot Tokenが正しいか確認
2. Botがチャンネルにアクセスできるか確認
3. Channel IDが正しいか確認
4. ログを確認：`表示` → `ログ`

### 解析エラーが発生する

→ ログで「解析エラー」を確認し、メッセージフォーマットが正しいか確認

### 最初から取得し直したい

→ `resetLastMessageId()` 関数を実行して履歴をリセット

## 📊 スプレッドシートの列構成

| 列 | 内容 | 例 |
|---|---|---|
| A | 日付 | 2024/12/25 |
| B | 収入名 | 給料 |
| C | 収入額 | 300000 |
| D | 支出名 | ランチ |
| E | 支出額 | 1200 |
| F | 備考 | 友達と |
| G | 残高（数式） | `=SUM(C:C)-SUM(E:E)` |

## 🧪 テスト

解析機能をテストする場合：

```javascript
testParseMessage(); // スクリプトエディタで実行
```

## 📝 ライセンス

MIT License

## 🤝 コントリビューション

Issue や Pull Request を歓迎します！

## ⚠️ 注意事項

- Bot Token は絶対に公開しないでください
- `config.gs` は必ず `.gitignore` に追加してください
- Discord API のレート制限に注意してください（1分間に複数回実行しないこと）
- 個人利用を想定しています。商用利用の場合は Discord の利用規約を確認してください

## 📧 お問い合わせ

質問や不具合報告は Issue にてお願いします。

// ==========================================
// 設定ファイル (config.gs)
// ==========================================
// このファイルをコピーして config.gs として保存してください
// ⚠️ 注意: このファイルは .gitignore に追加して Git にコミットしないでください
// ==========================================

/**
 * 設定を返す関数
 * スクリプトプロパティの代わりにこちらを使用する場合は、
 * main.gs の getConfig() 関数をこの関数に置き換えてください
 */
function getConfigFromFile() {
  return {
    botToken: 'YOUR_DISCORD_BOT_TOKEN_HERE',
    channelId: 'YOUR_DISCORD_CHANNEL_ID_HERE',
    sheetName: 'シート1'
  };
}

// 使い方:
// 1. このファイルを config.gs としてコピー
// 2. YOUR_DISCORD_BOT_TOKEN_HERE を実際のBot Tokenに置き換え
// 3. YOUR_DISCORD_CHANNEL_ID_HERE を実際のChannel IDに置き換え
// 4. 必要に応じてシート名を変更
// 5. main.gs の getConfig() 関数を以下に置き換え:
//
//    function getConfig() {
//      return getConfigFromFile();
//    }

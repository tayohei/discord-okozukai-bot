// ==========================================
// 設定エリア
// ==========================================
// config.gs ファイルに設定を記載してください
// または、スクリプトエディタで setupProperties() を実行して対話形式で設定
// ==========================================

/**
 * 初期設定用関数（初回のみ実行）
 * スクリプトエディタで実行: setupProperties()
 * 実行後、表示されるプロンプトに従って設定を入力
 */
function setupProperties() {
  var ui = SpreadsheetApp.getUi();
  
  var botTokenResponse = ui.prompt(
    'Discord Bot Token',
    'Discord Bot Tokenを入力してください:',
    ui.ButtonSet.OK_CANCEL
  );
  
  if (botTokenResponse.getSelectedButton() !== ui.Button.OK) {
    ui.alert('設定をキャンセルしました');
    return;
  }
  
  var channelIdResponse = ui.prompt(
    'Discord Channel ID',
    '対象チャンネルIDを入力してください:',
    ui.ButtonSet.OK_CANCEL
  );
  
  if (channelIdResponse.getSelectedButton() !== ui.Button.OK) {
    ui.alert('設定をキャンセルしました');
    return;
  }
  
  var sheetNameResponse = ui.prompt(
    'シート名',
    'シート名を入力してください（デフォルト: シート1）:',
    ui.ButtonSet.OK_CANCEL
  );
  
  var sheetName = 'シート1';
  if (sheetNameResponse.getSelectedButton() === ui.Button.OK) {
    var inputSheetName = sheetNameResponse.getResponseText().trim();
    if (inputSheetName) {
      sheetName = inputSheetName;
    }
  }
  
  var scriptProperties = PropertiesService.getScriptProperties();
  scriptProperties.setProperty('DISCORD_BOT_TOKEN', botTokenResponse.getResponseText());
  scriptProperties.setProperty('TARGET_CHANNEL_ID', channelIdResponse.getResponseText());
  scriptProperties.setProperty('SHEET_NAME', sheetName);
  
  ui.alert('設定完了', '設定が保存されました', ui.ButtonSet.OK);
  console.log('設定完了');
}

/**
 * 設定を取得
 */
function getConfig() {
  var scriptProperties = PropertiesService.getScriptProperties();
  var config = {
    botToken: scriptProperties.getProperty('DISCORD_BOT_TOKEN'),
    channelId: scriptProperties.getProperty('TARGET_CHANNEL_ID'),
    sheetName: scriptProperties.getProperty('SHEET_NAME') || 'シート1'
  };
  
  if (!config.botToken || !config.channelId) {
    throw new Error('設定が未完了です。setupProperties()を実行してください。');
  }
  
  return config;
}

/**
 * メイン処理
 */
function main() {
  try {
    var config = getConfig();
    var scriptProperties = PropertiesService.getScriptProperties();
    var lastMessageId = scriptProperties.getProperty('LAST_MESSAGE_ID');

    console.log('処理開始: lastMessageId=' + lastMessageId);

    var messages = fetchDiscordMessages(config.botToken, config.channelId, lastMessageId);
    
    if (messages.length === 0) {
      console.log('新しいメッセージはありません');
      return;
    }

    messages.reverse(); // 古い順に処理

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(config.sheetName);
    if (!sheet) {
      throw new Error('シート「' + config.sheetName + '」が見つかりません');
    }

    var successCount = 0;
    var errorCount = 0;
    var newLastId = lastMessageId;
    var rowsToAdd = [];
    var errorMessages = [];

    messages.forEach(function(msg) {
      // BOTのメッセージはスキップ
      if (msg.author.bot) return;

      try {
        var data = parseMessage(msg.content);
        
        rowsToAdd.push([
          data.date, 
          data.incomeItem, 
          data.incomeAmount, 
          data.expenseItem, 
          data.expenseAmount,
          data.memo
        ]);
        
        newLastId = msg.id;
        successCount++;
        
      } catch (e) {
        errorCount++;
        var errorMsg = "メッセージID: " + msg.id + " | 内容: " + msg.content + " | エラー: " + e.message;
        console.error(errorMsg);
        errorMessages.push(errorMsg);
      }
    });

    // 一括書き込み（パフォーマンス向上）
    if (rowsToAdd.length > 0) {
      var lastRow = sheet.getLastRow();
      sheet.getRange(lastRow + 1, 1, rowsToAdd.length, 6).setValues(rowsToAdd);
    }

    // 最後に処理したメッセージIDを保存
    if (newLastId !== lastMessageId) {
      scriptProperties.setProperty('LAST_MESSAGE_ID', newLastId);
    }

    var summary = "処理完了: 成功 " + successCount + "件, エラー " + errorCount + "件";
    console.log(summary);
    
    // エラーが多い場合は通知（オプション）
    if (errorCount > 0) {
      console.warn("エラー詳細:\n" + errorMessages.join("\n"));
    }
    
  } catch (e) {
    console.error("メイン処理エラー: " + e.message);
    console.error(e.stack);
    throw e;
  }
}

/**
 * メッセージ解析関数
 * フォーマット例:
 * - "コーヒー 500"
 * - "収入 給料 300000"
 * - "12/25 ランチ 1200 友達と"
 * - "収入 1/15 ボーナス 50000 冬季賞与"
 * 
 * @param {string} text - 解析対象のメッセージ
 * @return {Object} 解析結果
 */
function parseMessage(text) {
  if (!text || text.trim() === '') {
    throw new Error("メッセージが空です");
  }

  // 全角・半角スペース、連続する空白で分割
  var parts = text.trim().split(/[\s　]+/);
  
  var result = {
    date: new Date(),
    incomeItem: "",
    incomeAmount: "",
    expenseItem: "",
    expenseAmount: "",
    memo: ""
  };

  var isIncome = false;
  var idx = 0;

  // --- キーワード解析 ---

  // 「収入」チェック
  if (parts.length > idx && parts[idx] === "収入") {
    isIncome = true;
    idx++;
  }

  // 日付チェック（M/D または MM/DD 形式）
  if (parts.length > idx) {
    var datePattern = /^(\d{1,2})[\/／](\d{1,2})$/;
    var dateMatch = parts[idx].match(datePattern);
    if (dateMatch) {
      var today = new Date();
      var month = parseInt(dateMatch[1], 10);
      var day = parseInt(dateMatch[2], 10);
      
      // 月・日の妥当性チェック
      if (month < 1 || month > 12) {
        throw new Error("無効な月: " + month);
      }
      if (day < 1 || day > 31) {
        throw new Error("無効な日: " + day);
      }
      
      result.date = new Date(today.getFullYear(), month - 1, day);
      
      // 未来の日付の場合は前年とみなす
      if (result.date > today) {
        result.date.setFullYear(today.getFullYear() - 1);
      }
      
      idx++;
    }
  }

  // --- 品目・金額・備考の分離ロジック ---
  
  var remainingParts = parts.slice(idx);
  
  if (remainingParts.length === 0) {
    throw new Error("品目または金額が見つかりません");
  }
  
  // 残りのパーツから「金額」を探す
  // ※「数値」または「数値+円」の形をしている最初の要素を金額とみなす
  var amountIndex = -1;
  var amountValue = 0;

  for (var i = 0; i < remainingParts.length; i++) {
    // "円"やカンマ、読点を除去して数値かどうかチェック
    var s = remainingParts[i].replace(/[円,、]/g, "");
    if (s.match(/^\d+$/)) { // 半角数字のみで構成されていれば金額とみなす
      amountIndex = i;
      amountValue = Number(s);
      
      // 金額の妥当性チェック（オプション）
      if (amountValue < 0) {
        throw new Error("金額が負の値です: " + amountValue);
      }
      if (amountValue > 10000000) { // 1000万円以上は警告
        console.warn("高額な金額が検出されました: " + amountValue);
      }
      
      break; // 最初の数値ヒットで確定
    }
  }

  if (amountIndex === -1) {
    throw new Error("金額が見つかりません（数値を含めてください）");
  }

  // 金額より前 ＝ 品目
  var itemText = remainingParts.slice(0, amountIndex).join(" ").trim();
  // 金額より後 ＝ 備考
  var memoText = remainingParts.slice(amountIndex + 1).join(" ").trim();
  
  if (!itemText) {
    throw new Error("品目が空です");
  }

  if (isIncome) {
    result.incomeItem = itemText;
    result.incomeAmount = amountValue;
  } else {
    result.expenseItem = itemText;
    result.expenseAmount = amountValue;
  }
  result.memo = memoText;

  return result;
}

/**
 * Discordからメッセージを取得
 * @param {string} botToken - Bot Token
 * @param {string} channelId - チャンネルID
 * @param {string} afterId - この ID より後のメッセージを取得
 * @return {Array} メッセージの配列
 */
function fetchDiscordMessages(botToken, channelId, afterId) {
  var url = 'https://discord.com/api/v10/channels/' + channelId + '/messages?limit=100';
  if (afterId) {
    url += '&after=' + afterId;
  }

  var options = {
    'method': 'get',
    'headers': { 
      'Authorization': 'Bot ' + botToken,
      'Content-Type': 'application/json'
    },
    'muteHttpExceptions': true
  };

  try {
    var response = UrlFetchApp.fetch(url, options);
    var responseCode = response.getResponseCode();
    
    if (responseCode === 200) {
      var messages = JSON.parse(response.getContentText());
      console.log('取得したメッセージ数: ' + messages.length);
      return messages;
      
    } else if (responseCode === 429) {
      // レート制限エラー
      console.error("Discord APIレート制限エラー（429）");
      var retryAfter = response.getHeaders()['Retry-After'];
      if (retryAfter) {
        console.log(retryAfter + '秒後にリトライしてください');
      }
      return [];
      
    } else if (responseCode === 401) {
      throw new Error("認証エラー: Bot Tokenが無効です");
      
    } else if (responseCode === 403) {
      throw new Error("権限エラー: チャンネルへのアクセス権限がありません");
      
    } else if (responseCode === 404) {
      throw new Error("チャンネルが見つかりません: ID=" + channelId);
      
    } else {
      console.error("Discord APIエラー: " + responseCode);
      console.error("レスポンス: " + response.getContentText());
      return [];
    }
    
  } catch (e) {
    console.error("API取得エラー: " + e.message);
    throw e;
  }
}

/**
 * テスト用: メッセージ解析のテスト
 */
function testParseMessage() {
  var testCases = [
    "コーヒー 500",
    "収入 給料 300000",
    "12/25 ランチ 1200 友達と",
    "収入 1/15 ボーナス 50000 冬季賞与",
    "交通費 1,500円",
    "収入 3/1 副業 80000"
  ];
  
  testCases.forEach(function(testCase) {
    try {
      var result = parseMessage(testCase);
      console.log("✓ 成功: " + testCase);
      console.log(JSON.stringify(result, null, 2));
    } catch (e) {
      console.log("✗ 失敗: " + testCase + " | エラー: " + e.message);
    }
  });
}

/**
 * 手動リセット用: 最後に処理したメッセージIDをクリア
 */
function resetLastMessageId() {
  var scriptProperties = PropertiesService.getScriptProperties();
  scriptProperties.deleteProperty('LAST_MESSAGE_ID');
  console.log('LAST_MESSAGE_IDをリセットしました');
}

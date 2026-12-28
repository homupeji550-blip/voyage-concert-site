/* =========================================
   Voyage お問い合わせ受信スクリプト
   ホームページから届いた内容を、このGoogleアカウントの
   Gmailに送り、スプレッドシートにも記録する。

   最初に一度だけ「setup」を実行する（初期設定）。
========================================= */

function setup() {
  const properties = PropertiesService.getScriptProperties();

  if (!properties.getProperty("SHEET_ID")) {
    const book = SpreadsheetApp.create("Voyage お問い合わせ一覧");
    const sheet = book.getSheets()[0];
    sheet.appendRow(["受信日時", "お名前", "メールアドレス", "種類", "内容", "添付ファイル", "対応状況"]);
    sheet.setFrozenRows(1);
    properties.setProperty("SHEET_ID", book.getId());
  }

  if (!properties.getProperty("TOKEN")) {
    properties.setProperty("TOKEN", (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""));
  }

  properties.setProperty("MAIL_TO", Session.getEffectiveUser().getEmail());

  console.log("受信先：" + properties.getProperty("MAIL_TO"));
  console.log("合言葉（CONTACT_SCRIPT_TOKEN）：" + properties.getProperty("TOKEN"));
  console.log("一覧表：" + SpreadsheetApp.openById(properties.getProperty("SHEET_ID")).getUrl());
}

// ホームページからの送信を受け取る
function doPost(e) {
  try {
    const properties = PropertiesService.getScriptProperties();
    const token = properties.getProperty("TOKEN");
    const data = JSON.parse(e.postData.contents);

    if (!token || data.token !== token) {
      return answer({ ok: false, error: "unauthorized" });
    }

    sendMail(data, properties.getProperty("MAIL_TO"));

    // メールは届いているので、記録に失敗しても受付は成功とする
    try {
      addRecord(data, properties.getProperty("SHEET_ID"));
    } catch (error) {
      console.error("一覧表への記録エラー: " + error);
    }

    return answer({ ok: true });
  } catch (error) {
    console.error("受信エラー: " + error);
    return answer({ ok: false, error: "failed" });
  }
}

function sendMail(data, mailTo) {
  const fileNames = data.files.map(file => file.name).join("、") || "なし";
  const replyLink = "mailto:" + encodeURIComponent(data.email) +
    "?subject=" + encodeURIComponent("【第19回定期演奏会 Voyage】お問い合わせについて");

  const rows = [
    ["お名前", data.name],
    ["メールアドレス", data.email],
    ["お問い合わせの種類", data.category],
    ["添付ファイル", fileNames]
  ];

  MailApp.sendEmail({
    to: mailTo,
    replyTo: data.email,
    name: "Voyage お問い合わせフォーム",
    subject: "【Voyage お問い合わせ】" + data.category + "（" + data.name + " 様）",
    body: rows.map(row => row[0] + "：" + row[1]).join("\n") +
      "\n\n――― お問い合わせ内容 ―――\n" + data.message +
      "\n\n返信するときは、宛先が " + data.email + " になっているか確認してください。",
    htmlBody:
      rows.map(row => "<b>" + row[0] + "：</b>" + escapeHtml(row[1])).join("<br>") +
      "<hr><div style=\"white-space:pre-wrap\">" + escapeHtml(data.message) + "</div><hr>" +
      "<a href=\"" + replyLink + "\">▶ この方への返信メールを作成する</a>",
    attachments: data.files.map(file =>
      Utilities.newBlob(Utilities.base64Decode(file.content), file.type, file.name)
    )
  });
}

function addRecord(data, sheetId) {
  SpreadsheetApp.openById(sheetId).getSheets()[0].appendRow([
    new Date(),
    asText(data.name),
    asText(data.email),
    asText(data.category),
    asText(data.message),
    asText(data.files.map(file => file.name).join("、")),
    "未対応"
  ]);
}

// 「=」などで始まる入力が数式として動かないようにする
function asText(value) {
  return /^[=+\-@']/.test(value) ? "'" + value : value;
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function answer(result) {
  return ContentService
    .createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

/* =========================================
   お問い合わせフォームの受信・メール送信
   - /api/contact だけを処理し、他は通常のページ表示に任せる
   - 秘密情報は Cloudflare の Secrets で管理する
       RESEND_API_KEY … Resend の APIキー（ホームページ専用）
       CONTACT_TO     … 受信先メールアドレス
========================================= */

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_REQUEST_SIZE = 9 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "docx"];
const CATEGORIES = [
  "演奏会について",
  "チケットについて",
  "会場・アクセスについて",
  "その他"
];

const SEND_ERROR =
  "送信できませんでした。時間をおいて再度お試しいただくか、公式Instagramよりお問い合わせください。";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname !== "/api/contact") {
      return env.ASSETS.fetch(request);
    }

    if (request.method !== "POST") {
      return reply(405, "この方法では送信できません。");
    }

    try {
      return await handleContact(request, env, url);
    } catch (error) {
      console.error("お問い合わせ処理エラー:", error);
      return reply(500, SEND_ERROR);
    }
  }
};

async function handleContact(request, env, url) {
  // 他のサイトからの送信を拒否
  if (request.headers.get("Origin") !== url.origin) {
    return reply(403, SEND_ERROR);
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    console.error("メール送信の設定が不足しています。");
    return reply(503, SEND_ERROR);
  }

  // 短時間の連続送信を制限
  if (env.CONTACT_LIMIT) {
    const key = request.headers.get("CF-Connecting-IP") || "unknown";
    const { success } = await env.CONTACT_LIMIT.limit({ key });
    if (!success) {
      return reply(429, "送信回数が多すぎます。1分ほど待ってから再度お試しください。");
    }
  }

  const size = Number(request.headers.get("Content-Length"));
  if (!size) {
    return reply(411, SEND_ERROR);
  }
  if (size > MAX_REQUEST_SIZE) {
    return reply(413, "添付ファイルの合計サイズが8MBを超えています。");
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(400, "送信内容を読み取れませんでした。");
  }

  // 迷惑送信対策：人には見えない欄が入力されていたら送らない
  if (text(form, "bot-field")) {
    return reply(200);
  }

  const lastName = oneLine(text(form, "姓"));
  const firstName = oneLine(text(form, "名"));
  const email = text(form, "メールアドレス");
  const category = text(form, "お問い合わせの種類");
  const message = text(form, "お問い合わせ内容");

  if (!lastName || !firstName || !email || !category || !message) {
    return reply(400, "必須項目をすべて入力してください。");
  }
  if (email.length > 254 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) {
    return reply(400, "メールアドレスを正しく入力してください。");
  }
  if (!CATEGORIES.includes(category)) {
    return reply(400, "お問い合わせの種類を選択してください。");
  }
  if (lastName.length > 50 || firstName.length > 50 || message.length > 5000) {
    return reply(400, "入力内容が長すぎます。お名前は各50文字、内容は5000文字以内でご入力ください。");
  }
  if (text(form, "個人情報への同意") !== "同意する") {
    return reply(400, "個人情報の取り扱いへの同意が必要です。");
  }

  const files = ["添付ファイル1", "添付ファイル2", "添付ファイル3"]
    .map((name) => form.get(name))
    .filter((file) => file && typeof file !== "string" && file.size > 0);

  if (files.some((file) => !ALLOWED_EXTENSIONS.includes(extensionOf(file.name)))) {
    return reply(400, "PDF・JPG・JPEG・PNG・DOCX形式のファイルを選択してください。");
  }
  if (files.reduce((total, file) => total + file.size, 0) > MAX_FILE_SIZE) {
    return reply(413, "添付ファイルの合計サイズが8MBを超えています。");
  }

  const mail = {
    from: env.CONTACT_FROM,
    to: [env.CONTACT_TO],
    reply_to: email,
    subject: `【Voyage お問い合わせ】${category}（${lastName} ${firstName} 様）`,
    text: [
      "ホームページのお問い合わせフォームから送信がありました。",
      "このメールに返信すると、お問い合わせされた方へ届きます。",
      "",
      `お名前：${lastName} ${firstName}`,
      `メールアドレス：${email}`,
      `お問い合わせの種類：${category}`,
      `添付ファイル：${files.length ? files.map((file) => oneLine(file.name)).join("、") : "なし"}`,
      "",
      "――― お問い合わせ内容 ―――",
      message
    ].join("\n")
  };

  if (files.length) {
    mail.attachments = await Promise.all(
      files.map(async (file) => ({
        filename: oneLine(file.name),
        content: Buffer.from(await file.arrayBuffer()).toString("base64")
      }))
    );
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(mail)
  });

  if (!response.ok) {
    console.error("Resend送信エラー:", response.status, await response.text());
    return reply(502, SEND_ERROR);
  }

  return reply(200);
}

function text(form, name) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

// 件名などに改行を混ぜられないようにする
function oneLine(value) {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();
}

function extensionOf(filename) {
  return filename.split(".").pop().toLowerCase();
}

function reply(status, error) {
  return Response.json(
    error ? { ok: false, error } : { ok: true },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

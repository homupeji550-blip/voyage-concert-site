
import { supabase } from "./supabase.js";

// 日付を YYYY.MM.DD に整える
function formatDate(date) {
  if (!date) return "";

  const parts = date.split("-");
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

// リンク先を確認する（http / https 以外は表示しない）
function getSafeUrl(value) {
  if (!value) return null;

  try {
    const url = new URL(value, window.location.href);
    return ["http:", "https:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

// URLから記事IDを取得する
const params = new URLSearchParams(window.location.search);
const newsId = params.get("id");

// 詳細を表示する場所
const content = document.getElementById("news-detail-content");

// ニュース詳細を読み込む
async function loadNewsDetail() {

  // IDがない場合
  if (!newsId) {
    content.innerHTML = `
      <p class="news-detail-message">
        お知らせが見つかりませんでした。
      </p>
    `;
    return;
  }

  // Supabaseから該当する記事を取得
  const { data, error } = await supabase
    .from("news")
    .select("title, body, category, published_at, image_url, link_url")
    .eq("id", newsId)
    .eq("status", "published")
    .maybeSingle();

  // エラーの場合
  if (error) {
    console.error("NEWS詳細読み込みエラー:", error);

    content.innerHTML = `
      <p class="news-detail-message">
        お知らせを読み込めませんでした。
      </p>
    `;
    return;
  }

  // 記事が存在しない場合
  if (!data) {
    content.innerHTML = `
      <p class="news-detail-message">
        お知らせが見つかりませんでした。
      </p>
    `;
    return;
  }

  // HTML要素を作成
  const header = document.createElement("div");
  header.className = "news-detail-header";

  const date = document.createElement("p");
  date.className = "news-detail-date";
  date.textContent = formatDate(data.published_at);

  const category = document.createElement("span");
  category.className = "news-detail-category";
  category.textContent = data.category || "お知らせ";

  const title = document.createElement("h2");
  title.className = "news-detail-title";
  title.textContent = data.title;

  header.append(date, category, title);

  
  // 表示する要素
  const elements = [header];

  // 本文
  const body = document.createElement("div");
  body.className = "news-detail-body";
  body.textContent = data.body || "";

  elements.push(body);

  // 写真（本文の後に表示）
  if (data.image_url) {
    const image = document.createElement("img");
    image.className = "news-detail-image";
    image.src = data.image_url;
    image.alt = data.title || "お知らせの写真";
    image.loading = "lazy";

    elements.push(image);
  }

  // リンク先（本文と写真の後に「詳しくはこちら」を表示）
  const linkUrl = getSafeUrl(data.link_url);

  if (linkUrl) {
    const link = document.createElement("a");
    link.className = "news-detail-link";
    link.href = linkUrl.href;
    link.textContent = "詳しくはこちら →";

    // ほかのサイトへのリンクは新しいタブで開く
    if (linkUrl.origin !== window.location.origin) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }

    elements.push(link);
  }

  // 詳細ページに表示
  content.replaceChildren(...elements);

  // ブラウザのタブに表示されるタイトルも変更
  document.title = `${data.title} | お知らせ | 立命館守山 吹奏楽部 第19回定期演奏会 Voyage`;
}

// 実行
loadNewsDetail();


import { supabase } from "./supabase.js";

// 日付を YYYY.MM.DD に整える
function formatDate(date) {
  if (!date) return "";

  const parts = date.split("-");
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

// ニュース記事を作成する
function createNewsItem(item) {
  const article = document.createElement("article");
  article.className = "news-item";

  // 日付
  const date = document.createElement("p");
  date.className = "news-date";
  date.textContent = formatDate(item.published_at);

  // カテゴリー
  const category = document.createElement("span");
  category.className = "news-category";
  category.textContent = item.category || "お知らせ";

  // タイトルへのリンク
  const linkArea = document.createElement("a");
  linkArea.className = "news-item-link";

  // リンク先が設定されていればそのページへ移動
  // 設定されていなければニュース詳細ページへ移動
  linkArea.href = item.link_url
    ? item.link_url
    : `news-detail.html?id=${encodeURIComponent(item.id)}`;

  // タイトル
  const title = document.createElement("span");
  title.className = "news-title-link";
  title.textContent = item.title;

  // 詳しく見る
  const more = document.createElement("span");
  more.className = "news-read-more";
  more.textContent = "詳しく見る →";

  linkArea.append(title, more);
  article.append(date, category, linkArea);

  return article;
}


// HOME：最新3件を表示
async function loadHomeNews() {
  const list = document.getElementById("home-news-list");

  if (!list) return;

  const { data, error } = await supabase
    .from("news")
    .select("id, title, body, category, published_at, created_at, image_url, link_url")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(3);

  if (error) {
    console.error("HOME NEWS読み込みエラー:", error);
    list.textContent = "お知らせを読み込めませんでした。";
    return;
  }

  list.replaceChildren();

  if (!data || data.length === 0) {
    list.textContent = "現在、お知らせはありません。";
    return;
  }

  data.forEach(item => {
    list.appendChild(createNewsItem(item));
  });
}


// NEWSページ：月ごとに分類して表示
async function loadAllNews() {
  const list = document.getElementById("all-news-list");

  if (!list) return;

  const { data, error } = await supabase
    .from("news")
    .select("id, title, body, category, published_at, created_at, image_url, link_url")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("NEWS読み込みエラー:", error);
    list.textContent = "お知らせを読み込めませんでした。";
    return;
  }

  list.replaceChildren();

  if (!data || data.length === 0) {
    list.textContent = "現在、お知らせはありません。";
    return;
  }

  // 年月ごとに記事を分類
  const groupedNews = {};

  data.forEach(item => {
    if (!item.published_at) return;

    const yearMonth = item.published_at.slice(0, 7);

    if (!groupedNews[yearMonth]) {
      groupedNews[yearMonth] = [];
    }

    groupedNews[yearMonth].push(item);
  });

  // 新しい月から順番に表示
  Object.keys(groupedNews)
    .sort()
    .reverse()
    .forEach(yearMonth => {

      const [year, month] = yearMonth.split("-");

      // 月ごとのセクション
      const monthSection = document.createElement("section");
      monthSection.className = "news-month";

      // 月の見出し
      const heading = document.createElement("h2");
      heading.className = "news-month-heading";
      heading.textContent = `${year}年${Number(month)}月`;

      monthSection.appendChild(heading);

      // その月の記事を追加
      groupedNews[yearMonth].forEach(item => {
        monthSection.appendChild(createNewsItem(item));
      });

      list.appendChild(monthSection);
    });
}


// ページに応じて読み込み
loadHomeNews();
loadAllNews();

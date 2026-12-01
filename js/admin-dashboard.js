
import { supabase } from "./supabase.js";

// 管理者のUID
const ADMIN_UID = "6f41695b-ee29-4cdd-906c-a084e91f68e3";

// HTMLの要素
const form = document.getElementById("news-form");
const newsList = document.getElementById("news-list");
const message = document.getElementById("message");

const dateInput = document.getElementById("news-date");
const categoryInput = document.getElementById("news-category");
const titleInput = document.getElementById("news-title");
const bodyInput = document.getElementById("news-body");
const statusInput = document.getElementById("news-status");
const linkUrlInput = document.getElementById("news-link-url");

const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-button");
const formHeading = document.getElementById("form-heading");

// 検索・絞り込み
const searchInput = document.getElementById("search-news");
const filterStatus = document.getElementById("filter-status");
const filterCategory = document.getElementById("filter-category");
const newsCount = document.getElementById("news-count");

// 統計表示
const statTotal = document.getElementById("stat-total");
const statPublished = document.getElementById("stat-published");
const statDraft = document.getElementById("stat-draft");

// 画像関連
const imageInput = document.getElementById("news-image");
const previewArea = document.getElementById("image-preview-area");
const previewImage = document.getElementById("image-preview");

let editingId = null;
let editingImageUrl = null;
let allNews = [];
let previewObjectUrl = null;


// 管理者確認
async function checkAdmin() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user || data.user.id !== ADMIN_UID) {
    await supabase.auth.signOut();
    window.location.href = "admin.html";
    return false;
  }

  return true;
}


// 画像プレビューを表示
function showImagePreview(url) {
  if (!url) {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }

    previewArea.hidden = true;
    previewImage.removeAttribute("src");
    return;
  }

  previewImage.src = url;
  previewArea.hidden = false;
}


// 画像選択時
imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    message.textContent = "画像ファイルを選択してください。";
    imageInput.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    message.textContent = "画像サイズは5MB以下にしてください。";
    imageInput.value = "";
    return;
  }

  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
  }

  previewObjectUrl = URL.createObjectURL(file);
  showImagePreview(previewObjectUrl);

  message.textContent = "";
});


// Supabase Storageに画像をアップロード
async function uploadNewsImage(file) {
  const extension = file.name.split(".").pop().toLowerCase();

  const safeExtension = /^[a-z0-9]+$/.test(extension)
    ? extension
    : "jpg";

  const filePath =
    `${Date.now()}-${crypto.randomUUID()}.${safeExtension}`;

  const { error } = await supabase.storage
    .from("news-images")
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) {
    console.error("画像アップロードエラー:", error);
    throw error;
  }

  const { data } = supabase.storage
    .from("news-images")
    .getPublicUrl(filePath);

  return data.publicUrl;
}


// 統計を更新
function updateStatistics() {
  const total = allNews.length;

  const published = allNews.filter(
    item => item.status === "published"
  ).length;

  const draft = allNews.filter(
    item => item.status === "draft"
  ).length;

  statTotal.textContent = total;
  statPublished.textContent = published;
  statDraft.textContent = draft;
}


// NEWS一覧を取得
async function loadNews() {
  newsList.textContent = "読み込み中...";

  const { data, error } = await supabase
    .from("news")
    .select("*")
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    newsList.textContent = "NEWSを読み込めませんでした。";
    console.error(error);
    return;
  }

  allNews = data || [];

  updateStatistics();
  displayNews();
}


// 検索・絞り込み
function displayNews() {
  const keyword = searchInput.value.trim().toLowerCase();
  const selectedStatus = filterStatus.value;
  const selectedCategory = filterCategory.value;

  const filteredNews = allNews.filter((item) => {
    const matchesKeyword =
      (item.title || "").toLowerCase().includes(keyword) ||
      (item.body || "").toLowerCase().includes(keyword);

    const matchesStatus =
      selectedStatus === "all" ||
      item.status === selectedStatus;

    const matchesCategory =
      selectedCategory === "all" ||
      item.category === selectedCategory;

    return matchesKeyword && matchesStatus && matchesCategory;
  });

  newsList.replaceChildren();

  newsCount.textContent =
    `${filteredNews.length}件 / 全${allNews.length}件`;

  if (filteredNews.length === 0) {
    newsList.textContent = "該当するお知らせはありません。";
    return;
  }

  filteredNews.forEach((item) => {
    const article = document.createElement("article");
    article.className = "news-item";

    // 日付・カテゴリー
    const meta = document.createElement("div");
    meta.className = "news-meta";
    meta.textContent =
      `${item.published_at || ""} / ${item.category || ""}`;

    // 公開状態
    const status = document.createElement("span");
    status.className =
      "status-label " +
      (item.status === "published" ? "published" : "draft");

    status.textContent =
      item.status === "published" ? "公開中" : "下書き";

    // タイトル
    const title = document.createElement("h3");
    title.textContent = item.title || "タイトルなし";

    // 本文
    const body = document.createElement("p");
    body.textContent = item.body || "";

    article.append(meta, status, title, body);

    // 登録画像
    if (item.image_url) {
      const image = document.createElement("img");
      image.src = item.image_url;
      image.alt = item.title || "NEWS画像";
      image.loading = "lazy";

      article.appendChild(image);
    }

    // 登録済みリンク先
    if (item.link_url) {
      const linkInfo = document.createElement("p");
      linkInfo.className = "news-meta";
      linkInfo.textContent = `リンク先：${item.link_url}`;
      article.appendChild(linkInfo);
    }

    // ボタンをまとめる
    const buttonArea = document.createElement("div");
    buttonArea.className = "news-item-buttons";

    // 編集ボタン
    const editButton = document.createElement("button");
    editButton.className = "admin-button edit-button";
    editButton.textContent = "編集";
    editButton.addEventListener("click", () => editNews(item));

    // 削除ボタン
    const deleteButton = document.createElement("button");
    deleteButton.className = "admin-button delete-button";
    deleteButton.textContent = "削除";
    deleteButton.addEventListener("click", () => deleteNews(item.id));

    buttonArea.append(editButton, deleteButton);
    article.appendChild(buttonArea);

    newsList.appendChild(article);
  });
}


// 検索イベント
searchInput.addEventListener("input", displayNews);
filterStatus.addEventListener("change", displayNews);
filterCategory.addEventListener("change", displayNews);


// 新規登録・更新
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  saveButton.disabled = true;
  message.textContent = "保存しています...";

  try {
    let imageUrl = editingImageUrl;

    const file = imageInput.files[0];

    if (file) {
      message.textContent = "画像をアップロードしています...";
      imageUrl = await uploadNewsImage(file);
    }

    const newsData = {
      published_at: dateInput.value,
      category: categoryInput.value,
      title: titleInput.value.trim(),
      body: bodyInput.value.trim(),
      status: statusInput.value,
      image_url: imageUrl,
      link_url: linkUrlInput.value.trim()
    };

    let result;

    if (editingId) {
      result = await supabase
        .from("news")
        .update(newsData)
        .eq("id", editingId);
    } else {
      result = await supabase
        .from("news")
        .insert([newsData]);
    }

    if (result.error) {
      throw result.error;
    }

    message.textContent = "保存しました！";

    resetForm();
    await loadNews();

  } catch (error) {
    console.error(error);

    message.textContent =
      "保存に失敗しました。エラー内容は開発者ツールで確認できます。";

  } finally {
    saveButton.disabled = false;
  }
});


// 編集
function editNews(item) {
  editingId = item.id;
  editingImageUrl = item.image_url || null;

  dateInput.value = item.published_at;
  categoryInput.value = item.category;
  titleInput.value = item.title;
  bodyInput.value = item.body;
  statusInput.value = item.status;
  linkUrlInput.value = item.link_url || "";

  imageInput.value = "";

  showImagePreview(editingImageUrl);

  formHeading.textContent = "お知らせを編集";
  saveButton.textContent = "変更を保存";
  cancelButton.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


// 編集キャンセル・フォーム初期化
function resetForm() {
  editingId = null;
  editingImageUrl = null;

  form.reset();
  linkUrlInput.value = "";
  imageInput.value = "";

  showImagePreview(null);

  formHeading.textContent = "新しいお知らせを投稿";
  saveButton.textContent = "保存する";
  cancelButton.hidden = true;

  dateInput.value = new Date().toLocaleDateString("sv-SE");
}


// キャンセルボタン
cancelButton.addEventListener("click", () => {
  resetForm();
  message.textContent = "";
});


// 削除
async function deleteNews(id) {
  const confirmed = window.confirm(
    "このお知らせを削除してもよろしいですか？"
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("news")
    .delete()
    .eq("id", id);

  if (error) {
    message.textContent = "削除に失敗しました。";
    console.error(error);
    return;
  }

  message.textContent = "削除しました。";
  await loadNews();
}


// ログアウト
document.getElementById("logout-button")
  .addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.href = "admin.html";
  });


// 初期設定
async function initialize() {
  // HTML側にリンク先入力欄があるか確認
  if (!linkUrlInput) {
    console.error("リンク先URLの入力欄が見つかりません。");
    return;
  }

  const isAdmin = await checkAdmin();

  if (!isAdmin) return;

  dateInput.value = new Date().toLocaleDateString("sv-SE");

  await loadNews();
}

initialize();

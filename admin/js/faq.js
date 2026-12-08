
import { supabase } from "./supabase.js";

// 管理者UID
const ADMIN_UID = "6f41695b-ee29-4cdd-906c-a084e91f68e3";

// HTML要素
const form = document.getElementById("faq-form");
const categoryInput = document.getElementById("faq-category");
const questionInput = document.getElementById("faq-question");
const answerInput = document.getElementById("faq-answer");
const categoryOrderInput = document.getElementById("faq-category-order");
const sortOrderInput = document.getElementById("faq-sort-order");
const statusInput = document.getElementById("faq-status");

const faqList = document.getElementById("faq-list");
const faqCount = document.getElementById("faq-count");
const message = document.getElementById("faq-message");

const saveButton = document.getElementById("faq-save-button");
const cancelButton = document.getElementById("faq-cancel-button");
const formHeading = document.getElementById("form-heading");

const searchInput = document.getElementById("search-faq");
const filterStatus = document.getElementById("filter-faq-status");

let faqs = [];
let editingId = null;

// 管理者確認
async function checkAdmin() {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user || data.user.id !== ADMIN_UID) {
    await supabase.auth.signOut();
    window.location.href = "./index.html";
    return false;
  }

  return true;
}

// メッセージ表示
function showMessage(text, isError = false) {
  message.textContent = text;
  message.style.color = isError ? "#b33b35" : "#315b80";
}

// 統計更新
function updateStats() {
  document.getElementById("stat-total").textContent = faqs.length;

  document.getElementById("stat-published").textContent =
    faqs.filter(item => item.status === "published").length;

  document.getElementById("stat-draft").textContent =
    faqs.filter(item => item.status === "draft").length;
}

// FAQ読み込み
async function loadFaqs() {
  faqList.textContent = "FAQを読み込んでいます...";

  const { data, error } = await supabase
    .from("faq_items")
    .select("*")
    .order("category_order", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("FAQ読み込みエラー:", error);
    faqList.textContent = "FAQを読み込めませんでした。";
    showMessage(error.message, true);
    return;
  }

  faqs = data || [];

  updateStats();
  displayFaqs();
}

// FAQ一覧表示
function displayFaqs() {
  faqList.replaceChildren();

  const keyword = searchInput.value.trim().toLowerCase();
  const selectedStatus = filterStatus.value;

  const filtered = faqs.filter(item => {
    const matchesStatus =
      selectedStatus === "all" ||
      item.status === selectedStatus;

    const searchableText = [
      item.category,
      item.question,
      item.answer
    ].filter(Boolean).join(" ").toLowerCase();

    const matchesKeyword =
      !keyword || searchableText.includes(keyword);

    return matchesStatus && matchesKeyword;
  });

  faqCount.textContent = `${filtered.length}件`;

  if (filtered.length === 0) {
    faqList.textContent = "該当するFAQはありません。";
    return;
  }

  filtered.forEach(item => {
    const article = document.createElement("article");
    article.className = "faq-item-card";

    const meta = document.createElement("div");
    meta.className = "faq-item-meta";

    const category = document.createElement("span");
    category.className = "faq-item-category";
    category.textContent = item.category;

    const order = document.createElement("span");
    order.textContent =
      `カテゴリー順 ${item.category_order} ｜ FAQ順 ${item.sort_order}`;

    const status = document.createElement("span");
    status.className = `faq-item-status ${item.status}`;
    status.textContent =
      item.status === "published" ? "公開中" : "下書き";

    meta.append(category, order, status);

    const question = document.createElement("h3");
    question.textContent = `Q. ${item.question}`;

    const answer = document.createElement("p");
    answer.className = "faq-item-answer";
    answer.textContent = item.answer;

    const buttons = document.createElement("div");
    buttons.className = "faq-item-buttons";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "faq-edit-button";
    editButton.textContent = "編集";
    editButton.addEventListener("click", () => editFaq(item));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "faq-delete-button";
    deleteButton.textContent = "削除";
    deleteButton.addEventListener("click", () => deleteFaq(item.id));

    buttons.append(editButton, deleteButton);

    article.append(meta, question, answer, buttons);
    faqList.append(article);
  });
}

// 新規登録・編集保存
form.addEventListener("submit", async event => {
  event.preventDefault();

  saveButton.disabled = true;
  showMessage("保存しています...");

  try {
    const faqData = {
      category: categoryInput.value.trim(),
      question: questionInput.value.trim(),
      answer: answerInput.value.trim(),
      category_order: Number(categoryOrderInput.value),
      sort_order: Number(sortOrderInput.value),
      status: statusInput.value
    };

    if (
      !faqData.category ||
      !faqData.question ||
      !faqData.answer
    ) {
      throw new Error("カテゴリー・質問・回答を入力してください。");
    }

    if (
      !Number.isInteger(faqData.category_order) ||
      faqData.category_order < 0 ||
      !Number.isInteger(faqData.sort_order) ||
      faqData.sort_order < 0
    ) {
      throw new Error("表示順は0以上の整数にしてください。");
    }

    const result = editingId
      ? await supabase
          .from("faq_items")
          .update(faqData)
          .eq("id", editingId)
      : await supabase
          .from("faq_items")
          .insert([faqData]);

    if (result.error) {
      throw result.error;
    }

    showMessage("保存しました！");
    resetForm();
    await loadFaqs();

  } catch (error) {
    console.error("FAQ保存エラー:", error);
    showMessage(`保存に失敗しました。\n${error.message}`, true);

  } finally {
    saveButton.disabled = false;
  }
});

// 編集
function editFaq(item) {
  editingId = item.id;

  categoryInput.value = item.category || "";
  questionInput.value = item.question || "";
  answerInput.value = item.answer || "";
  categoryOrderInput.value = item.category_order ?? 0;
  sortOrderInput.value = item.sort_order ?? 0;
  statusInput.value = item.status || "draft";

  formHeading.textContent = "FAQを編集";
  saveButton.textContent = "変更を保存";
  cancelButton.hidden = false;

  showMessage("編集中です。内容を変更して保存してください。");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 削除
async function deleteFaq(id) {
  const item = faqs.find(faq => faq.id === id);

  if (!item) return;

  const confirmed = confirm(
    `「${item.question}」を削除しますか？\nこの操作は取り消せません。`
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("faq_items")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("FAQ削除エラー:", error);
    showMessage(`削除に失敗しました。\n${error.message}`, true);
    return;
  }

  showMessage("削除しました。");
  await loadFaqs();
}

// フォーム初期化
function resetForm() {
  editingId = null;

  form.reset();

  categoryOrderInput.value = 0;
  sortOrderInput.value = 0;
  statusInput.value = "draft";

  formHeading.textContent = "新しいFAQを登録";
  saveButton.textContent = "保存する";
  cancelButton.hidden = true;
}

// 編集キャンセル
cancelButton.addEventListener("click", () => {
  resetForm();
  showMessage("");
});

// 検索・絞り込み
searchInput.addEventListener("input", displayFaqs);
filterStatus.addEventListener("change", displayFaqs);

// ログアウト
document.getElementById("logout-button").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.href = "./index.html";
});

// 初期化
async function initialize() {
  const isAdmin = await checkAdmin();

  if (!isAdmin) return;

  await loadFaqs();
}

initialize();

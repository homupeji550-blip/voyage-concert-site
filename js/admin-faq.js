
import { supabase } from "./supabase.js";

// 管理者のUID
const ADMIN_UID = "6f41695b-ee29-4cdd-906c-a084e91f68e3";

// HTML要素
const form = document.getElementById("faq-form");
const faqList = document.getElementById("faq-list");
const message = document.getElementById("message");
const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-button");
const formHeading = document.getElementById("form-heading");
const filterCategory = document.getElementById("filter-category");
const filterStatus = document.getElementById("filter-status");

let faqs = [];
let editingId = null;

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

// FAQ読み込み
async function loadFaqs() {
  faqList.textContent = "読み込み中...";

  const { data, error } = await supabase
    .from("faq_items")
    .select("*")
    .order("category_order", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    faqList.textContent = "読み込みに失敗しました。";
    message.textContent = error.message;
    return;
  }

  faqs = data || [];

  updateCategoryFilter();
  displayFaqs();
}

// カテゴリー絞り込み更新
function updateCategoryFilter() {
  const currentValue = filterCategory.value;

  filterCategory.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "すべて";
  filterCategory.append(allOption);

  const categories = [...new Set(faqs.map(item => item.category))];

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    filterCategory.append(option);
  });

  if (categories.includes(currentValue)) {
    filterCategory.value = currentValue;
  } else {
    filterCategory.value = "all";
  }
}

// FAQ表示
function displayFaqs() {
  faqList.replaceChildren();

  const selectedCategory = filterCategory.value;
  const selectedStatus = filterStatus.value;

  const filteredFaqs = faqs.filter(item => {
    const categoryMatch =
      selectedCategory === "all" ||
      item.category === selectedCategory;

    const statusMatch =
      selectedStatus === "all" ||
      item.status === selectedStatus;

    return categoryMatch && statusMatch;
  });

  if (filteredFaqs.length === 0) {
    faqList.textContent = "該当するFAQはありません。";
    return;
  }

  filteredFaqs.forEach(item => {
    const article = document.createElement("article");
    article.className = "faq-admin-item";

    const category = document.createElement("div");
    category.className = "faq-admin-category";
    category.textContent =
      `${item.category} ｜ カテゴリー順 ${item.category_order}`;

    const question = document.createElement("h3");
    question.textContent = `Q. ${item.question}`;

    const status = document.createElement("span");
    status.className = `status-label ${item.status}`;
    status.textContent =
      item.status === "published" ? "公開中" : "下書き";

    const answer = document.createElement("p");
    answer.className = "faq-admin-answer";
    answer.textContent = `A. ${item.answer}`;

    const meta = document.createElement("div");
    meta.className = "faq-admin-meta";
    meta.textContent = `質問の表示順：${item.sort_order}`;

    article.append(category, question, status, answer, meta);

    const buttons = document.createElement("div");
    buttons.className = "faq-item-buttons";

    const editButton = document.createElement("button");
    editButton.className = "admin-button edit-button";
    editButton.textContent = "編集";
    editButton.addEventListener("click", () => editFaq(item));

    const deleteButton = document.createElement("button");
    deleteButton.className = "admin-button delete-button";
    deleteButton.textContent = "削除";
    deleteButton.addEventListener("click", () => deleteFaq(item.id));

    buttons.append(editButton, deleteButton);
    article.append(buttons);

    faqList.append(article);
  });
}

// 新規登録・編集保存
form.addEventListener("submit", async event => {
  event.preventDefault();

  saveButton.disabled = true;
  message.textContent = "保存しています...";

  try {
    const faqData = {
      category: document.getElementById("faq-category").value.trim(),
      question: document.getElementById("faq-question").value.trim(),
      answer: document.getElementById("faq-answer").value.trim(),
      category_order: Number(
        document.getElementById("faq-category-order").value
      ),
      sort_order: Number(
        document.getElementById("faq-order").value
      ),
      status: document.getElementById("faq-status").value,
      updated_at: new Date().toISOString()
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
      throw new Error("表示順には0以上の整数を入力してください。");
    }

    const result = editingId
      ? await supabase
          .from("faq_items")
          .update(faqData)
          .eq("id", editingId)
      : await supabase
          .from("faq_items")
          .insert([faqData]);

    if (result.error) throw result.error;

    message.textContent = "保存しました！";
    resetForm();
    await loadFaqs();

  } catch (error) {
    console.error(error);
    message.textContent = `保存に失敗しました。\n${error.message}`;
  } finally {
    saveButton.disabled = false;
  }
});

// 編集
function editFaq(item) {
  editingId = item.id;

  document.getElementById("faq-category").value = item.category;
  document.getElementById("faq-question").value = item.question;
  document.getElementById("faq-answer").value = item.answer;
  document.getElementById("faq-category-order").value =
    item.category_order ?? 0;
  document.getElementById("faq-order").value = item.sort_order ?? 0;
  document.getElementById("faq-status").value = item.status;

  formHeading.textContent = "FAQを編集";
  saveButton.textContent = "変更を保存";
  cancelButton.hidden = false;

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 削除
async function deleteFaq(id) {
  const confirmed = confirm("このFAQを削除しますか？");

  if (!confirmed) return;

  const { error } = await supabase
    .from("faq_items")
    .delete()
    .eq("id", id);

  if (error) {
    message.textContent = `削除に失敗しました。\n${error.message}`;
    return;
  }

  message.textContent = "削除しました！";
  await loadFaqs();
}

// フォーム初期化
function resetForm() {
  editingId = null;
  form.reset();

  document.getElementById("faq-category-order").value = 0;
  document.getElementById("faq-order").value = 0;

  formHeading.textContent = "新しいFAQを登録";
  saveButton.textContent = "保存する";
  cancelButton.hidden = true;
}

// キャンセル
cancelButton.addEventListener("click", () => {
  resetForm();
  message.textContent = "";
});

// 絞り込み
filterCategory.addEventListener("change", displayFaqs);
filterStatus.addEventListener("change", displayFaqs);

// ログアウト
document.getElementById("logout-button").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.href = "admin.html";
});

// 初期化
async function initialize() {
  const isAdmin = await checkAdmin();

  if (!isAdmin) return;

  await loadFaqs();
}

initialize();


import { supabase } from "./supabase.js";

// 管理者UID
const ADMIN_UID = "6f41695b-ee29-4cdd-906c-a084e91f68e3";

// HTML要素
const form = document.getElementById("program-form");
const programList = document.getElementById("program-list");
const message = document.getElementById("program-message");
const saveButton = document.getElementById("program-save-button");
const cancelButton = document.getElementById("program-cancel-button");
const formHeading = document.getElementById("form-heading");

const partInput = document.getElementById("program-part");
const groupInput = document.getElementById("program-group");
const statusInput = document.getElementById("program-status");
const showTitleInput = document.getElementById("program-show-title");
const titleInput = document.getElementById("program-title");
const composerInput = document.getElementById("program-composer");
const arrangerInput = document.getElementById("program-arranger");
const orderInput = document.getElementById("program-order");
const descriptionInput = document.getElementById("program-description");
const imageInput = document.getElementById("program-image");

const imagePreviewArea = document.getElementById("program-image-preview-area");
const imagePreview = document.getElementById("program-image-preview");

const filterPart = document.getElementById("filter-program-part");
const filterStatus = document.getElementById("filter-program-status");
const searchInput = document.getElementById("search-program");

let programs = [];
let editingId = null;
let currentImageUrl = null;
let previewObjectUrl = null;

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

// 画像プレビューを解除
function clearPreview() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }

  imagePreview.removeAttribute("src");
  imagePreviewArea.hidden = true;
}

// 画像アップロード
async function uploadProgramImage(file) {
  if (!file) return null;

  if (!file.type.startsWith("image/")) {
    throw new Error("画像ファイルを選択してください。");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("画像は5MB以下にしてください。");
  }

  const extension = file.name.split(".").pop().toLowerCase();
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from("program-images")
    .upload(fileName, file);

  if (error) throw error;

  const { data } = supabase.storage
    .from("program-images")
    .getPublicUrl(fileName);

  return data.publicUrl;
}

// 画像選択時のプレビュー
imageInput.addEventListener("change", () => {
  clearPreview();

  const file = imageInput.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showMessage("画像ファイルを選択してください。", true);
    imageInput.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    showMessage("画像は5MB以下にしてください。", true);
    imageInput.value = "";
    return;
  }

  previewObjectUrl = URL.createObjectURL(file);
  imagePreview.src = previewObjectUrl;
  imagePreviewArea.hidden = false;
});

// 統計更新
function updateStats() {
  document.getElementById("stat-part-1").textContent =
    programs.filter(item => Number(item.part) === 1).length;

  document.getElementById("stat-part-2").textContent =
    programs.filter(item => Number(item.part) === 2).length;

  document.getElementById("stat-part-3").textContent =
    programs.filter(item => Number(item.part) === 3).length;

  document.getElementById("stat-total").textContent = programs.length;
}

// 曲目読み込み
async function loadPrograms() {
  programList.textContent = "曲目を読み込んでいます...";

  const { data, error } = await supabase
    .from("program_items")
    .select("*")
    .order("part", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    console.error(error);
    programList.textContent = "曲目の読み込みに失敗しました。";
    showMessage(error.message, true);
    return;
  }

  programs = data || [];

  updateStats();
  displayPrograms();
}

// 曲目一覧表示
function displayPrograms() {
  programList.replaceChildren();

  const selectedPart = filterPart.value;
  const selectedStatus = filterStatus.value;
  const keyword = searchInput.value.trim().toLowerCase();

  const filtered = programs.filter(item => {
    const matchesPart =
      selectedPart === "all" ||
      String(item.part) === selectedPart;

    const matchesStatus =
      selectedStatus === "all" ||
      item.status === selectedStatus;

    const searchableText = [
      item.title,
      item.composer,
      item.arranger,
      item.description,
      item.group_name
    ].filter(Boolean).join(" ").toLowerCase();

    const matchesKeyword =
      !keyword || searchableText.includes(keyword);

    return matchesPart && matchesStatus && matchesKeyword;
  });

  document.getElementById("program-count").textContent =
    `${filtered.length}件`;

  if (filtered.length === 0) {
    programList.textContent = "該当する曲目はありません。";
    return;
  }

  filtered.forEach(item => {
    const article = document.createElement("article");
    article.className = "program-item";

    const meta = document.createElement("div");
    meta.className = "program-meta";
    meta.textContent =
      `第${item.part}部 ｜ ${item.group_name} ｜ 表示順 ${item.sort_order}`;

    const heading = document.createElement("h3");
    heading.textContent = item.show_title
      ? item.title
      : "曲目非公開";

    const status = document.createElement("span");
    status.className = `program-status ${item.status}`;
    status.textContent =
      item.status === "published" ? "公開中" : "下書き";

    const composer = document.createElement("p");
    composer.textContent = item.composer
      ? `作曲：${item.composer}`
      : "";

    const arranger = document.createElement("p");
    arranger.textContent = item.arranger
      ? `編曲：${item.arranger}`
      : "";

    const description = document.createElement("p");
    description.textContent = item.description || "";

    article.append(meta, heading, status, composer, arranger, description);

    if (item.image_url) {
      const image = document.createElement("img");
      image.src = item.image_url;
      image.alt = item.show_title ? item.title : "演奏プログラム画像";
      image.loading = "lazy";
      article.append(image);
    }

    const buttons = document.createElement("div");
    buttons.className = "program-item-buttons";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "program-edit-button";
    editButton.textContent = "編集";
    editButton.addEventListener("click", () => editProgram(item));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "program-delete-button";
    deleteButton.textContent = "削除";
    deleteButton.addEventListener("click", () => deleteProgram(item.id));

    buttons.append(editButton, deleteButton);
    article.append(buttons);

    programList.append(article);
  });
}

// 新規登録・編集保存
form.addEventListener("submit", async event => {
  event.preventDefault();

  saveButton.disabled = true;
  showMessage("保存しています...");

  try {
    const file = imageInput.files[0];
    let imageUrl = currentImageUrl;

    if (file) {
      imageUrl = await uploadProgramImage(file);
    }

    const programData = {
      part: Number(partInput.value),
      group_name: groupInput.value,
      title: titleInput.value.trim(),
      composer: composerInput.value.trim(),
      arranger: arrangerInput.value.trim(),
      description: descriptionInput.value.trim(),
      status: statusInput.value,
      show_title: showTitleInput.value === "true",
      sort_order: Number(orderInput.value),
      image_url: imageUrl
    };

    if (!programData.title) {
      throw new Error("曲名・タイトルを入力してください。");
    }

    if (!Number.isInteger(programData.sort_order) || programData.sort_order < 0) {
      throw new Error("表示順は0以上の整数にしてください。");
    }

    const result = editingId
      ? await supabase
          .from("program_items")
          .update(programData)
          .eq("id", editingId)
      : await supabase
          .from("program_items")
          .insert([programData]);

    if (result.error) throw result.error;

    showMessage("保存しました！");
    resetForm();
    await loadPrograms();

  } catch (error) {
    console.error(error);
    showMessage(`保存に失敗しました。\n${error.message}`, true);

  } finally {
    saveButton.disabled = false;
  }
});

// 編集
function editProgram(item) {
  editingId = item.id;
  currentImageUrl = item.image_url || null;

  partInput.value = String(item.part);
  groupInput.value = item.group_name;
  statusInput.value = item.status;
  showTitleInput.value = String(item.show_title);
  titleInput.value = item.title || "";
  composerInput.value = item.composer || "";
  arrangerInput.value = item.arranger || "";
  orderInput.value = item.sort_order ?? 0;
  descriptionInput.value = item.description || "";

  imageInput.value = "";
  clearPreview();

  if (currentImageUrl) {
    imagePreview.src = currentImageUrl;
    imagePreviewArea.hidden = false;
  }

  formHeading.textContent = "曲目を編集";
  saveButton.textContent = "変更を保存";
  cancelButton.hidden = false;

  showMessage("編集中です。内容を変更して保存してください。");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 削除
async function deleteProgram(id) {
  const item = programs.find(program => program.id === id);

  if (!item) return;

  const confirmed = confirm(
    `「${item.title}」を削除しますか？\nこの操作は取り消せません。`
  );

  if (!confirmed) return;

  const { error } = await supabase
    .from("program_items")
    .delete()
    .eq("id", id);

  if (error) {
    console.error(error);
    showMessage(`削除に失敗しました。\n${error.message}`, true);
    return;
  }

  showMessage("削除しました。");
  await loadPrograms();
}

// フォーム初期化
function resetForm() {
  editingId = null;
  currentImageUrl = null;

  form.reset();
  orderInput.value = 0;
  clearPreview();

  formHeading.textContent = "新しい曲目を登録";
  saveButton.textContent = "保存する";
  cancelButton.hidden = true;
}

// 編集キャンセル
cancelButton.addEventListener("click", () => {
  resetForm();
  showMessage("");
});

// フィルター
filterPart.addEventListener("change", displayPrograms);
filterStatus.addEventListener("change", displayPrograms);
searchInput.addEventListener("input", displayPrograms);

// ログアウト
document.getElementById("logout-button").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.href = "./index.html";
});

// 初期化
async function initialize() {
  const isAdmin = await checkAdmin();

  if (!isAdmin) return;

  await loadPrograms();
}

initialize();

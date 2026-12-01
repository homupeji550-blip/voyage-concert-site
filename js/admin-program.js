import { supabase } from "./supabase.js";

// 管理者のUID
const ADMIN_UID = "6f41695b-ee29-4cdd-906c-a084e91f68e3";

// HTML要素
const form = document.getElementById("program-form");
const programList = document.getElementById("program-list");
const message = document.getElementById("message");
const saveButton = document.getElementById("save-button");
const cancelButton = document.getElementById("cancel-button");
const formHeading = document.getElementById("form-heading");
const filterPart = document.getElementById("filter-part");

let programs = [];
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

// プログラム読み込み
async function loadPrograms() {
  programList.textContent = "読み込み中...";

  const { data, error } = await supabase
    .from("program_items")
    .select("*")
    .order("part", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    programList.textContent = "読み込みに失敗しました。";
    message.textContent = error.message;
    return;
  }

  programs = data || [];
  displayPrograms();
}

// プログラム表示
function displayPrograms() {
  programList.replaceChildren();

  const selectedPart = filterPart.value;

  const filteredPrograms = programs.filter(item => {
    return selectedPart === "all" || String(item.part) === selectedPart;
  });

  if (filteredPrograms.length === 0) {
    programList.textContent = "登録されている曲目はありません。";
    return;
  }

  filteredPrograms.forEach(item => {
    const article = document.createElement("article");
    article.className = "program-item";

    const heading = document.createElement("h3");
    heading.textContent = item.show_title
      ? item.title
      : "曲目非公開";

    const meta = document.createElement("div");
    meta.className = "program-meta";
    meta.textContent =
      `第${item.part}部 ｜ ${item.group_name} ｜ 表示順 ${item.sort_order}`;

    const status = document.createElement("span");
    status.className = `status-label ${item.status}`;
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

    article.append(
      meta,
      heading,
      status,
      composer,
      arranger,
      description
    );

    if (item.image_url) {
      const image = document.createElement("img");
      image.src = item.image_url;
      image.alt = item.title;
      image.style.maxWidth = "100%";
      image.style.maxHeight = "180px";
      image.style.objectFit = "contain";
      article.append(image);
    }

    const buttons = document.createElement("div");
    buttons.className = "program-item-buttons";

    const editButton = document.createElement("button");
    editButton.className = "admin-button edit-button";
    editButton.textContent = "編集";
    editButton.addEventListener("click", () => editProgram(item));

    const deleteButton = document.createElement("button");
    deleteButton.className = "admin-button delete-button";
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
  message.textContent = "保存しています...";

  try {
    const file = document.getElementById("program-image").files[0];

    let imageUrl = editingId
      ? programs.find(item => item.id === editingId)?.image_url || null
      : null;

    if (file) {
      imageUrl = await uploadProgramImage(file);
    }

    const programData = {
      part: Number(document.getElementById("program-part").value),
      group_name: document.getElementById("program-group").value,
      title: document.getElementById("program-title").value.trim(),
      composer: document.getElementById("program-composer").value.trim(),
      arranger: document.getElementById("program-arranger").value.trim(),
      description: document.getElementById("program-description").value.trim(),
      status: document.getElementById("program-status").value,
      show_title: document.getElementById("program-show-title").value === "true",
      sort_order: Number(document.getElementById("program-order").value),
      image_url: imageUrl
    };

    const result = editingId
      ? await supabase
          .from("program_items")
          .update(programData)
          .eq("id", editingId)
      : await supabase
          .from("program_items")
          .insert([programData]);

    if (result.error) throw result.error;

    message.textContent = "保存しました！";
    resetForm();
    await loadPrograms();

  } catch (error) {
    console.error(error);
    message.textContent = `保存に失敗しました。\n${error.message}`;
  } finally {
    saveButton.disabled = false;
  }
});

// 編集
function editProgram(item) {
  editingId = item.id;

  document.getElementById("program-part").value = item.part;
  document.getElementById("program-group").value = item.group_name;
  document.getElementById("program-title").value = item.title;
  document.getElementById("program-composer").value = item.composer || "";
  document.getElementById("program-arranger").value = item.arranger || "";
  document.getElementById("program-description").value = item.description || "";
  document.getElementById("program-status").value = item.status;
  document.getElementById("program-show-title").value = String(item.show_title);
  document.getElementById("program-order").value = item.sort_order || 0;

  formHeading.textContent = "曲目を編集";
  saveButton.textContent = "変更を保存";
  cancelButton.hidden = false;

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 削除
async function deleteProgram(id) {
  const confirmed = confirm("この曲目を削除しますか？");

  if (!confirmed) return;

  const { error } = await supabase
    .from("program_items")
    .delete()
    .eq("id", id);

  if (error) {
    message.textContent = `削除に失敗しました。\n${error.message}`;
    return;
  }

  message.textContent = "削除しました！";
  await loadPrograms();
}

// フォーム初期化
function resetForm() {
  editingId = null;
  form.reset();

  document.getElementById("program-order").value = 0;

  formHeading.textContent = "新しい曲目を登録";
  saveButton.textContent = "保存する";
  cancelButton.hidden = true;
}

// キャンセル
cancelButton.addEventListener("click", () => {
  resetForm();
  message.textContent = "";
});

// 絞り込み
filterPart.addEventListener("change", displayPrograms);

// ログアウト
document.getElementById("logout-button").addEventListener("click", async () => {
  await supabase.auth.signOut();
  window.location.href = "admin.html";
});

// 初期化
async function initialize() {
  const isAdmin = await checkAdmin();

  if (!isAdmin) return;

  await loadPrograms();
}

initialize();
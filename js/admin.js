
import { supabase } from "./supabase.js";

// 管理者のUID
const ADMIN_UID = "6f41695b-ee29-4cdd-906c-a084e91f68e3";

// ログインフォーム
const loginForm = document.getElementById("login-form");
const message = document.getElementById("message");

// ログイン処理
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "ログインしています...";

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  // Supabaseでログイン
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email,
    password: password
  });

  if (error) {
    message.textContent = "ログインできませんでした。メールアドレスとパスワードを確認してください。";
    return;
  }

  // 管理者本人か確認
  if (data.user.id !== ADMIN_UID) {
    await supabase.auth.signOut();
    message.textContent = "このアカウントには管理権限がありません。";
    return;
  }

  // 管理画面へ移動
  window.location.href = "admin-dashboard.html";
});

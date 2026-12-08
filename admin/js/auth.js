
import { supabase } from "./supabase.js";

// 管理者アカウントのユーザーID
const ADMIN_UID = "6f41695b-ee29-4cdd-906c-a084e91f68e3";

const form = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("login-button");
const errorMessage = document.getElementById("login-error");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  errorMessage.textContent = "";
  loginButton.disabled = true;
  loginButton.textContent = "ログイン中...";

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailInput.value.trim(),
      password: passwordInput.value
    });

    if (error) {
      throw error;
    }

    if (!data.user || data.user.id !== ADMIN_UID) {
      await supabase.auth.signOut();

      throw new Error("このアカウントには管理者権限がありません。");
    }

    window.location.href = "./dashboard.html";

  } catch (error) {
    console.error("Login error:", error);

    errorMessage.textContent =
      error.message === "Invalid login credentials"
        ? "メールアドレスまたはパスワードが正しくありません。"
        : error.message;

    loginButton.disabled = false;
    loginButton.textContent = "ログイン";
  }
});

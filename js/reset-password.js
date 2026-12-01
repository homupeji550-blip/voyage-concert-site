
import { supabase } from "./supabase.js";

const form = document.getElementById("reset-form");
const message = document.getElementById("message");
const button = document.getElementById("reset-button");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const password = document.getElementById("password").value;
  const confirmPassword =
    document.getElementById("confirm-password").value;

  if (password !== confirmPassword) {
    message.textContent = "パスワードが一致していません。";
    return;
  }

  button.disabled = true;
  message.textContent = "変更しています...";

  try {
    const { error } = await supabase.auth.updateUser({
      password: password
    });

    if (error) {
      console.error(error);
      message.textContent = "変更できませんでした：" + error.message;
      return;
    }

    message.textContent =
      "パスワードを変更しました。ログイン画面に戻ってください。";

    form.reset();

  } catch (error) {
    console.error(error);
    message.textContent = "エラー：" + error.message;

  } finally {
    button.disabled = false;
  }
});

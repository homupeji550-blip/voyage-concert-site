
import { supabase } from "./supabase.js";

const form = document.getElementById("reset-form");
const message = document.getElementById("message");
const button = document.getElementById("send-button");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value.trim();

  button.disabled = true;
  message.textContent = "メールを送信しています...";

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      email,
      {
        redirectTo: "http://127.0.0.1:5500/reset-password.html"
      }
    );

    if (error) {
      console.error("Supabase送信エラー:", error);

      message.textContent =
        "エラー：" + error.message;

      return;
    }

    message.textContent =
      "送信をリクエストしました。メールの受信箱を確認してください。";

  } catch (error) {
    console.error("通信エラー:", error);

    message.textContent =
      "通信エラー：" + error.message;

  } finally {
    button.disabled = false;
  }
});

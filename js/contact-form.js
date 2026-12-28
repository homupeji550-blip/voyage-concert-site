const form = document.querySelector(".voyage-contact-form");

if (form) {
  const submitButton = form.querySelector(".form-submit-button");
  const errorArea = document.getElementById("formError");
  const buttonLabel = submitButton.textContent;

  const showError = (message) => {
    errorArea.textContent = message;
    errorArea.hidden = false;
  };

  const setSending = (sending) => {
    submitButton.disabled = sending;
    submitButton.textContent = sending ? "送信中..." : buttonLabel;
  };

  // 添付ファイルに問題があればエラー文を返す
  const checkFiles = () => {
    const allowedExtensions = ["pdf", "jpg", "jpeg", "png", "docx"];
    const maxSize = 8 * 1024 * 1024;
    let totalSize = 0;

    for (const input of form.querySelectorAll('input[type="file"]')) {
      const file = input.files[0];
      if (!file) continue;

      const extension = file.name.split(".").pop().toLowerCase();

      if (!allowedExtensions.includes(extension)) {
        return "PDF・JPG・JPEG・PNG・DOCX形式のファイルを選択してください。";
      }

      totalSize += file.size;
    }

    return totalSize > maxSize
      ? "添付ファイルの合計サイズが8MBを超えています。"
      : "";
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (submitButton.disabled) return;

    errorArea.hidden = true;

    const fileError = checkFiles();
    if (fileError) {
      showError(fileError);
      return;
    }

    setSending(true);

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form)
      });
      const result = await response.json().catch(() => ({}));

      if (response.ok && result.ok) {
        window.location.href = "contact-thanks.html";
        return;
      }

      showError(
        result.error ||
        "送信できませんでした。時間をおいて再度お試しください。"
      );
    } catch (error) {
      console.error("送信エラー:", error);
      showError("通信エラーが発生しました。接続を確認して、再度お試しください。");
    }

    setSending(false);
  });

  // 完了ページから「戻る」で戻ったときに送信ボタンを使えるようにする
  window.addEventListener("pageshow", () => setSending(false));
}

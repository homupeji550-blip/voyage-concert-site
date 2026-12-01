const form = document.querySelector(".voyage-contact-form");

if (form) {
  form.addEventListener("submit", (event) => {
    const fileInputs = [
      document.getElementById("file1"),
      document.getElementById("file2"),
      document.getElementById("file3")
    ];

    const allowedExtensions = [
      "pdf", "jpg", "jpeg", "png", "docx"
    ];

    const maxSize = 8 * 1024 * 1024;
    let totalSize = 0;

    for (const input of fileInputs) {
      if (!input || input.files.length === 0) continue;

      const file = input.files[0];
      const extension = file.name.split(".").pop().toLowerCase();

      if (!allowedExtensions.includes(extension)) {
        event.preventDefault();
        alert("PDF・JPG・JPEG・PNG・DOCX形式のファイルを選択してください。");
        return;
      }

      totalSize += file.size;
    }

    if (totalSize > maxSize) {
      event.preventDefault();
      alert("添付ファイルの合計サイズが8MBを超えています。");
    }
  });
}
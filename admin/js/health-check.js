
import { supabase } from "./supabase.js";

const WEBSITE_URL =
  "https://voyage-concert-site.homupeji550.workers.dev/";

let isChecking = false;

// 表示を変更
function showStatus(id, type, message) {
  const element = document.getElementById(id);

  if (!element) return;

  element.className = `status-indicator status-${type}`;
  element.textContent = message;
}

// 一定時間でタイムアウトさせる
async function withTimeout(promise, milliseconds = 10000) {
  let timer;

  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("タイムアウト")),
          milliseconds
        );
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

// 公式サイトの通信確認
async function checkWebsite() {
  try {
    await withTimeout(
      fetch(WEBSITE_URL, {
        method: "GET",
        mode: "no-cors",
        cache: "no-store"
      }),
      10000
    );

    showStatus("website-status", "normal", "通信応答あり");
    return true;

  } catch (error) {
    console.error("Website check:", error);

    showStatus("website-status", "error", "通信失敗");
    return false;
  }
}

// テーブルごとの確認
async function checkTable(table, statusId) {
  try {
    const result = await withTimeout(
      supabase
        .from(table)
        .select("id", { head: true, count: "exact" }),
      10000
    );

    if (result.error) {
      throw result.error;
    }

    showStatus(statusId, "normal", "正常");
    return true;

  } catch (error) {
    console.error(`${table} check:`, error);

    showStatus(
      statusId,
      "error",
      error.message === "タイムアウト" ? "応答なし" : "取得失敗"
    );

    return false;
  }
}

// 全体の確認
async function runHealthCheck() {
  if (isChecking) return;

  isChecking = true;

  const button = document.getElementById("health-refresh-button");

  if (button) {
    button.disabled = true;
    button.textContent = "確認中...";
  }

  const ids = [
    "website-status",
    "news-status",
    "program-status",
    "faq-status",
    "supabase-status"
  ];

  ids.forEach(id => {
    showStatus(id, "loading", "確認中...");
  });

  try {
    const results = await Promise.all([
      checkWebsite(),
      checkTable("news", "news-status"),
      checkTable("program_items", "program-status"),
      checkTable("faq_items", "faq-status")
    ]);

    const tableResults = results.slice(1);
    const successCount = tableResults.filter(Boolean).length;

    if (successCount === 3) {
      showStatus("supabase-status", "normal", "正常");
    } else if (successCount > 0) {
      showStatus("supabase-status", "warning", "一部接続");
    } else {
      showStatus("supabase-status", "error", "接続失敗");
    }

  } catch (error) {
    console.error("Health check error:", error);
    showStatus("supabase-status", "error", "確認失敗");

  } finally {
    const lastChecked =
      document.getElementById("health-last-checked");

    if (lastChecked) {
      lastChecked.textContent =
        "最終確認：" +
        new Intl.DateTimeFormat("ja-JP", {
          dateStyle: "medium",
          timeStyle: "medium"
        }).format(new Date());
    }

    if (button) {
      button.disabled = false;
      button.textContent = "接続状況を再確認";
    }

    isChecking = false;
  }
}

// 手動確認
document
  .getElementById("health-refresh-button")
  ?.addEventListener("click", runHealthCheck);

// 初回確認
runHealthCheck();

// 60秒ごとに自動確認
setInterval(runHealthCheck, 60000);
ß
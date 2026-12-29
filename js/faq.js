
import { supabase } from "./supabase.js";

const faqContainer = document.getElementById("faq-container");

async function loadFaqs() {
  faqContainer.textContent = "よくあるご質問を読み込んでいます...";

  const { data, error } = await supabase
    .from("faq_items")
    .select("category, question, answer, category_order, sort_order")
    .eq("status", "published")
    .order("category_order", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("FAQ読み込みエラー:", error);
    faqContainer.textContent = "よくあるご質問を読み込めませんでした。";
    return;
  }

  faqContainer.replaceChildren();

  if (!data || data.length === 0) {
    faqContainer.textContent = "現在、公開中のよくあるご質問はありません。";
    return;
  }

  const categories = new Map();

  data.forEach((item) => {
    if (!categories.has(item.category)) {
      categories.set(item.category, []);
    }

    categories.get(item.category).push(item);
  });

  categories.forEach((items, categoryName) => {
    const categorySection = document.createElement("section");
    categorySection.className = "faq-category";

    const heading = document.createElement("h2");
    heading.className = "faq-category-title";
    heading.textContent = categoryName;

    categorySection.appendChild(heading);

    items.forEach((item) => {
      const details = document.createElement("details");
      details.className = "faq-item";

      const summary = document.createElement("summary");

      const questionLabel = document.createElement("span");
      questionLabel.className = "faq-q";
      questionLabel.textContent = "Q";

      const questionText = document.createTextNode(item.question);

      const arrow = document.createElement("span");
      arrow.className = "faq-arrow";
      arrow.textContent = "⌄";

      summary.append(questionLabel, questionText, arrow);

      const answer = document.createElement("div");
      answer.className = "faq-answer";
      answer.textContent = item.answer;

      details.append(summary, answer);
      categorySection.appendChild(details);
    });

    faqContainer.appendChild(categorySection);
  });
}

loadFaqs();

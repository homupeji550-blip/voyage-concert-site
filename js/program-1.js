
import { supabase } from "./supabase.js";

const programList = document.getElementById("space-program-list");

// グループごとの表示設定
const groups = [
  {
    name: "高校",
    english: "HIGH SCHOOL",
    heading: "高校生による演奏"
  },
  {
    name: "中学",
    english: "JUNIOR HIGH SCHOOL",
    heading: "中学生による演奏"
  },
  {
    name: "中高合同",
    english: "JOINT PERFORMANCE",
    heading: "中高生による演奏"
  }
];

// プログラムを読み込む
async function loadProgram() {
  const { data, error } = await supabase
    .from("program_items")
    .select("*")
    .eq("part", 1)
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  if (error) {
    console.error(error);
    programList.textContent = "演奏プログラムを読み込めませんでした。";
    return;
  }

  programList.replaceChildren();

  if (!data || data.length === 0) {
    programList.textContent = "現在、公開中の曲目はありません。";
    return;
  }

  groups.forEach(group => {
    const items = data.filter(
      item => item.group_name === group.name
    );

    if (items.length === 0) return;

    // 演奏カード
    const card = document.createElement("div");
    card.className = "space-feature-card";

    // グループ内で最初に画像が登録されている曲目の写真を、カードの上に表示する
    // 画像がない場合は、写真の枠を作らない
    const imageItem = items.find(item => item.image_url);

    if (imageItem) {
      const visual = document.createElement("div");
      visual.className = "space-feature-visual";

      const image = document.createElement("img");
      image.src = imageItem.image_url;
      image.alt = `${group.heading}の写真`;
      image.loading = "lazy";

      visual.append(image);
      card.append(visual);
    }

    // 曲目情報
    const content = document.createElement("div");
    content.className = "space-feature-content";

    const number = document.createElement("p");
    number.className = "space-feature-number";
    number.textContent = group.english;

    const heading = document.createElement("h3");
    heading.textContent = group.heading;

    const line = document.createElement("div");
    line.className = "space-heading-line";

    content.append(number, heading, line);

    // 登録された曲目を表示
    items.forEach(item => {
      const itemArea = document.createElement("div");
      itemArea.className = "space-song-item";

      const title = document.createElement("h4");
      title.className = "space-song-title";
      title.textContent = item.show_title
        ? item.title
        : "曲目非公開";

      itemArea.append(title);

      if (item.composer) {
        const composer = document.createElement("p");
        composer.className = "space-feature-composer";
        composer.textContent = `作曲：${item.composer}`;
        itemArea.append(composer);
      }

      if (item.arranger) {
        const arranger = document.createElement("p");
        arranger.className = "space-feature-composer";
        arranger.textContent = `編曲：${item.arranger}`;
        itemArea.append(arranger);
      }

      if (item.description) {
        const description = document.createElement("p");
        description.className = "space-song-description";
        description.textContent = item.description;
        itemArea.append(description);
      }

      content.append(itemArea);
    });

    card.append(content);
    programList.append(card);
  });
}

loadProgram();

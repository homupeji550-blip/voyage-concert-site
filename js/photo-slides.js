/*
  写真の切り替え
  .photo-slides の中に <img> を並べるだけで、INTERVAL ごとに順番に表示します。
  写真が1枚だけのときは、切り替えずにそのまま表示します。
*/
const INTERVAL = 5000;

document.querySelectorAll(".photo-slides").forEach((slides) => {
  const photos = [...slides.querySelectorAll("img")];
  if (photos.length < 2) return;

  let current = 0;
  let timer = null;
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const controls = document.createElement("div");
  controls.className = "photo-slides-controls";

  const dots = photos.map((photo, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "photo-slides-dot";
    dot.setAttribute("aria-label", `${index + 1}枚目の写真を表示`);
    dot.addEventListener("click", () => {
      show(index);
      restart();
    });
    return dot;
  });

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "photo-slides-toggle";
  toggle.addEventListener("click", () => {
    playing = !playing;
    restart();
  });

  controls.append(...dots, toggle);
  slides.append(controls);

  function show(next) {
    /* 最初の1枚はフェードせず、すぐに見せる */
    if (next !== current) slides.classList.add("is-changing");
    photos.forEach((photo, index) => {
      photo.classList.toggle("is-previous", index === current && index !== next);
      photo.classList.toggle("is-current", index === next);
      photo.setAttribute("aria-hidden", String(index !== next));
    });
    dots.forEach((dot, index) => {
      dot.setAttribute("aria-current", String(index === next));
    });
    current = next;
  }

  /* 読み込めていない写真は飛ばす */
  function advance() {
    for (let step = 1; step < photos.length; step += 1) {
      const next = (current + step) % photos.length;
      if (photos[next].complete && photos[next].naturalWidth > 0) {
        show(next);
        return;
      }
    }
  }

  function restart() {
    clearInterval(timer);
    if (playing) timer = setInterval(advance, INTERVAL);
    toggle.classList.toggle("is-paused", !playing);
    toggle.setAttribute("aria-label", playing ? "写真の切り替えを止める" : "写真の切り替えを再開する");
  }

  show(0);
  restart();
});

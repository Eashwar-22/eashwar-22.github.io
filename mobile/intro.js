document.addEventListener("touchmove", (event) => {
  if (event.touches.length > 1) event.preventDefault();
}, { passive: false });
for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
  document.addEventListener(type, (event) => event.preventDefault(), { passive: false });
}

let lastTap;
let touchStart;
document.addEventListener("touchstart", (event) => {
  if (event.touches.length !== 1) {
    touchStart = undefined;
    lastTap = undefined;
    return;
  }
  const touch = event.touches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });
document.addEventListener("touchend", (event) => {
  if (!touchStart || event.changedTouches.length !== 1) return;
  const touch = event.changedTouches[0];
  if (Math.hypot(touch.clientX - touchStart.x, touch.clientY - touchStart.y) > 10) {
    lastTap = undefined;
    return;
  }
  const now = Date.now();
  if (lastTap && now - lastTap.time < 350 && Math.hypot(touch.clientX - lastTap.x, touch.clientY - lastTap.y) < 30) {
    event.preventDefault();
    lastTap = undefined;
  } else {
    lastTap = { time: now, x: touch.clientX, y: touch.clientY };
  }
}, { passive: false });

const intro = document.querySelector(".intro");
const copy = intro.querySelector(".intro-copy");
const cv = intro.querySelector(".cv");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const about = document.querySelector(".about");
const timeline = document.querySelector(".timeline");
const deck = timeline.querySelector(".timeline-cards");
const cards = [...deck.querySelectorAll(".timeline-card")];
const position = timeline.querySelector(".timeline-position");
const previousPage = timeline.querySelector(".timeline-previous");
const nextPage = timeline.querySelector(".timeline-next");
const navigation = document.querySelector(".app-navigation");
const themeToggle = document.querySelector(".theme-toggle");

themeToggle.addEventListener("click", () => {
  const light = document.documentElement.dataset.theme !== "light";
  document.documentElement.dataset.theme = light ? "light" : "dark";
  themeToggle.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
  document.querySelector('meta[name="theme-color"]').content = light ? "#ffffff" : "#111111";
});

const aboutObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) {
    navigation.hidden = false;
    aboutObserver.disconnect();
  }
}, { threshold: 0.1 });

aboutObserver.observe(about);

const timelineObserver = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) {
    timeline.classList.add("visible");
    timelineObserver.disconnect();
  }
}, { threshold: 0.1 });

timelineObserver.observe(document.querySelector(".timeline-page"));

let activeCard = 0;

function renderCarousel(progress = 0) {
  cards.forEach((card, index) => {
    const offset = index - activeCard + progress;
    const distance = Math.abs(offset);
    card.style.transform = `translateX(${offset * 92}%) translateZ(${-distance * 180}px) rotateY(${offset * -55}deg)`;
    card.style.opacity = distance > 1.5 ? "0" : String(1 - Math.min(distance, 1) * 0.6);
    card.style.visibility = distance > 1.5 ? "hidden" : "visible";
    card.style.zIndex = String(cards.length - Math.round(distance));
    card.inert = index !== activeCard;
    card.setAttribute("aria-hidden", String(index !== activeCard));
  });
  previousPage.hidden = activeCard === 0;
  nextPage.hidden = activeCard === cards.length - 1;
  if (position) position.textContent = `${activeCard + 1} / ${cards.length}`;
}

function moveSlide(direction) {
  activeCard = Math.max(0, Math.min(cards.length - 1, activeCard + direction));
  renderCarousel();
}

previousPage.addEventListener("click", () => moveSlide(-1));
nextPage.addEventListener("click", () => moveSlide(1));
timeline.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    moveSlide(event.key === "ArrowLeft" ? -1 : 1);
  }
});
renderCarousel();

cards.forEach((card) => {
  const tap = card.querySelector(".timeline-card-tap");
  card.addEventListener("click", () => {
    const rect = card.getBoundingClientRect();
    const width = Math.min(window.innerWidth, 402);
    const left = (window.innerWidth - width) / 2;
    const overlay = document.createElement("div");
    overlay.className = "card-detail";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Card details");
    const face = document.createElement("div");
    face.className = "card-detail-face";
    const front = document.createElement("div");
    front.className = "card-detail-front";
    front.innerHTML = card.innerHTML;
    front.querySelector(".timeline-card-tap").remove();
    front.classList.add("timeline-card-copy");
    const back = document.createElement("div");
    back.className = "card-detail-back";
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Back");
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>';
    if (["medical-research", "sony", "verloop", "tiger-analytics", "bachelors"].includes(card.dataset.detail)) {
      back.append(document.getElementById(`${card.dataset.detail}-detail`).content.cloneNode(true));
    }
    if (card.dataset.detail === "roles") {
      back.append(document.querySelector("#roles-detail").content.cloneNode(true));
      overlay.setAttribute("aria-label", "Open to roles");
    }
    if (card.dataset.detail === "masters") {
      back.append(document.querySelector("#masters-detail").content.cloneNode(true));
      overlay.setAttribute("aria-label", "Master’s degree");
    }
    if (card.dataset.detail === "thesis") {
      back.append(document.querySelector("#thesis-detail").content.cloneNode(true));
      overlay.setAttribute("aria-label", "Master’s thesis");
      const teacher = back.querySelector(".thesis-teacher");
      const chart = back.querySelector(".thesis-chart");
      teacher.addEventListener("change", () => {
        const option = teacher.selectedOptions[0];
        const scores = option.dataset.scores.split(",");
        chart.querySelector("figcaption").textContent = `${option.value} distillation`;
        chart.querySelectorAll(".thesis-bar").forEach((row, index) => {
          const meter = row.querySelector("meter");
          meter.value = Number(scores[index]);
          meter.textContent = scores[index];
          row.querySelector("b").textContent = scores[index];
        });
      });
    }
    back.append(button);
    face.append(front, back);
    overlay.append(face);
    document.body.append(overlay);
    const start = { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, transform: "rotateY(0deg)" };
    const end = { left: `${left}px`, top: "0px", width: `${width}px`, height: `${window.innerHeight}px`, transform: "rotateY(180deg)" };
    Object.assign(face.style, end);
    const duration = reducedMotion.matches ? 0 : 700;
    let animation = face.animate([start, end], { duration, easing: "cubic-bezier(.22,.61,.36,1)" });
    document.body.style.overflow = "hidden";
    button.focus();
    let closing = false;
    function close() {
      if (closing) return;
      closing = true;
      animation.cancel();
      animation = face.animate([end, start], { duration, easing: "cubic-bezier(.22,.61,.36,1)" });
      animation.finished.then(() => {
        overlay.remove();
        document.body.style.overflow = "";
        tap.focus();
      });
    }
    button.addEventListener("click", close);
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
      if (event.key === "Tab") {
        const controls = [...back.querySelectorAll('a, button, select, summary, [tabindex="0"]')];
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
  });
});

if (!reducedMotion.matches) {
  const runs = [];

  for (const line of copy.querySelectorAll(".line")) {
    const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      runs.push({ node, text: node.data, paragraph: line.closest("p") });
      node.data = "";
    }
  }

  let runIndex = 0;
  let letterIndex = 0;
  let timer;

  function finish() {
    window.clearTimeout(timer);
    for (const { node, text } of runs) {
      node.data = text;
    }

    cv.removeAttribute("tabindex");
    delete intro.dataset.typing;
    reducedMotion.removeEventListener("change", finish);
  }

  function typeNextLetter() {
    const run = runs[runIndex];
    run.node.data = run.text.slice(0, ++letterIndex);

    if (letterIndex === run.text.length) {
      const next = runs[++runIndex];
      letterIndex = 0;
      if (!next) {
        finish();
        return;
      }
      if (next.paragraph !== run.paragraph) {
        timer = window.setTimeout(typeNextLetter, 240);
        return;
      }
    }

    timer = window.setTimeout(typeNextLetter, 35);
  }

  reducedMotion.addEventListener("change", finish);

  intro.dataset.typing = "";
  cv.tabIndex = -1;
  timer = window.setTimeout(typeNextLetter, 250);
}

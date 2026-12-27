/**
 * Chapter IX — main.js
 * Progressive enhancement only: everything here layers motion and
 * interaction on top of a page that is already complete without it.
 * Scrolling is never intercepted; all effects are driven by
 * IntersectionObserver and CSS transitions.
 */
import { ringsSVG, treeSVG } from "./art.js";
import { dateInZone, measureSentence } from "./dates.js";

window.__chapterIX = true;
const root = document.documentElement;
root.classList.add("js");

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/** Replace a static fallback image with the live, animatable inline SVG. */
function mountArt(container, markup) {
  if (!container || container.dataset.mounted) return null;
  container.innerHTML = markup;
  container.dataset.mounted = "true";
  return container.firstElementChild;
}

/* ---------------------------------------------------------------- */
/* Opening: draw the nine rings (the words arrive by CSS alone)    */
/* ---------------------------------------------------------------- */
async function opening() {
  const svg = mountArt($('[data-art="rings"]'), ringsSVG());
  await nextFrame();
  svg?.classList.add("is-drawn");
}

/* ---------------------------------------------------------------- */
/* Reveal on scroll                                                  */
/* ---------------------------------------------------------------- */
function reveals() {
  const items = $$(".reveal");
  if (!("IntersectionObserver" in window)) return items.forEach((el) => el.classList.add("is-visible"));
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
  );
  items.forEach((el) => io.observe(el));
}

/* ---------------------------------------------------------------- */
/* Watch which element crosses the middle of the viewport            */
/* ---------------------------------------------------------------- */
function watchMiddle(elements, onEnter) {
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => entries.forEach((entry) => entry.isIntersecting && onEnter(entry.target)),
    { rootMargin: "-48% 0px -48% 0px" }
  );
  elements.forEach((el) => io.observe(el));
}

/* ---------------------------------------------------------------- */
/* Chapter Two: the seasons change as you read                       */
/* ---------------------------------------------------------------- */
function seasons() {
  const section = $("#seasons");
  const label = $("[data-season-label]", section);
  const items = $$(".season", section);
  items[0]?.classList.add("is-current");
  watchMiddle(items, (item) => {
    const season = item.dataset.season;
    section.dataset.season = season;
    label.textContent = season[0].toUpperCase() + season.slice(1);
    items.forEach((el) => el.classList.toggle("is-current", el === item));
  });
}

/* ---------------------------------------------------------------- */
/* Chapter rail: mark the chapter being read                         */
/* ---------------------------------------------------------------- */
function chapterRail() {
  const links = $$(".chapter-rail a");
  const sections = links.map((a) => $(a.hash)).filter(Boolean);
  const opening = $("#opening");
  watchMiddle([opening, ...sections], (section) => {
    links.forEach((a) => (a.hash === `#${section.id}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  });
}

/* ---------------------------------------------------------------- */
/* Chapter Four: nine letters and a reader                           */
/* ---------------------------------------------------------------- */
const READ_KEY = "chapter-ix:letters-read";
function loadRead() {
  try {
    const saved = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    return new Set(Array.isArray(saved) ? saved.filter((id) => /^letter-[1-9]$/.test(id)) : []);
  } catch { return new Set(); }
}
function saveRead(set) {
  try { localStorage.setItem(READ_KEY, JSON.stringify([...set])); } catch { /* private mode: fine */ }
}

function letters() {
  const dialog = $("[data-reader]");
  if (!dialog || typeof dialog.showModal !== "function") return; // letters stay fully expanded

  const content = $("[data-reader-content]", dialog);
  const count = $("[data-reader-count]", dialog);
  const progress = $("[data-letters-progress]");
  const items = $$(".letter");
  const read = loadRead();
  let current = 0;
  let opener = null;

  const updateProgress = () => {
    items.forEach((li) => li.classList.toggle("is-read", read.has(li.id)));
    const n = items.filter((li) => read.has(li.id)).length;
    progress.hidden = n === 0;
    progress.textContent = n === items.length ? "All nine letters opened" : `${n} of ${items.length} letters opened`;
  };

  items.forEach((li, index) => {
    const heading = $("h3", li);
    const title = heading.textContent.trim();
    const button = document.createElement("button");
    button.type = "button";
    button.className = "letter-open";
    button.setAttribute("aria-haspopup", "dialog");
    button.innerHTML = `<span class="letter-open-title"></span><span class="letter-open-hint" aria-hidden="true">Read</span>`;
    button.firstElementChild.textContent = title;
    heading.replaceChildren(button);
    button.addEventListener("click", () => {
      opener = button;
      show(index);
      dialog.showModal();
    });
  });

  function show(index) {
    current = (index + items.length) % items.length;
    const li = items[current];
    const article = $("article", li).cloneNode(true);
    article.removeAttribute("aria-labelledby");
    const heading = $("h3", article);
    heading.id = "reader-title";
    heading.textContent = $(".letter-open-title", heading)?.textContent ?? heading.textContent;
    const sign = document.createElement("p");
    sign.className = "reader-sign";
    sign.textContent = "Love, John";
    article.append(sign);
    content.replaceChildren(article);
    content.scrollTop = 0;
    $(".reader-sheet", dialog).scrollTop = 0;
    count.textContent = `${current + 1} of ${items.length}`;
    $("[data-reader-prev]", dialog).textContent = "Previous";
    $("[data-reader-next]", dialog).textContent = "Next";
    read.add(li.id);
    saveRead(read);
    updateProgress();
  }

  $$("[data-reader-step]", dialog).forEach((btn) =>
    btn.addEventListener("click", () => show(current + Number(btn.dataset.readerStep)))
  );
  $("[data-reader-close]", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") show(current + 1);
    if (event.key === "ArrowLeft") show(current - 1);
  });
  dialog.addEventListener("close", () => {
    // Return focus to the letter that was last being read
    const target = $(".letter-open", items[current]) || opener;
    target?.focus();
  });

  updateProgress();
  root.classList.add("letters-ready");
}

/* ---------------------------------------------------------------- */
/* Chapter Five: the tree grows when it comes into view              */
/* ---------------------------------------------------------------- */
function tree() {
  const stage = $('[data-art="tree"]');
  if (!stage) return;
  if (!("IntersectionObserver" in window)) {
    mountArt(stage, treeSVG())?.classList.add("is-grown");
    return;
  }
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      const svg = mountArt(stage, treeSVG());
      const grow = new IntersectionObserver(
        (es) => {
          if (!es.some((e) => e.isIntersecting)) return;
          grow.disconnect();
          svg.classList.add("is-grown");
        },
        { threshold: 0.3 }
      );
      grow.observe(stage);
    },
    { rootMargin: "1200px 0px" }
  );
  near.observe(stage);
}

/* ---------------------------------------------------------------- */
/* Small things                                                      */
/* ---------------------------------------------------------------- */
function measure() {
  const el = $("[data-measure]");
  if (el) el.textContent = measureSentence(dateInZone(new Date()));
}

function printing() {
  $("[data-print]")?.addEventListener("click", () => window.print());
}

/** Optional soundtrack: appears only when a licensed local file is configured. */
function soundtrack() {
  const button = $(".sound-toggle");
  const src = button?.dataset.soundtrack;
  if (!src) return;
  button.hidden = false;
  let audio;
  button.addEventListener("click", () => {
    audio ||= Object.assign(new Audio(src), { loop: true, volume: 0.5 });
    const playing = button.getAttribute("aria-pressed") === "true";
    if (playing) audio.pause();
    else audio.play().catch(() => {});
    button.setAttribute("aria-pressed", String(!playing));
    $(".sound-label", button).textContent = playing ? "Play music" : "Pause music";
  });
}

opening();
reveals();
seasons();
chapterRail();
letters();
tree();
measure();
printing();
soundtrack();

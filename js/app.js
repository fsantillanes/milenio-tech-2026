/* MILENIO TECH 2026 — motor de la pantalla touch.
   Lee window.MILENIO_SPECIAL. No depende de un tema concreto. */
(function () {
  const DATA = window.MILENIO_SPECIAL;
  const SLIDE_MS = 5600;
  const FADE_MS = 900;
  const root = document.getElementById("stage");
  const colsEl = document.getElementById("cols");
  const btnBack = document.getElementById("btnBack");
  const btnFull = document.getElementById("btnFull");
  const hint = document.getElementById("hint");

  let openIndex = -1;
  let slideIndex = 0;
  let timer = null;
  let paused = false;
  let hintTimer = null;

  const cols = DATA.columns.map((col, index) => buildColumn(col, index));
  cols.forEach((c) => colsEl.appendChild(c.el));

  function buildColumn(col, index) {
    const el = document.createElement("article");
    el.className = "col";
    el.dataset.id = col.id;
    el.dataset.index = String(index);
    el.style.setProperty("--accent", col.theme.accent);
    el.style.setProperty("--accent-2", col.theme.accent2);
    el.style.setProperty("--wash", col.theme.wash);
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", col.title);

    const media = document.createElement("div");
    media.className = "col-media";
    const shots = [];
    const sources = [col.cover].concat((col.slides || []).map((s) => s.src));
    // unique covers first, then remaining slides
    const uniq = [];
    sources.forEach((src) => { if (src && !uniq.includes(src)) uniq.push(src); });
    // For media layers we actually use slide list when open; cover when closed.
    const cover = document.createElement("div");
    cover.className = "shot kb-a is-cover";
    cover.style.backgroundImage = `url("${col.cover}")`;
    cover.style.backgroundPosition = col.coverPosition || "center center";
    media.appendChild(cover);
    shots.push(cover);

    (col.slides || []).forEach((slide, i) => {
      const d = document.createElement("div");
      d.className = "shot is-out " + (i % 2 ? "kb-b" : "kb-a");
      d.style.backgroundImage = `url("${slide.src}")`;
      d.style.backgroundPosition = slide.position || "center center";
      media.appendChild(d);
      shots.push(d);
    });

    const grade = document.createElement("div");
    grade.className = "col-grade";
    const edge = document.createElement("div");
    edge.className = "col-edge";

    const copy = document.createElement("div");
    copy.className = "col-copy";
    copy.innerHTML = `
      <div class="col-num">${col.num}</div>
      <h2 class="col-title">${col.title}</h2>
      <h2 class="col-tabtitle">${col.tabTitle || col.title}</h2>
      <p class="col-sub">${col.subtitle || ""}</p>
    `;

    const ui = document.createElement("div");
    ui.className = "expand-ui";
    ui.innerHTML = `
      <div class="hit hit-prev" aria-label="Anterior"></div>
      <div class="hit hit-next" aria-label="Siguiente"></div>
      <div class="lower">
        <div class="lower-main">
          <div class="lower-kicker"></div>
          <div class="lower-title"></div>
          <div class="lower-fact"></div>
        </div>
        <div class="lower-controls">
          <div class="pips"></div>
          <div class="ctrl-row">
            <button class="ctrl btn-prev" type="button">◄</button>
            <button class="ctrl btn-play" type="button">Pausa</button>
            <button class="ctrl btn-next" type="button">►</button>
          </div>
        </div>
      </div>
    `;

    el.append(media, grade, edge, copy, ui);

    el.addEventListener("click", (ev) => {
      if (ev.target.closest(".expand-ui .ctrl, .hit")) return;
      if (openIndex === index) {
        // tapping the active tab / empty chrome returns home if we click the edge tab area
        return;
      }
      openColumn(index);
    });

    ui.querySelector(".hit-prev").addEventListener("click", (e) => { e.stopPropagation(); prev(); });
    ui.querySelector(".hit-next").addEventListener("click", (e) => { e.stopPropagation(); next(); });
    ui.querySelector(".btn-prev").addEventListener("click", (e) => { e.stopPropagation(); prev(); });
    ui.querySelector(".btn-next").addEventListener("click", (e) => { e.stopPropagation(); next(); });
    ui.querySelector(".btn-play").addEventListener("click", (e) => { e.stopPropagation(); togglePause(); });

    bindSwipe(el, index);

    return { el, col, shots, cover, ui };
  }

  function bindSwipe(el, index) {
    let x0 = 0, y0 = 0, t0 = 0, tracking = false;
    el.addEventListener("pointerdown", (e) => {
      if (openIndex !== index) return;
      tracking = true;
      x0 = e.clientX; y0 = e.clientY; t0 = Date.now();
    });
    el.addEventListener("pointerup", (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx < 0) next(); else prev();
      }
    });
    el.addEventListener("pointercancel", () => { tracking = false; });
  }

  function openColumn(index) {
    openIndex = index;
    slideIndex = 0;
    paused = false;
    document.body.classList.add("is-open");
    document.body.classList.remove("is-paused");
    colsEl.dataset.open = String(index);
    cols.forEach((c, i) => {
      c.el.classList.toggle("is-active", i === index);
      c.el.classList.toggle("is-tab", i !== index);
    });
    hideHint();
    showSlide(0, true);
    startTimer();
  }

  function closeColumns() {
    stopTimer();
    openIndex = -1;
    slideIndex = 0;
    paused = false;
    document.body.classList.remove("is-open", "is-paused");
    delete colsEl.dataset.open;
    cols.forEach((c) => {
      c.el.classList.remove("is-active", "is-tab");
      // restore cover visible, hide slide layers
      c.shots.forEach((s, i) => s.classList.toggle("is-out", i !== 0));
    });
  }

  function current() { return cols[openIndex]; }

  function showSlide(n, instant) {
    const c = current();
    if (!c) return;
    const slides = c.col.slides;
    if (!slides || !slides.length) return;
    slideIndex = (n + slides.length) % slides.length;
    const slide = slides[slideIndex];

    // shots[0] is cover; shots[1..] map to slides
    c.shots.forEach((s, i) => {
      const isCover = i === 0;
      const slideShot = i === slideIndex + 1;
      const show = slideShot || (isCover && c.col.cover === slide.src && !c.shots[slideIndex + 1]);
      // Prefer the dedicated slide layer (index + 1). If cover src equals slide, we can show either.
      const shouldShow = (i === slideIndex + 1);
      s.classList.toggle("is-out", !shouldShow);
    });
    // If a slide reuses the cover image and we also have a duplicate layer, that's fine.

    const k = c.ui.querySelector(".lower-kicker");
    const t = c.ui.querySelector(".lower-title");
    const f = c.ui.querySelector(".lower-fact");
    k.textContent = slide.kicker || "";
    t.textContent = slide.title || "";
    f.textContent = slide.fact || "";

    renderPips(c, instant);
  }

  function renderPips(c, instant) {
    const wrap = c.ui.querySelector(".pips");
    const slides = c.col.slides;
    wrap.style.setProperty("--slide-ms", SLIDE_MS + "ms");
    wrap.innerHTML = slides.map((_, i) => {
      const cls = i < slideIndex ? "pip is-done" : (i === slideIndex ? "pip is-active" + (paused ? "" : " is-running") : "pip");
      return `<span class="${cls}"><i></i></span>`;
    }).join("");
    if (instant && !paused) {
      // restart animation reliably
      const active = wrap.querySelector(".pip.is-active > i");
      if (active) {
        active.style.animation = "none";
        void active.offsetWidth;
        active.style.animation = "";
      }
    }
    c.ui.querySelector(".btn-play").textContent = paused ? "Play" : "Pausa";
  }

  function startTimer() {
    stopTimer();
    if (paused || openIndex < 0) return;
    timer = setTimeout(() => next(true), SLIDE_MS);
    const c = current();
    if (c) renderPips(c, true);
  }
  function stopTimer() {
    if (timer) { clearTimeout(timer); timer = null; }
  }
  function next(auto) {
    if (openIndex < 0) return;
    showSlide(slideIndex + 1);
    if (!paused) startTimer();
    else stopTimer();
  }
  function prev() {
    if (openIndex < 0) return;
    showSlide(slideIndex - 1);
    if (!paused) startTimer();
  }
  function togglePause() {
    if (openIndex < 0) return;
    paused = !paused;
    document.body.classList.toggle("is-paused", paused);
    if (paused) stopTimer();
    else startTimer();
    const c = current();
    if (c) renderPips(c, false);
  }

  function hideHint() {
    if (hint) {
      hint.classList.add("is-gone");
      if (hintTimer) clearTimeout(hintTimer);
    }
  }

  btnBack.addEventListener("click", (e) => { e.stopPropagation(); closeColumns(); });
  btnFull.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) root.requestFullscreen?.() || document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeColumns(); return; }
    if (e.key === "f" || e.key === "F") { btnFull.click(); return; }
    if (openIndex < 0) {
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= cols.length) openColumn(num - 1);
      return;
    }
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
    else if (e.key === " " || e.key === "Spacebar") { e.preventDefault(); togglePause(); }
    else if (e.key === "Home") closeColumns();
  });

  // Clicking a tab (collapsed column) already handled by column click.
  // Clicking the active column background does not close — use Volver / Esc / Inicio.

  hintTimer = setTimeout(hideHint, 7000);

  // Preload all images so the first expand is instant
  DATA.columns.forEach((col) => {
    [col.cover, ...(col.slides || []).map((s) => s.src)].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  });
})();

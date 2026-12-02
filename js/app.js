/* MILENIO TECH 2026 — motor de la pantalla touch.
   Lee window.MILENIO_SPECIAL. No depende de un tema concreto.

   Diseño anti-flicker (ver css/app.css):
   - Un <img> fijo por foto; nunca se cambia el src "en vivo" ni se re-montan nodos.
   - La foto entrante se decodifica (img.decode()) ANTES de mostrarse y entra por
     opacity encima de la saliente (que sigue al 100% hasta que termina el fade).
   - Ken Burns y crossfade son Web Animations sobre transform/opacity (GPU).
   - Un solo "reloj" por diapositiva: la barra de progreso. Pausa = pausar la
     animación, así el tiempo restante es exacto y nada se reinicia. */
(function () {
  "use strict";
  const DATA = window.MILENIO_SPECIAL;
  const CFG = Object.assign({
    slideMs: 7800, fadeMs: 1200, openMs: 900, firstSlideDelayMs: 700,
    idleKenBurnsMs: 26000, kenBurns: { min: 1.06, max: 1.16 }, autoplay: true
  }, DATA.config || {});
  const KB = Object.assign({ min: 1.06, max: 1.16 }, CFG.kenBurns || {});
  const REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE_IO = "cubic-bezier(0.4, 0, 0.2, 1)";

  const root = document.getElementById("stage");
  const colsEl = document.getElementById("cols");
  const btnBack = document.getElementById("btnBack");
  const btnFull = document.getElementById("btnFull");
  const hint = document.getElementById("hint");
  const docEl = document.documentElement;
  docEl.style.setProperty("--duration", CFG.openMs + "ms");
  docEl.style.setProperty("--fade", CFG.fadeMs + "ms");

  let openIndex = -1;
  let slideIndex = 0;
  let paused = false;
  let hintTimer = null;
  let swiped = false;

  /* ---------- Ken Burns: sólo translate3d + scale ----------
     Con zoom mínimo 1.06 el desplazamiento máximo seguro es ±3 %; usamos ≤1.6 %. */
  const PATTERNS = [
    [[-1.6, 0.8, KB.min], [1.6, -0.8, KB.max]],
    [[1.4, -0.6, KB.max], [-1.4, 0.9, KB.min]],
    [[0.0, 1.2, KB.min], [0.0, -1.2, KB.max]],
    [[1.6, 0.6, KB.min], [-1.6, -0.6, KB.max]]
  ];
  const kbFrames = (i) => PATTERNS[i % PATTERNS.length].map(([x, y, s]) => ({
    transform: `translate3d(${x}%, ${y}%, 0) scale(${s})`
  }));
  const idleFrames = (i) => {
    const p = PATTERNS[i % PATTERNS.length];
    return [
      { transform: `translate3d(${p[0][0] * 0.6}%, ${p[0][1] * 0.6}%, 0) scale(1.04)` },
      { transform: `translate3d(${p[1][0] * 0.6}%, ${p[1][1] * 0.6}%, 0) scale(1.13)` }
    ];
  };

  const cols = DATA.columns.map((col, index) => buildColumn(col, index));
  cols.forEach((c) => colsEl.appendChild(c.el));

  /* v3: posición de cada columna (vw). Cerrado: 0,20,40,60,80. Abierta i:
     pestañas de 5vw a la izquierda, la abierta mide 80vw, pestañas a la derecha.
     Sólo cambia translate3d → cero layout durante la animación. */
  const N = cols.length, TAB = 5, OPEN = 100 - TAB * (N - 1), CLOSED = 100 / N;
  function layout() {
    cols.forEach((c, k) => {
      const x = openIndex < 0 ? k * CLOSED : (k <= openIndex ? k * TAB : k * TAB + (OPEN - TAB));
      c.el.style.setProperty("--x", x + "vw");
    });
  }
  layout();
  docEl.style.setProperty("--pw", OPEN + "vw");
  docEl.style.setProperty("--tabw", TAB + "vw");
  docEl.style.setProperty("--closedw", CLOSED + "vw");
  let movingTimer = null;
  function markMoving(c) {
    document.body.classList.add("is-moving");
    if (c) c.el.classList.add("is-entering");
    clearTimeout(movingTimer);
    movingTimer = setTimeout(() => {
      document.body.classList.remove("is-moving");
      cols.forEach((x) => x.el.classList.remove("is-entering"));
    }, CFG.openMs + 100);
  }

  function focusX(pos) {
    const m = /^\s*(-?\d+(?:\.\d+)?)%/.exec(pos || "");
    if (m) return Math.max(0, Math.min(1, parseFloat(m[1]) / 100));
    if (/left/.test(pos || "")) return 0;
    if (/right/.test(pos || "")) return 1;
    return 0.5;
  }

  function makeLayer(src, position, index, keep) {
    const el = document.createElement("img");
    el.className = "shot";
    el.alt = "";
    el.decoding = "async";
    el.draggable = false;
    el.style.objectPosition = position || "center center";
    return { el, src, index, keep: !!keep, promise: null, kb: null, op: null, visible: false, z: 0 };
  }

  /* ---------- escena especial «unfold»: un gran iPhone Duo que se abre ----------
     Dos hojas (izquierda/derecha) con bisagra central, en perspectiva 3D.
     Todo es transform/opacity (WAAPI) y el nodo se crea una sola vez. */
  function makeUnfoldLayer(slide, index) {
    const el = document.createElement("div");
    el.className = "shot shot-fx";
    el.innerHTML = `
      <div class="duo-bg"></div>
      <div class="duo"><div class="duo-rig">
        <div class="duo-leaf duo-l"><div class="duo-screen"><img alt="" draggable="false"></div><i class="duo-shade"></i><div class="duo-gbox"><i class="duo-glint"></i></div></div>
        <div class="duo-leaf duo-r"><div class="duo-screen"><img alt="" draggable="false"></div><i class="duo-shade"></i><div class="duo-gbox"><i class="duo-glint"></i></div></div>
        <i class="duo-hinge"></i><i class="duo-beam"></i><i class="duo-flare"></i>
      </div></div>`;
    const q = (s) => el.querySelector(s);
    return {
      el, src: null, index, keep: false, promise: null, kb: null, op: null, visible: false, z: 0,
      fx: "unfold", srcs: [slide.srcL, slide.srcR],
      imgs: [q(".duo-l img"), q(".duo-r img")],
      parts: {
        duo: q(".duo"), rig: q(".duo-rig"), l: q(".duo-l"), r: q(".duo-r"),
        shL: q(".duo-l .duo-shade"), shR: q(".duo-r .duo-shade"),
        hinge: q(".duo-hinge"), beam: q(".duo-beam"), flare: q(".duo-flare"),
        gL: q(".duo-l .duo-glint"), gR: q(".duo-r .duo-glint")
      }
    };
  }

  /* Línea de tiempo (ms desde que la escena empieza a aparecer):
       0–2600  el aparato crece 0.80→1 · 350–2450 las hojas giran de ±82° a 0 (con rebote suave)
       300–2500  destello central + haz de luz · 1900–3150  brillo que cruza las pantallas
     Después queda abierto con una respiración lenta hasta que termina la diapositiva. */
  function startUnfold(layer) {
    if (layer.kb) { layer.kb.cancel(); layer.kb = null; }
    layer.el.classList.add("is-live");
    if (REDUCED) return;
    const P = layer.parts, anims = [];
    const A = (node, frames, opts) => { const a = node.animate(frames, Object.assign({ fill: "both", easing: "linear" }, opts)); anims.push(a); return a; };
    const EASE_OUT = "cubic-bezier(0.16, 0.84, 0.3, 1)";
    A(P.rig, [{ transform: "translate3d(0,0,0) scale(0.8)" }, { transform: "translate3d(0,0,0) scale(1)" }], { duration: 2600, easing: EASE_OUT });
    const leaf = (deg) => [
      { transform: `rotateY(${deg}deg)`, easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" },
      { transform: `rotateY(${-deg * 0.027}deg)`, offset: 0.82, easing: "ease-in-out" },
      { transform: "rotateY(0deg)" }
    ];
    A(P.l, leaf(82), { duration: 2100, delay: 350 });
    A(P.r, leaf(-82), { duration: 2100, delay: 350 });
    const shade = [{ opacity: 0.8 }, { opacity: 0.05, offset: 0.8 }, { opacity: 0 }];
    A(P.shL, shade, { duration: 2100, delay: 350 });
    A(P.shR, shade, { duration: 2100, delay: 350 });
    A(P.hinge, [{ opacity: 1 }, { opacity: 0.5 }], { duration: 1800, delay: 700 });
    A(P.flare, [
      { opacity: 0, transform: "translate3d(0,0,0) scale(0.25)" },
      { opacity: 0.95, transform: "translate3d(0,0,0) scale(0.9)", offset: 0.34 },
      { opacity: 0, transform: "translate3d(0,0,0) scale(1.7)" }
    ], { duration: 2200, delay: 300 });
    A(P.beam, [
      { opacity: 0, transform: "translate3d(0,0,0) scale(1, 0.25)" },
      { opacity: 1, transform: "translate3d(0,0,0) scale(1, 0.95)", offset: 0.25 },
      { opacity: 0, transform: "translate3d(0,0,0) scale(1, 1.1)" }
    ], { duration: 1900, delay: 300 });
    const glint = [{ transform: "translate3d(-130%,0,0) skewX(-18deg)" }, { transform: "translate3d(330%,0,0) skewX(-18deg)" }];
    A(P.gL, glint, { duration: 1300, delay: 1900, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
    A(P.gR, glint, { duration: 1300, delay: 2250, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
    A(P.duo, [{ transform: "translate3d(0,0,0) scale(1)" }, { transform: "translate3d(0,0,0) scale(1.035)" }],
      { duration: CFG.slideMs + CFG.fadeMs * 1.4 + 2000, easing: "ease-in-out" });
    layer.kb = {
      pause() { anims.forEach((a) => a.pause()); },
      play() { anims.forEach((a) => a.play()); },
      cancel() { anims.forEach((a) => a.cancel()); }
    };
  }

  function buildColumn(col, index) {
    const el = document.createElement("article");
    el.className = "col";
    el.dataset.id = col.id;
    el.dataset.index = String(index);
    el.style.setProperty("--n", String(index));
    el.style.setProperty("--accent", col.theme.accent);
    el.style.setProperty("--accent-2", col.theme.accent2);
    el.style.setProperty("--wash", col.theme.wash);
    el.style.setProperty("--fx", String(focusX(col.coverPosition)));
    el.style.zIndex = String(index + 1);
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", col.title);

    const media = document.createElement("div");
    media.className = "col-media";
    const cover = makeLayer(col.cover, col.coverPosition, index, true);
    // si la 1ª diapositiva usa la misma foto que la portada, comparten capa:
    // así al abrir la columna no hay "fantasma" de dos copias fundiéndose.
    const slideLayers = (col.slides || []).map((s, i) => {
      if (i === 0 && s.src === col.cover) { cover.shared = true; return cover; }
      if (s.fx === "unfold") return makeUnfoldLayer(s, i + 1);
      return makeLayer(s.src, s.position, i + 1, false);
    });
    media.append(cover.el, ...slideLayers.filter((l) => l !== cover).map((l) => l.el));

    const grade = div("col-grade");
    const gradeFx = div("col-grade-fx");     // sólo oscurece abajo (para escenas «unfold»)
    const edge = div("col-edge");

    const copy = div("col-copy");
    copy.innerHTML = `
      <div class="col-num">${col.num}</div>
      <h2 class="col-title">${col.title}</h2>
      <p class="col-sub">${col.subtitle || ""}</p>`;

    const tab = div("col-tab");
    tab.innerHTML = `<span class="t-num">${col.num}</span><span class="t-name">${col.tabTitle || col.title}</span>`;

    const slides = col.slides || [];
    const ui = div("expand-ui");
    ui.innerHTML = `
      <div class="hit hit-prev" aria-label="Anterior"></div>
      <div class="hit hit-next" aria-label="Siguiente"></div>
      <div class="lower">
        <div class="lower-main">
          ${slides.map((s) => `
            <div class="cap">
              <div class="lower-kicker">${s.kicker || ""}</div>
              <div class="lower-title">${s.title || ""}</div>
              <div class="lower-fact">${s.fact || ""}</div>
            </div>`).join("")}
        </div>
        <div class="lower-controls">
          <div class="pips">${slides.map(() => '<span class="pip"><i></i></span>').join("")}</div>
          <div class="ctrl-row">
            <button class="ctrl btn-prev" type="button" aria-label="Anterior">◄</button>
            <button class="ctrl btn-play" type="button">Pausa</button>
            <button class="ctrl btn-next" type="button" aria-label="Siguiente">►</button>
          </div>
        </div>
      </div>`;

    el.append(media, grade, gradeFx, edge, copy, tab, ui);

    const c = {
      el, col, index, media,
      layers: { cover, slides: slideLayers },
      all: [cover, ...slideLayers],
      cur: null, token: 0, z: 1, nextLayer: null,
      caps: [...ui.querySelectorAll(".cap")],
      pips: [...ui.querySelectorAll(".pip")],
      pipFills: [...ui.querySelectorAll(".pip > i")],
      btnPlay: ui.querySelector(".btn-play"),
      clock: null
    };

    el.addEventListener("click", () => {
      if (swiped) return;
      if (openIndex !== index) openColumn(index);
    });
    ui.querySelector(".hit-prev").addEventListener("click", (e) => { e.stopPropagation(); if (!swiped) prev(); });
    ui.querySelector(".hit-next").addEventListener("click", (e) => { e.stopPropagation(); if (!swiped) next(); });
    ui.querySelector(".btn-prev").addEventListener("click", (e) => { e.stopPropagation(); prev(); });
    ui.querySelector(".btn-next").addEventListener("click", (e) => { e.stopPropagation(); next(); });
    c.btnPlay.addEventListener("click", (e) => { e.stopPropagation(); togglePause(); });

    bindSwipe(el, index);
    return c;
  }

  function div(cls) { const d = document.createElement("div"); d.className = cls; return d; }

  function bindSwipe(el, index) {
    let x0 = 0, y0 = 0, tracking = false;
    el.addEventListener("pointerdown", (e) => {
      if (openIndex !== index) return;
      tracking = true; x0 = e.clientX; y0 = e.clientY;
    });
    el.addEventListener("pointerup", (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        swiped = true; setTimeout(() => { swiped = false; }, 350);
        if (dx < 0) next(); else prev();
      }
    });
    el.addEventListener("pointercancel", () => { tracking = false; });
  }

  /* ---------- capas de foto ---------- */
  function ensure(layer) {
    if (layer.fx && !layer.promise) {
      layer.promise = Promise.all(layer.imgs.map((im, i) => {
        im.src = layer.srcs[i];
        return typeof im.decode === "function" ? im.decode().catch(() => {}) : Promise.resolve();
      }));
    }
    if (!layer.promise) {
      layer.el.src = layer.src;
      layer.promise = (typeof layer.el.decode === "function"
        ? layer.el.decode()
        : new Promise((r) => { if (layer.el.complete) r(); else { layer.el.onload = r; layer.el.onerror = r; } }))
        .catch(() => {});
    }
    return layer.promise;
  }

  function startKB(layer, idle) {
    if (layer.fx) return startUnfold(layer);
    if (layer.kb) { layer.kb.cancel(); layer.kb = null; }
    layer.el.classList.add("is-live");
    if (REDUCED) return;
    if (idle) {
      layer.kb = layer.el.animate(idleFrames(layer.index), {
        duration: CFG.idleKenBurnsMs, direction: "alternate", iterations: Infinity,
        easing: "ease-in-out", fill: "both"
      });
    } else {
      layer.kb = layer.el.animate(kbFrames(layer.index), {
        duration: CFG.slideMs + CFG.fadeMs * 1.4 + CFG.firstSlideDelayMs,
        easing: "linear", fill: "both"
      });
    }
  }

  function hideLayer(c, layer) {
    if (!layer.visible) return;
    layer.visible = false;
    if (layer.op) { layer.op.cancel(); layer.op = null; }
    if (layer.kb) { layer.kb.cancel(); layer.kb = null; }
    const s = layer.el.style;
    s.visibility = "hidden";
    s.opacity = "0";
    layer.el.classList.remove("is-live");
    // libera la decodificación de fotos que no se van a usar pronto (memoria en iPad)
    if (!layer.keep && layer !== c.nextLayer && layer !== c.cur) {
      if (layer.fx) layer.imgs.forEach((im) => im.removeAttribute("src"));
      else layer.el.removeAttribute("src");
      layer.promise = null;
    }
  }

  async function showLayer(c, layer, opts) {
    const o = Object.assign({ fade: CFG.fadeMs, idle: false }, opts || {});
    if (c.cur === layer) return;
    const token = ++c.token;
    await ensure(layer);
    if (token !== c.token) return;
    c.cur = layer;
    c.z += 1;
    layer.z = c.z;
    const el = layer.el;
    el.style.zIndex = String(c.z);
    if (!layer.visible) startKB(layer, o.idle || layer.shared);
    layer.visible = true;
    el.style.visibility = "visible";
    if (layer.op) layer.op.cancel();
    el.style.opacity = "0";
    const a = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: o.fade, easing: EASE_IO, fill: "both" });
    layer.op = a;
    if (paused && openIndex === c.index) { /* el fade siempre corre; sólo el KB se pausa */ }
    a.onfinish = () => {
      el.style.opacity = "1";
      layer.op = null;
      a.cancel();
      // la saliente (y cualquier capa por debajo) ya no se ve: ocultar
      c.all.forEach((l) => { if (l !== layer && l.visible && l.z < layer.z) hideLayer(c, l); });
    };
    if (paused && openIndex === c.index && layer.kb) layer.kb.pause();
  }

  /* ---------- reloj de diapositiva (barra de progreso) ---------- */
  function stopClock(c) {
    if (c.clock) { c.clock.onfinish = null; c.clock.cancel(); c.clock = null; }
  }
  function startClock(c, delay) {
    stopClock(c);
    if (CFG.autoplay === false) return;
    const fill = c.pipFills[slideIndex];
    if (!fill) return;
    const a = fill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
      duration: CFG.slideMs, delay: delay || 0, easing: "linear", fill: "both"
    });
    c.clock = a;
    a.onfinish = () => { if (openIndex === c.index) go(slideIndex + 1); };
    if (paused) a.pause();
  }

  /* ---------- navegación ---------- */
  function openColumn(index) {
    if (openIndex === index) return;
    const prevIndex = openIndex;
    if (prevIndex >= 0) settle(cols[prevIndex]);
    openIndex = index;
    slideIndex = 0;
    paused = false;
    document.body.classList.add("is-open", "has-opened");
    document.body.classList.remove("is-paused");
    colsEl.dataset.open = String(index);
    cols.forEach((c, i) => {
      c.el.classList.toggle("is-active", i === index);
      c.el.classList.toggle("is-tab", i !== index);
      // las pestañas (5vw) no necesitan Ken Burns: se pausa (sin salto al reanudar)
      if (i !== index && c.cur && c.cur.kb) c.cur.kb.pause();
      if (i === index && c.cur && c.cur.kb) c.cur.kb.play();
    });
    layout();
    markMoving(cols[index]);
    hideHint();
    go(0, true);
  }

  function settle(c) {          // la columna deja de estar activa → vuelve a su portada
    stopClock(c);
    resetPips(c);
    c.nextLayer = null;
    c.el.classList.remove("is-fx");
    showLayer(c, c.layers.cover, { fade: 700, idle: true });
  }

  function closeColumns() {
    if (openIndex < 0) return;
    const c = cols[openIndex];
    settle(c);
    openIndex = -1;
    slideIndex = 0;
    paused = false;
    document.body.classList.remove("is-open", "is-paused");
    delete colsEl.dataset.open;
    cols.forEach((x) => {
      x.el.classList.remove("is-active", "is-tab");
      if (x !== c && x.cur && x.cur.kb && !paused) x.cur.kb.play();
    });
    layout();
    markMoving(null);
    c.btnPlay.textContent = "Pausa";
  }

  function go(n, first) {
    const c = cols[openIndex];
    if (!c) return;
    const slides = c.col.slides || [];
    if (!slides.length) return;
    slideIndex = (n + slides.length) % slides.length;
    c.caps.forEach((el, i) => {
      const on = i === slideIndex;
      if (!on && el.classList.contains("is-on")) el.classList.add("is-out");   // sale hacia arriba
      if (on) el.classList.remove("is-out");
      el.classList.toggle("is-on", on);
    });
    c.pips.forEach((p, i) => {
      p.classList.toggle("is-done", i < slideIndex);
      p.classList.toggle("is-active", i === slideIndex);
    });
    c.el.classList.toggle("is-fx", !!slides[slideIndex].fx);
    const layer = c.layers.slides[slideIndex];
    c.nextLayer = c.layers.slides[(slideIndex + 1) % slides.length];
    showLayer(c, layer, { fade: first ? Math.min(CFG.fadeMs, 1000) : (slides[slideIndex].fadeMs || CFG.fadeMs) });
    startClock(c, first ? CFG.firstSlideDelayMs : 0);
    ensure(c.nextLayer);                 // pre-decodifica la siguiente
    c.btnPlay.textContent = paused ? "Play" : "Pausa";
  }

  function resetPips(c) {
    c.pips.forEach((p) => p.classList.remove("is-done", "is-active"));
    c.caps.forEach((el) => { if (el.classList.contains("is-on")) el.classList.add("is-out"); el.classList.remove("is-on"); });
  }

  function next() { if (openIndex >= 0) go(slideIndex + 1); }
  function prev() { if (openIndex >= 0) go(slideIndex - 1); }

  function togglePause() {
    if (openIndex < 0) return;
    paused = !paused;
    const c = cols[openIndex];
    document.body.classList.toggle("is-paused", paused);
    c.btnPlay.textContent = paused ? "Play" : "Pausa";
    if (c.clock) { paused ? c.clock.pause() : c.clock.play(); }
    c.all.forEach((l) => { if (l.kb && l.visible) { paused ? l.kb.pause() : l.kb.play(); } });
  }

  function hideHint() {
    if (hint) { hint.classList.add("is-gone"); if (hintTimer) clearTimeout(hintTimer); }
  }

  btnBack.addEventListener("click", (e) => { e.stopPropagation(); closeColumns(); });
  btnFull.addEventListener("click", (e) => {
    e.stopPropagation();
    const d = document;
    if (!d.fullscreenElement && !d.webkitFullscreenElement) {
      const el = docEl;
      (el.requestFullscreen || el.webkitRequestFullscreen || function () {}).call(el);
    } else {
      (d.exitFullscreen || d.webkitExitFullscreen || function () {}).call(d);
    }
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
    else { const num = parseInt(e.key, 10); if (num >= 1 && num <= cols.length) openColumn(num - 1); }
  });

  // oculta el cursor en TV tras unos segundos sin mover el mouse
  let idleTimer = null;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    document.body.classList.remove("is-idle");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => document.body.classList.add("is-idle"), 3500);
  });

  hintTimer = setTimeout(hideHint, 8000);

  /* ---------- arranque: decodificar portadas y entrar ---------- */
  function boot() {
    const covers = cols.map((c) => c.layers.cover);
    const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
    const fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    Promise.all([withTimeout(Promise.all(covers.map(ensure)), 5000), withTimeout(fontsReady, 2500)]).then(() => {
      cols.forEach((c) => {
        const l = c.layers.cover;
        c.cur = l; l.visible = true; l.z = c.z;
        l.el.style.visibility = "visible"; l.el.style.opacity = "1"; l.el.style.zIndex = String(c.z);
        startKB(l, true);
      });
      document.body.classList.add("is-ready");
      // calienta el caché de las demás fotos sin decodificarlas (evita picos de memoria)
      let i = 0;
      const warm = [];
      DATA.columns.forEach((col) => (col.slides || []).forEach((s) => { [s.src, s.srcL, s.srcR].forEach((u) => { if (u && !/^data:/.test(u)) warm.push(u); }); }));
      (function step() {
        if (i >= warm.length) return;
        const im = new Image(); im.decoding = "async"; im.src = warm[i++];
        setTimeout(step, 250);
      })();
    });
  }
  boot();

  // Debug / pruebas: window.__milenio
  window.__milenio = { cols, get openIndex() { return openIndex; }, openColumn, closeColumns, next, prev, togglePause, CFG };
})();

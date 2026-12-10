/* RHMS effects layer — purely visual, never touches Supabase or app.js state */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* boot sequence */
  const boot = document.createElement("div");
  boot.id = "boot"; boot.innerHTML = "<div><b>RHMS</b><i></i></div>";
  document.body.prepend(boot);
  setTimeout(() => { boot.classList.add("done"); setTimeout(() => boot.remove(), 1200); }, calm ? 100 : 1500);

  /* logo fallback when assets/rhms-logo.png is missing */
  $$(".brand-logo-img").forEach(img => {
    const swap = () => { const m = document.createElement("div"); m.className = "brand-mark"; m.textContent = "R"; img.replaceWith(m); };
    img.complete && !img.naturalWidth ? swap() : img.addEventListener("error", swap, { once: true });
  });

  /* cursor spotlight, card glow, tilt, magnetic buttons */
  const glow = ".panel,.stat-card,.module-card,.gallery-card", tilt = ".stat-card,.module-card";
  addEventListener("pointermove", e => {
    document.body.style.setProperty("--mx", e.clientX + "px");
    document.body.style.setProperty("--my", e.clientY + "px");
    if (calm) return;
    const g = e.target.closest?.(glow);
    if (g) {
      const r = g.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      g.style.setProperty("--x", x + "px"); g.style.setProperty("--y", y + "px");
      if (g.matches(tilt)) {
        g.style.setProperty("--ry", ((x / r.width - .5) * 8).toFixed(2) + "deg");
        g.style.setProperty("--rx", ((.5 - y / r.height) * 8).toFixed(2) + "deg");
      }
    }
    const b = e.target.closest?.(".primary-btn");
    if (b) {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
    }
  }, { passive: true });
  addEventListener("pointerout", e => {
    const t = e.target.closest?.(tilt + ",.primary-btn");
    if (t) { t.style.removeProperty("--rx"); t.style.removeProperty("--ry"); if (t.matches(".primary-btn")) t.style.transform = ""; }
  });

  /* count-up on every stat number app.js writes */
  const ids = ["totalReports", "pendingReports", "verifiedReports", "activeLeaks", "mdNormalCount", "mdBreakerCount", "mdPotholeCount", "mdRoughCount", "mdStationaryCount"];
  ids.forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    let shown = 0, busy = false;
    new MutationObserver(() => {
      if (busy) return;
      const t = el.textContent.trim(); if (!/^\d+$/.test(t)) return;
      const to = +t; if (to === shown || calm) { shown = to; return; }
      const from = shown, t0 = performance.now(); busy = true;
      const step = now => {
        const k = Math.min((now - t0) / 900, 1), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 4)));
        el.textContent = v;
        if (k < 1) requestAnimationFrame(step); else { shown = to; setTimeout(() => (busy = false), 0); }
      };
      el.textContent = from; requestAnimationFrame(step);
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* live clock + scroll progress in the top bar */
  const date = document.getElementById("currentDate");
  const base = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  setInterval(() => { if (date) date.textContent = base + " · " + new Date().toLocaleTimeString("en-IN"); }, 1000);
  addEventListener("scroll", () => {
    const h = document.documentElement; $(".topbar")?.style.setProperty("--prog", (h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight) * 100) + "%");
  }, { passive: true });
  /* new page = start at the top */
  $$(".nav-button,[data-jump]").forEach(b => b.addEventListener("click", () => scrollTo({ top: 0 })));

  /* command palette: Ctrl/Cmd + K */
  const pages = $$(".nav-button").map(b => ({ label: b.dataset.tooltip || b.textContent.trim(), icon: b.querySelector(".nav-icon")?.textContent, run: () => b.click() }));
  pages.push({ label: "Report a new problem", icon: "＋", run: () => $('.nav-button[data-page="report"]')?.click() });
  const pal = document.createElement("div"); pal.id = "pal";
  pal.innerHTML = '<div class="box"><input placeholder="Jump to a page…" aria-label="Command palette"><ul></ul></div>';
  document.body.append(pal);
  const input = pal.querySelector("input"), list = pal.querySelector("ul"); let sel = 0, shownItems = pages;
  const draw = () => {
    shownItems = pages.filter(p => p.label.toLowerCase().includes(input.value.toLowerCase())); sel = Math.min(sel, Math.max(0, shownItems.length - 1));
    list.innerHTML = shownItems.map((p, i) => `<li class="${i === sel ? "sel" : ""}" data-i="${i}"><span>${p.icon || ""}</span>${p.label}</li>`).join("") || "<li>No match. Try “map” or “pipes”.</li>";
  };
  const open = v => { pal.classList.toggle("open", v); if (v) { input.value = ""; sel = 0; draw(); input.focus(); } };
  const go = i => { shownItems[i]?.run(); open(false); };
  input.addEventListener("input", () => { sel = 0; draw(); });
  list.addEventListener("click", e => { const li = e.target.closest("li[data-i]"); if (li) go(+li.dataset.i); });
  pal.addEventListener("click", e => { if (e.target === pal) open(false); });
  addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(!pal.classList.contains("open")); }
    else if (pal.classList.contains("open")) {
      if (e.key === "Escape") open(false);
      if (e.key === "ArrowDown") { sel = (sel + 1) % shownItems.length; draw(); e.preventDefault(); }
      if (e.key === "ArrowUp") { sel = (sel - 1 + shownItems.length) % shownItems.length; draw(); e.preventDefault(); }
      if (e.key === "Enter") go(sel);
    } else if (e.key === "Escape") $("#lightbox")?.classList.remove("open");
  });
  const hint = document.createElement("button");
  hint.className = "kbd"; hint.type = "button"; hint.textContent = "Search  Ctrl K"; hint.onclick = () => open(true);
  $(".topbar-right")?.prepend(hint);
})();

/* ==========================================================
   Kompleksitas Komputasi — skrip interaktif (vanilla JS)
   ========================================================== */
(() => {
"use strict";
const $ = (id) => document.getElementById(id);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const col = (c) => (c.startsWith("--") ? css(c) : c);
const fmt = (x) => Number(x).toLocaleString("id-ID");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const redrawers = [];
const onRedraw = (f) => { redrawers.push(f); };
const redrawAll = () => redrawers.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
const cfg = (typeof SITE_CONFIG !== "undefined" && SITE_CONFIG) || window.SITE_CONFIG || {};

function fitCanvas(c) {
  if (!c._h) c._h = +c.getAttribute("height") || 300;
  const dpr = window.devicePixelRatio || 1;
  const w = c.clientWidth || c.parentElement.clientWidth;
  c.width = Math.round(w * dpr); c.height = Math.round(c._h * dpr);
  c.style.height = c._h + "px";
  const ctx = c.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h: c._h };
}
function svgEl(tag, attrs = {}, parent) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function sup(n) { const m = "⁰¹²³⁴⁵⁶⁷⁸⁹"; return String(n).split("").map((d) => (d === "-" ? "⁻" : m[+d])).join(""); }
function sci(log10v, digits = 1) {
  const e = Math.floor(log10v); const m = Math.pow(10, log10v - e);
  return `${m.toFixed(digits).replace(".", ",")} × 10${sup(e)}`;
}

/* ---------------- identitas ---------------- */
function initIdentity() {
  if (cfg.mataKuliah) $("courseLine").textContent = cfg.mataKuliah;
  const parts = [cfg.nama, cfg.nim].filter(Boolean).join(" · ");
  $("authorLine").innerHTML = parts ? `Disusun oleh <b>${parts}</b>${cfg.prodi ? "<br>" + cfg.prodi : ""}` : "";
  $("footerInfo").innerHTML = `${cfg.mataKuliah || ""}${cfg.dosen ? " · Dosen: " + cfg.dosen : ""}<br>© ${cfg.tahun || new Date().getFullYear()} ${cfg.nama || ""}${cfg.nim ? " (" + cfg.nim + ")" : ""}${cfg.prodi ? " — " + cfg.prodi : ""}`;
}

/* ---------------- navigasi, tema, progress ---------------- */
function initNav() {
  const menu = $("menu");
  $("burger").onclick = () => menu.classList.toggle("open");
  menu.querySelectorAll("a").forEach((a) => (a.onclick = () => menu.classList.remove("open")));
  const prog = $("progress"), top = $("toTop");
  const onScroll = () => {
    const h = document.documentElement;
    prog.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 + "%";
    top.classList.toggle("show", h.scrollTop > 600);
  };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  top.onclick = () => window.scrollTo({ top: 0 });
  const links = [...menu.querySelectorAll("a")];
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));
  // tema
  let saved = null; try { saved = localStorage.getItem("tema"); } catch (e) {}
  if (saved) document.documentElement.dataset.theme = saved;
  $("themeBtn").onclick = () => {
    const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("tema", t); } catch (e) {}
    redrawAll();
  };
  // animasi muncul
  const ro = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); ro.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll(".section h2, .section .card, .apps .app").forEach((el) => { el.classList.add("reveal"); ro.observe(el); });
  let t; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(redrawAll, 150); });
}

/* ---------------- hero canvas ---------------- */
function initHero() {
  const c = $("heroCanvas"); const t0 = performance.now();
  const curves = [["--p", (x) => x], ["--np", (x) => x * x], ["--npc", (x) => (Math.pow(2, 8 * x) - 1) / 255], ["--nph", (x) => Math.pow(x, 0.5)]];
  function draw() {
    c._h = c.parentElement.clientHeight;
    const { ctx, w, h } = fitCanvas(c);
    const p = Math.min(1, (performance.now() - t0) / 2600);
    ctx.clearRect(0, 0, w, h);
    curves.forEach(([cv, f], i) => {
      ctx.strokeStyle = col(cv); ctx.globalAlpha = 0.35; ctx.lineWidth = 3; ctx.beginPath();
      const n = Math.floor(200 * Math.min(1, p * 1.2 - i * 0.05));
      for (let k = 0; k <= n; k++) { const x = k / 200; const px = w * 0.08 + x * w * 0.88, py = h * 0.92 - f(x) * h * 0.78; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    if (p < 1) requestAnimationFrame(draw);
  }
  draw(); onRedraw(draw);
}

/* ---------------- video ---------------- */
function ytId(url) {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : (/^[A-Za-z0-9_-]{11}$/.test(url.trim()) ? url.trim() : null);
}
function initVideo() {
  const box = $("player"); const id = ytId(cfg.youtubeUrl); let mode = null;
  if (id) {
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="Video Kompleksitas Komputasi" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    mode = "yt";
  } else if (cfg.localVideo) {
    box.innerHTML = `<video controls preload="metadata" src="${cfg.localVideo}"></video>`; mode = "local";
  } else {
    box.innerHTML = `<div class="placeholder"><div><div style="font-size:3rem">🎬</div><h3>Video belum dipasang</h3><p>Buka <code>js/config.js</code> lalu isi <code>youtubeUrl</code> dengan link YouTube Anda.</p></div></div>`;
  }
  const list = $("chapterList");
  (cfg.chapters || []).forEach((ch) => {
    const li = document.createElement("li");
    const mm = `${Math.floor(ch.t / 60)}:${String(ch.t % 60).padStart(2, "0")}`;
    li.innerHTML = `<button><span>${mm}</span>${ch.label}</button>`;
    li.querySelector("button").onclick = () => {
      if (mode === "yt") box.querySelector("iframe").src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1&start=${ch.t}`;
      else if (mode === "local") { const v = box.querySelector("video"); v.currentTime = ch.t; v.play(); }
      box.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    list.appendChild(li);
  });
}

/* ---------------- definisi: meter sumber daya ---------------- */
function initResource() {
  const s = $("resSlider");
  const up = () => {
    const n = +s.value; $("resN").textContent = n;
    $("resTime").style.width = (n * n) / 100 + "%"; $("resSpace").style.width = n + "%";
    $("resTimeV").textContent = fmt(n * n); $("resSpaceV").textContent = fmt(n);
  };
  s.oninput = up; up();
}

/* ---------------- simulasi pencarian ---------------- */
function initSearch() {
  let arr = [], running = false;
  const box = $("srArray");
  function gen() {
    const n = Math.max(4, Math.min(32, +$("srSize").value || 12));
    const pool = Array.from({ length: 99 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    arr = pool.slice(0, n);
    if ($("srAlgo").value === "binary") arr.sort((a, b) => a - b);
    $("srTarget").value = arr[Math.floor(Math.random() * n)];
    render(); $("srStatus").innerHTML = "Pilih angka lalu tekan <b>Jalankan</b>.";
  }
  function render(cls = {}) {
    box.innerHTML = arr.map((v, i) => `<div class="${cls[i] || ""}">${v}<small>${i + 1}</small></div>`).join("");
  }
  async function run() {
    if (running) return; running = true;
    const t = +$("srTarget").value, n = arr.length, cls = {};
    const delay = Math.max(110, 2400 / n);
    let steps = 0, found = -1;
    if ($("srAlgo").value === "linear") {
      for (let i = 0; i < n; i++) {
        steps++; cls[i] = "cur"; render(cls);
        $("srStatus").innerHTML = `Langkah <b>${steps}</b>: bandingkan ${arr[i]} dengan ${t}`;
        await sleep(delay);
        if (arr[i] === t) { found = i; cls[i] = "found"; break; }
        cls[i] = "seen";
      }
      render(cls);
      const msg = found >= 0 ? `Ditemukan di posisi ${found + 1} setelah <b>${steps}</b> langkah.` : `Tidak ditemukan setelah <b>${steps}</b> langkah.`;
      $("srStatus").innerHTML = `${msg} Kasus terburuk pencarian linear = n = <b>${n}</b> langkah → <b>O(n)</b>.`;
    } else {
      let lo = 0, hi = n - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1; steps++;
        for (let i = 0; i < n; i++) cls[i] = i < lo || i > hi ? "out" : "";
        cls[mid] = "cur"; render(cls);
        $("srStatus").innerHTML = `Langkah <b>${steps}</b>: tengah = ${arr[mid]} (rentang ${lo + 1}–${hi + 1})`;
        await sleep(Math.max(500, delay));
        if (arr[mid] === t) { found = mid; cls[mid] = "found"; break; }
        if (arr[mid] < t) lo = mid + 1; else hi = mid - 1;
      }
      if (found < 0) for (let i = 0; i < n; i++) cls[i] = "out";
      render(cls);
      const worst = Math.floor(Math.log2(n)) + 1;
      const msg = found >= 0 ? `Ditemukan setelah <b>${steps}</b> langkah.` : `Tidak ditemukan setelah <b>${steps}</b> langkah.`;
      $("srStatus").innerHTML = `${msg} Kasus terburuk = ⌊log₂ ${n}⌋ + 1 = <b>${worst}</b> langkah → <b>O(log n)</b>. Bandingkan dengan linear: ${n} langkah.`;
    }
    running = false;
  }
  $("srRun").onclick = run;
  $("srShuffle").onclick = () => !running && gen();
  $("srAlgo").onchange = () => !running && gen();
  $("srSize").onchange = () => !running && gen();
  $("srWorst").onclick = () => {
    if (running) return;
    $("srTarget").value = $("srAlgo").value === "linear" ? arr[arr.length - 1] : Math.max(...arr) + 1;
    run();
  };
  gen();
}

/* ---------------- grafik pertumbuhan & kalkulator ---------------- */
const lnGamma = (z) => { const g = 7, C = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  z -= 1; let x = C[0]; for (let i = 1; i < g + 2; i++) x += C[i] / (z + i); const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x); };
const lgFact = (n) => lnGamma(n + 1) / Math.LN10;
const FUNCS = [
  { lab: "O(1)", c: "--p", f: () => 1, lg: () => 0 },
  { lab: "O(log n)", c: "#2dd4bf", f: (n) => Math.log2(n), lg: (n) => Math.log10(Math.max(Math.log2(n), 1)) },
  { lab: "O(n)", c: "#a3e635", f: (n) => n, lg: (n) => Math.log10(n) },
  { lab: "O(n log n)", c: "--y", f: (n) => n * Math.log2(n), lg: (n) => Math.log10(Math.max(n * Math.log2(n), 1)) },
  { lab: "O(n²)", c: "--nph", f: (n) => n * n, lg: (n) => 2 * Math.log10(n) },
  { lab: "O(n³)", c: "#f472b6", f: (n) => n ** 3, lg: (n) => 3 * Math.log10(n) },
  { lab: "O(2ⁿ)", c: "--red", f: (n) => 2 ** n, lg: (n) => n * Math.log10(2) },
  { lab: "O(n!)", c: "--npc", f: (n) => Math.exp(lgFact(n) * Math.LN10), lg: (n) => lgFact(n) },
];
function initGrowth() {
  const c = $("growthCanvas"); const on = FUNCS.map(() => true);
  const leg = $("gLegend");
  FUNCS.forEach((F, i) => {
    const l = document.createElement("label");
    l.innerHTML = `<input type="checkbox" checked><i></i>${F.lab}`;
    l.onclick = (e) => { e.preventDefault(); on[i] = !on[i]; l.classList.toggle("off", !on[i]); draw(); };
    leg.appendChild(l);
  });
  function draw() {
    leg.querySelectorAll("i").forEach((el, i) => (el.style.background = col(FUNCS[i].c)));
    const { ctx, w, h } = fitCanvas(c);
    const N = +$("gSlider").value; $("gN").textContent = N;
    const log = $("gLog").checked;
    const L = 56, R = 96, T = 18, B = 40, pw = w - L - R, ph = h - T - B;
    ctx.clearRect(0, 0, w, h);
    let ymax = log ? Math.max(1, ...FUNCS.map((F, i) => (on[i] ? F.lg(N) : 0))) : N * N * 1.15;
    ctx.font = "12px Inter"; ctx.fillStyle = css("--muted"); ctx.strokeStyle = css("--line"); ctx.lineWidth = 1;
    for (let k = 0; k <= 5; k++) {
      const y = T + ph - (k / 5) * ph; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke();
      const v = (k / 5) * ymax;
      ctx.textAlign = "right"; ctx.fillText(log ? "10" + sup(Math.round(v)) : fmt(Math.round(v)), L - 6, y + 4);
    }
    for (let k = 0; k <= 5; k++) { const x = L + (k / 5) * pw; ctx.textAlign = "center"; ctx.fillText(Math.round(1 + (k / 5) * (N - 1)), x, T + ph + 18); }
    ctx.fillText("n (ukuran input)", L + pw / 2, h - 4);
    ctx.save(); ctx.translate(14, T + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(log ? "langkah (log)" : "jumlah langkah", 0, 0); ctx.restore();
    const labels = [];
    FUNCS.forEach((F, i) => {
      if (!on[i]) return;
      ctx.save(); ctx.beginPath(); ctx.rect(L, T - 2, pw + 2, ph + 4); ctx.clip();
      ctx.strokeStyle = col(F.c); ctx.lineWidth = 3; ctx.beginPath();
      let last = null, exited = null;
      for (let k = 0; k <= 300; k++) {
        const n = 1 + ((N - 1) * k) / 300;
        const v = log ? F.lg(n) : F.f(n);
        const x = L + ((n - 1) / (N - 1)) * pw, y = T + ph - (v / ymax) * ph;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        if (y < T && !exited) exited = [x, T];
        last = [x, y];
      }
      ctx.stroke(); ctx.restore();
      const p = exited || last; labels.push({ x: exited ? p[0] : L + pw + 6, y: Math.max(T + 10, Math.min(T + ph, p[1])), t: F.lab, c: col(F.c), top: !!exited });
    });
    labels.sort((a, b) => a.y - b.y);
    const side = labels.filter((l) => !l.top);
    for (let i = 1; i < side.length; i++) if (side[i].y - side[i - 1].y < 15) side[i].y = side[i - 1].y + 15;
    ctx.font = "600 12px Inter";
    labels.forEach((l) => { ctx.fillStyle = l.c; ctx.textAlign = l.top ? "center" : "left"; ctx.fillText(l.t, l.x, l.top ? l.y + 14 : l.y + 4); });
  }
  $("gSlider").oninput = draw; $("gLog").onchange = draw;
  draw(); onRedraw(draw);
}
function humanTime(lgSec) {
  if (lgSec < -6) return ["< 1 mikrodetik", "ok"];
  const s = Math.pow(10, lgSec);
  if (s < 1e-3) return [(s * 1e6).toFixed(1).replace(".", ",") + " mikrodetik", "ok"];
  if (s < 1) return [(s * 1e3).toFixed(1).replace(".", ",") + " milidetik", "ok"];
  if (s < 60) return [s.toFixed(1).replace(".", ",") + " detik", "warn"];
  if (s < 3600) return [(s / 60).toFixed(1).replace(".", ",") + " menit", "warn"];
  if (s < 86400) return [(s / 3600).toFixed(1).replace(".", ",") + " jam", "warn"];
  const lgY = lgSec - Math.log10(31557600);
  if (lgY < 0) return [(s / 86400).toFixed(1).replace(".", ",") + " hari", "bad"];
  if (lgY < 6) return [fmt(Math.round(Math.pow(10, lgY))) + " tahun", "bad"];
  const uni = lgY > Math.log10(1.38e10) ? " 🌌 > umur alam semesta" : "";
  return [sci(lgY) + " tahun" + uni, "bad"];
}
function initCalc() {
  const draw = () => {
    const n = Math.max(1, Math.min(1e6, Math.floor(+$("cN").value || 1)));
    const sp = Math.log10(+$("cSpeed").value);
    let html = "<tr><th>Kompleksitas</th><th>Jumlah langkah</th><th>Perkiraan waktu</th></tr>";
    FUNCS.forEach((F) => {
      const lg = F.lg(n);
      const ops = lg < 15 ? fmt(Math.round(F.f(n))) : "≈ " + sci(lg);
      const [t, cls] = humanTime(lg - sp);
      html += `<tr><td><b style="color:${col(F.c)}">${F.lab}</b></td><td class="mono">${ops}</td><td><span class="badge ${cls}">${t}</span></td></tr>`;
    });
    $("calcTable").innerHTML = html;
  };
  $("cN").oninput = draw; $("cSpeed").onchange = draw; draw(); onRedraw(draw);
}

/* ---------------- hierarki Chomsky ---------------- */
const CHOMSKY = {
  3: ["Tipe 3 · Bahasa Reguler", "--p", "Mesin: <b>DFA / NFA</b> (ekspresi reguler).", "Contoh: <span class='m'>(01)*</span>, validasi format email/NIM.", "Uji keanggotaan: <b>O(n)</b> waktu, <b>O(1)</b> memori — sangat efisien, cukup membaca input sekali."],
  2: ["Tipe 2 · Bahasa Bebas Konteks", "--npc", "Mesin: <b>Pushdown Automata (PDA)</b> = automata + stack.", "Contoh: <span class='m'>0ⁿ1ⁿ</span>, tanda kurung seimbang, sintaks bahasa pemrograman.", "Uji keanggotaan: <b>O(n³)</b> dengan CYK (∈ P). Parser LL/LR untuk grammar deterministik: O(n)."],
  1: ["Tipe 1 · Context-Sensitive", "--y", "Mesin: <b>Linear Bounded Automata (LBA)</b>.", "Contoh: <span class='m'>aⁿbⁿcⁿ</span>.", "Uji keanggotaan decidable, tetapi secara umum <b>PSPACE-complete</b> — diyakini jauh lebih sulit dari P."],
  0: ["Tipe 0 · Recursively Enumerable", "--nph", "Mesin: <b>Mesin Turing</b>.", "Contoh: bahasa Halting Problem.", "Keanggotaan secara umum <b>undecidable</b>. Kelas bahasa <i>decidable</i> (rekursif) berada di antara Tipe 1 dan Tipe 0 — di sinilah kelas <b>P</b> dan <b>NP</b> didefinisikan."],
};
function initChomsky() {
  const info = $("chomskyInfo");
  const show = (k) => {
    document.querySelectorAll(".chomsky .lvl").forEach((el) => el.classList.toggle("sel", el.dataset.k == k));
    const [t, c, a, b, d] = CHOMSKY[k];
    info.innerHTML = `<h4 style="color:${col(c)}">${t}</h4><p>${a}</p><p>${b}</p><p>${d}</p>`;
  };
  document.querySelectorAll(".chomsky .lvl").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); show(el.dataset.k); }));
  show(2);
}

/* ---------------- DFA ---------------- */
function initDFA() {
  const svg = $("dfaSvg"); let cur = "q0", busy = false;
  function draw() {
    svg.innerHTML = "";
    const defs = svgEl("defs", {}, svg);
    const mk = svgEl("marker", { id: "ah", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    svgEl("path", { d: "M0,0 L10,5 L0,10 z", style: `fill:${css("--muted")}` }, mk);
    const st = `stroke:${css("--muted")};stroke-width:2;fill:none`;
    const tx = (x, y, s, c = css("--txt")) => { const t = svgEl("text", { x, y, "text-anchor": "middle", style: `fill:${c};font:600 15px "JetBrains Mono",monospace` }, svg); t.textContent = s; };
    svgEl("path", { d: "M20,95 L83,95", style: st, "marker-end": "url(#ah)" }, svg);
    svgEl("path", { d: "M135,72 Q210,20 285,72", style: st, "marker-end": "url(#ah)" }, svg); tx(210, 38, "1");
    svgEl("path", { d: "M285,118 Q210,170 135,118", style: st, "marker-end": "url(#ah)" }, svg); tx(210, 162, "1");
    svgEl("path", { d: "M100,68 C80,15 140,15 120,68", style: st, "marker-end": "url(#ah)" }, svg); tx(110, 22, "0");
    svgEl("path", { d: "M300,68 C280,15 340,15 320,68", style: st, "marker-end": "url(#ah)" }, svg); tx(310, 22, "0");
    [["q0", 110], ["q1", 310]].forEach(([q, x]) => {
      const active = q === cur;
      svgEl("circle", { cx: x, cy: 95, r: 26, style: `fill:${active ? css("--y") : css("--card2")};stroke:${css("--np")};stroke-width:2.5` }, svg);
      if (q === "q0") svgEl("circle", { cx: x, cy: 95, r: 20, style: `fill:none;stroke:${css("--np")};stroke-width:2` }, svg);
      tx(x, 100, q, active ? "#111" : css("--txt"));
    });
    tx(375, 100, "", css("--muted"));
  }
  async function run() {
    if (busy) return;
    const s = $("dfaInput").value.trim();
    if (!/^[01]*$/.test(s)) { $("dfaStatus").innerHTML = "⚠️ Input hanya boleh berisi 0 dan 1."; return; }
    busy = true; cur = "q0"; draw();
    const tape = $("dfaTape");
    const paint = (k) => (tape.innerHTML = s.split("").map((c, i) => `<div class="${i === k ? "head" : i < k ? "done" : ""}">${c}</div>`).join(""));
    for (let i = 0; i < s.length; i++) {
      paint(i); await sleep(380);
      if (s[i] === "1") cur = cur === "q0" ? "q1" : "q0";
      draw();
      $("dfaStatus").innerHTML = `Langkah ${i + 1}/${s.length}: baca <b>${s[i]}</b> → state <b>${cur}</b>`;
      await sleep(200);
    }
    paint(s.length);
    const ok = cur === "q0";
    $("dfaStatus").innerHTML = `${ok ? "✅ DITERIMA" : "❌ DITOLAK"} — berhenti di <b>${cur}</b> setelah tepat <b>${s.length}</b> langkah (= n) → <b>O(n)</b>, memori hanya 1 state → <b>O(1)</b>.`;
    busy = false;
  }
  $("dfaRun").onclick = run; draw(); onRedraw(draw);
  $("dfaTape").innerHTML = $("dfaInput").value.split("").map((c) => `<div>${c}</div>`).join("");
}

/* ---------------- Mesin Turing 0^k1^k ---------------- */
function tmStep(m) {
  const c = m.tape[m.h] ?? "_";
  const mv = (w, d, q) => { m.tape[m.h] = w; m.h += d; m.q = q; if (m.h >= m.tape.length) m.tape.push("_"); if (m.h < 0) m.h = 0; };
  switch (m.q) {
    case "q0": if (c === "0") mv("X", 1, "q1"); else if (c === "Y") mv("Y", 1, "q3"); else if (c === "_") m.q = "acc"; else m.q = "rej"; break;
    case "q1": if (c === "0" || c === "Y") mv(c, 1, "q1"); else if (c === "1") mv("Y", -1, "q2"); else m.q = "rej"; break;
    case "q2": if (c === "0" || c === "Y") mv(c, -1, "q2"); else if (c === "X") mv("X", 1, "q0"); else m.q = "rej"; break;
    case "q3": if (c === "Y") mv("Y", 1, "q3"); else if (c === "_") m.q = "acc"; else m.q = "rej"; break;
  }
  m.steps++;
}
function tmRun(w) { const m = { tape: [...w, "_"], h: 0, q: "q0", steps: 0 }; while (m.q !== "acc" && m.q !== "rej" && m.steps < 1e6) tmStep(m); return m; }
function initTM() {
  let m, timer = null;
  const render = () => {
    $("tmTape").innerHTML = m.tape.map((c, i) => `<div class="${i === m.h ? "head" : ""} ${c === "X" || c === "Y" ? "mark" : ""}">${c === "_" ? "⊔" : c}</div>`).join("");
    $("tmState").textContent = m.q; $("tmSteps").textContent = m.steps;
    $("tmResult").innerHTML = m.q === "acc" ? `<span class="badge ok">DITERIMA ✓ w ∈ L</span>` : m.q === "rej" ? `<span class="badge bad">DITOLAK ✗ w ∉ L</span>` : "";
    const hd = $("tmTape").querySelector(".head"); if (hd) hd.scrollIntoView({ block: "nearest", inline: "center" });
  };
  const stop = () => { clearInterval(timer); timer = null; $("tmPlay").textContent = "▶ Putar"; };
  const load = () => {
    stop(); const w = $("tmInput").value.trim();
    if (!/^[01]*$/.test(w)) { $("tmResult").innerHTML = `<span class="badge bad">Input hanya 0 dan 1</span>`; return; }
    m = { tape: [...w, "_"], h: 0, q: "q0", steps: 0 }; render();
  };
  const step = () => { if (!m || m.q === "acc" || m.q === "rej") { stop(); return; } tmStep(m); render(); if (m.q === "acc" || m.q === "rej") stop(); };
  $("tmReset").onclick = load; $("tmInput").onchange = load;
  $("tmStep").onclick = () => { stop(); step(); };
  $("tmPlay").onclick = () => {
    if (timer) return stop();
    if (!m || m.q === "acc" || m.q === "rej") load();
    $("tmPlay").textContent = "⏸ Jeda";
    timer = setInterval(step, 1000 / +$("tmSpeed").value);
  };
  $("tmSpeed").oninput = () => { if (timer) { clearInterval(timer); timer = setInterval(step, 1000 / +$("tmSpeed").value); } };
  load();
  // grafik
  const c = $("tmChart");
  function chart() {
    const { ctx, w, h } = fitCanvas(c);
    const data = []; for (let k = 1; k <= 12; k++) data.push({ n: 2 * k, s: tmRun("0".repeat(k) + "1".repeat(k)).steps });
    const L = 56, R = 20, T = 20, B = 36, pw = w - L - R, ph = h - T - B, ymax = data[data.length - 1].s * 1.1;
    ctx.clearRect(0, 0, w, h);
    ctx.font = "12px Inter"; ctx.fillStyle = css("--muted"); ctx.strokeStyle = css("--line");
    for (let k = 0; k <= 4; k++) { const y = T + ph - (k / 4) * ph; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + pw, y); ctx.stroke(); ctx.textAlign = "right"; ctx.fillText(fmt(Math.round((k / 4) * ymax)), L - 6, y + 4); }
    const bw = pw / data.length;
    data.forEach((d, i) => {
      const x = L + i * bw + bw * 0.18, bh = (d.s / ymax) * ph;
      ctx.fillStyle = css("--npc"); ctx.globalAlpha = 0.85; ctx.fillRect(x, T + ph - bh, bw * 0.64, bh); ctx.globalAlpha = 1;
      ctx.fillStyle = css("--muted"); ctx.textAlign = "center"; ctx.fillText("n=" + d.n, x + bw * 0.32, T + ph + 16);
      ctx.fillStyle = css("--txt"); ctx.fillText(d.s, x + bw * 0.32, T + ph - bh - 5);
    });
    const cst = data[data.length - 1].s / data[data.length - 1].n ** 2;
    ctx.strokeStyle = css("--y"); ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.beginPath();
    data.forEach((d, i) => { const x = L + i * bw + bw / 2, y = T + ph - ((cst * d.n * d.n) / ymax) * ph; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = css("--y"); ctx.textAlign = "left"; ctx.fillText(`kurva ${cst.toFixed(2).replace(".", ",")}·n²`, L + 8, T + 12);
  }
  chart(); onRedraw(chart);
}

/* ---------------- CFG: pohon penurunan ---------------- */
const GRAMMARS = {
  expr: { text: "E → E + T | E − T | T\nT → T * F | T / F | F\nF → ( E ) | id\n\nid = nama/angka, mis. a, b, x1, 7", sample: "a+b*(c+d)" },
  anbn: { text: "S → 0 S 1 | ε\n\nMenghasilkan L = { 0ⁿ1ⁿ | n ≥ 0 }", sample: "000111" },
};
function parseExpr(src) {
  const toks = src.replace(/\s+/g, "").match(/[A-Za-z0-9]+|[+\-*/()]|./g) || [];
  let p = 0;
  const peek = () => toks[p], eat = (t) => { if (toks[p] !== t) throw new Error(`diharapkan '${t}' pada posisi ${p + 1}, ditemukan '${toks[p] ?? "akhir input"}'`); p++; return { s: t, t: true }; };
  const E = () => { let n = { s: "E", k: [T()] }; while (peek() === "+" || peek() === "-") { const op = eat(peek()); n = { s: "E", k: [n, op, T()] }; } return n; };
  const T = () => { let n = { s: "T", k: [F()] }; while (peek() === "*" || peek() === "/") { const op = eat(peek()); n = { s: "T", k: [n, op, F()] }; } return n; };
  const F = () => {
    if (peek() === "(") { const a = eat("("), e = E(), b = eat(")"); return { s: "F", k: [a, e, b] }; }
    if (peek() && /^[A-Za-z0-9]+$/.test(peek())) return { s: "F", k: [{ s: toks[p++], t: true }] };
    throw new Error(`token tidak terduga '${peek() ?? "akhir input"}' pada posisi ${p + 1}`);
  };
  if (!toks.length) throw new Error("input kosong");
  const tree = E(); if (p < toks.length) throw new Error(`sisa input tidak terpakai mulai '${toks[p]}'`);
  return tree;
}
function parseAnBn(s) {
  if (!/^[01]*$/.test(s)) throw new Error("hanya boleh berisi 0 dan 1");
  const m = s.match(/^(0*)(1*)$/);
  if (!m || m[1].length !== m[2].length) throw new Error("string tidak berbentuk 0ⁿ1ⁿ, sehingga tidak dapat diturunkan dari S");
  const build = (k) => (k === 0 ? { s: "S", k: [{ s: "ε", t: true, eps: true }] } : { s: "S", k: [{ s: "0", t: true }, build(k - 1), { s: "1", t: true }] });
  return build(m[1].length);
}
function initCFG() {
  let tree = null, order = [], step = 0, timer = null;
  const svg = $("treeSvg");
  const setG = () => { const g = GRAMMARS[$("gramSel").value]; $("grammarBox").textContent = g.text; $("cfgInput").value = g.sample; };
  function prep(t) {
    order = []; let leaf = 0, depth = 0;
    const walk = (n, d) => {
      n.d = d; depth = Math.max(depth, d);
      if (n.t) { n.x = leaf++; return; }
      n.o = order.length; order.push(n);
      n.k.forEach((c) => { c.par = n; walk(c, d + 1); });
      n.x = (n.k[0].x + n.k[n.k.length - 1].x) / 2;
    };
    walk(t, 0); t.leaves = leaf; t.depth = depth;
  }
  function frontier(n) {
    if (n.t) return n.eps ? [] : [n.s];
    if (n.o < step) return n.k.flatMap(frontier);
    return [n.s];
  }
  const disp = (s) => (s === "-" ? "−" : s);
  function draw() {
    if (!tree) return;
    const dx = 52, dy = 66, W = Math.max(240, tree.leaves * dx + 40), H = (tree.depth + 1) * dy + 30;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
    svg.innerHTML = "";
    const X = (n) => 20 + dx / 2 + n.x * dx, Y = (n) => 30 + n.d * dy;
    const vis = (n) => !n.par || n.par.o < step;
    const all = []; const walk = (n) => { all.push(n); if (!n.t) n.k.forEach(walk); }; walk(tree);
    all.forEach((n) => { if (n.par && vis(n)) svgEl("line", { x1: X(n.par), y1: Y(n.par) + 16, x2: X(n), y2: Y(n) - 16, style: `stroke:${css("--line")};stroke-width:2` }, svg); });
    all.forEach((n) => {
      if (!vis(n)) return;
      const cur = !n.t && n.o === step - 1;
      const g = svgEl("g", {}, svg);
      if (n.t) {
        svgEl("rect", { x: X(n) - 19, y: Y(n) - 16, width: 38, height: 32, rx: 8, style: `fill:${n.eps ? css("--card") : "color-mix(in srgb," + css("--p") + " 20%," + css("--card") + ")"};stroke:${css("--p")};stroke-width:2` }, g);
      } else {
        svgEl("circle", { cx: X(n), cy: Y(n), r: 18, style: `fill:${cur ? css("--y") : "color-mix(in srgb," + css("--npc") + " 22%," + css("--card") + ")"};stroke:${css("--npc")};stroke-width:2` }, g);
      }
      const t = svgEl("text", { x: X(n), y: Y(n) + 5, "text-anchor": "middle", style: `fill:${cur ? "#111" : n.t ? css("--p") : css("--txt")};font-size:${n.s.length > 2 ? 11 : 14}px` }, g);
      t.textContent = disp(n.s);
    });
    // derivasi
    const lines = []; const keep = step;
    for (let k = 0; k <= order.length; k++) { step = k; const f = frontier(tree).map(disp).join(" "); lines.push(f || "ε"); }
    step = keep;
    $("derivList").innerHTML = lines.map((l, k) => `<li class="${k <= step ? "on" : ""} ${k === step ? "cur" : ""}">${k ? "⇒ " : ""}${l}</li>`).join("");
    const cl = $("derivList").querySelector(".cur"); if (cl) cl.scrollIntoView({ block: "nearest" });
    $("cfgStepN").textContent = step; $("cfgStepT").textContent = order.length;
  }
  const stop = () => { clearInterval(timer); timer = null; };
  function build() {
    stop();
    try {
      const s = $("cfgInput").value;
      tree = $("gramSel").value === "expr" ? parseExpr(s) : parseAnBn(s.trim());
      prep(tree); step = 0; draw();
      $("cfgStatus").innerHTML = `✅ String dapat diturunkan. Penurunan terkiri membutuhkan <b>${order.length}</b> langkah aturan. Pohon memiliki <b>${tree.leaves}</b> daun.`;
      timer = setInterval(() => { if (step >= order.length) return stop(); step++; draw(); }, 420);
    } catch (e) {
      tree = null; svg.innerHTML = ""; $("derivList").innerHTML = "";
      $("cfgStatus").innerHTML = `❌ Tidak dapat diturunkan: ${e.message}.`;
    }
  }
  $("gramSel").onchange = () => { setG(); build(); };
  $("cfgBuild").onclick = build;
  $("cfgInput").onkeydown = (e) => { if (e.key === "Enter") build(); };
  $("cfgNext").onclick = () => { stop(); if (tree && step < order.length) { step++; draw(); } };
  $("cfgPrev").onclick = () => { stop(); if (tree && step > 0) { step--; draw(); } };
  $("cfgAll").onclick = () => { stop(); if (tree) { step = order.length; draw(); } };
  setG(); build(); onRedraw(draw);
}

/* ---------------- CYK ---------------- */
function initCYK() {
  const BIN = [["S", "A", "B"], ["S", "A", "C"], ["C", "S", "B"]], UN = { 0: ["A"], 1: ["B"] };
  let busy = false;
  async function run(fast) {
    if (busy) return;
    const s = $("cykInput").value.trim();
    if (!/^[01]+$/.test(s) || s.length > 14) { $("cykResult").innerHTML = `<span class="badge bad">Masukkan 1–14 simbol 0/1</span>`; return; }
    busy = true;
    const n = s.length, T = [], box = $("cykTable");
    for (let l = 1; l <= n; l++) { T[l] = []; for (let i = 0; i + l <= n; i++) T[l][i] = new Set(); }
    box.style.gridTemplateColumns = `auto repeat(${n}, minmax(42px,1fr))`;
    const render = (al, ai, src = []) => {
      let h = "";
      for (let l = n; l >= 1; l--) {
        h += `<div class="hd">l=${l}</div>`;
        for (let i = 0; i < n; i++) {
          if (i + l > n) { h += `<div class="blank"></div>`; continue; }
          const set = T[l][i], cls = [l === al && i === ai ? "act" : "", src.some(([a, b]) => a === l && b === i) ? "src" : "", set.has("S") ? "hasS" : ""].join(" ");
          h += `<div class="${cls}">${set.size ? [...set].join(",") : "∅"}</div>`;
        }
      }
      h += `<div class="hd"></div>` + s.split("").map((c) => `<div class="hd">${c}</div>`).join("");
      box.innerHTML = h;
    };
    let ops = 0; $("cykN3").textContent = fmt(n ** 3); $("cykResult").innerHTML = "";
    render();
    for (let l = 1; l <= n; l++) for (let i = 0; i + l <= n; i++) {
      const src = [];
      if (l === 1) { UN[s[i]].forEach((v) => T[1][i].add(v)); ops += 2; }
      else for (let p = 1; p < l; p++) {
        src.push([p, i], [l - p, i + p]);
        BIN.forEach(([h, a, b]) => { ops++; if (T[p][i].has(a) && T[l - p][i + p].has(b)) T[l][i].add(h); });
      }
      $("cykOps").textContent = fmt(ops);
      if (!fast) { render(l, i, src); await sleep(Math.max(70, 900 / n)); }
    }
    render();
    const ok = T[n][0].has("S");
    $("cykResult").innerHTML = ok ? `<span class="badge ok">S ∈ sel puncak → DITERIMA</span>` : `<span class="badge bad">S ∉ sel puncak → DITOLAK</span>`;
    busy = false;
  }
  $("cykRun").onclick = () => run(false); $("cykFast").onclick = () => run(true);
  run(true);
}

/* ---------------- tab kelas ---------------- */
const CLASSES = {
  p: { c: "--p", t: "Kelas P — Polynomial Time", def: "P = { L | L diputuskan oleh Mesin Turing <b>deterministik</b> dalam waktu O(nᵏ) untuk suatu konstanta k }",
    intu: "Masalah yang dapat <b>diselesaikan</b> secara efisien (tractable). Waktu eksekusi tumbuh polinomial terhadap ukuran input.",
    ex: ["Pengurutan — Merge Sort O(n log n)", "Jalur terpendek — Dijkstra", "Keanggotaan CFG — CYK O(n³)", "Uji bilangan prima — AKS (2002)", "Bahasa 0ᵏ1ᵏ — Mesin Turing O(n²)"],
    note: "Thesis Cobham–Edmonds: “efisien” ≈ waktu polinomial. Bahkan O(n¹⁰⁰) tetap P secara teori, walau tidak praktis." },
  np: { c: "--np", t: "Kelas NP — Nondeterministic Polynomial Time", def: "NP = { L | ada verifier V berwaktu polinomial: w ∈ L ⇔ ∃ sertifikat c, |c| ≤ poly(|w|), V(w, c) menerima } ≡ diputuskan MT <b>nondeterministik</b> dalam waktu polinomial",
    intu: "Jawaban “ya” dapat <b>diverifikasi</b> dengan cepat bila diberi bukti (sertifikat). Mencari buktinya mungkin sulit.",
    ex: ["Sudoku (n²×n²) — periksa isian", "Siklus Hamilton — periksa urutan simpul", "Subset Sum — jumlahkan subset", "Faktorisasi — kalikan faktornya", "Semua masalah di P"],
    note: "NP <b>bukan</b> singkatan “Non-Polynomial”. P ⊆ NP karena masalah yang bisa diselesaikan cepat pasti bisa diverifikasi cepat." },
  npc: { c: "--npc", t: "NP-Complete — yang Tersulit di dalam NP", def: "X NP-Complete ⇔ (1) X ∈ NP, dan (2) ∀A ∈ NP: A ≤ₚ X (reduksi waktu polinomial)",
    intu: "Jika <b>satu saja</b> masalah NP-Complete dapat diselesaikan dalam waktu polinomial, maka <b>semua</b> masalah NP juga bisa ⇒ P = NP.",
    ex: ["SAT — Cook–Levin (1971)", "3-SAT", "Clique, Vertex Cover", "Siklus Hamilton, TSP versi keputusan", "Subset Sum, 3-Coloring (Karp, 1972)"],
    note: "Cara membuktikan X NP-Complete: tunjukkan X ∈ NP, lalu reduksi masalah NP-Complete yang sudah dikenal (mis. 3-SAT) ke X." },
  nph: { c: "--nph", t: "NP-Hard — Minimal Sesulit NP", def: "X NP-Hard ⇔ ∀A ∈ NP: A ≤ₚ X &nbsp;(X <b>tidak harus</b> berada di NP)",
    intu: "Setidaknya sama sulit dengan masalah tersulit di NP. Bisa berupa masalah optimasi (bukan ya/tidak) atau bahkan undecidable.",
    ex: ["TSP versi optimasi — cari rute terpendek", "Halting Problem — undecidable", "Semua masalah NP-Complete", "Penjadwalan optimal (job-shop)"],
    note: "NP-Complete = NP ∩ NP-Hard." },
};
function initClasses() {
  const body = $("classBody");
  const show = (k) => {
    const C = CLASSES[k];
    document.querySelectorAll("#classTabs button").forEach((b) => b.classList.toggle("active", b.dataset.c === k));
    body.innerHTML = `<div class="cols"><div><h3 style="color:${col(C.c)}">${C.t}</h3><div class="def mono small" style="border-color:${col(C.c)}">${C.def}</div><p>${C.intu}</p><p class="small muted">${C.note}</p></div><div><h4>Contoh</h4><ul class="ticks">${C.ex.map((e) => `<li>${e}</li>`).join("")}</ul></div></div>`;
    body.style.animation = "none"; void body.offsetWidth; body.style.animation = "";
  };
  document.querySelectorAll("#classTabs button").forEach((b) => (b.onclick = () => show(b.dataset.c)));
  show("p"); onRedraw(() => show(document.querySelector("#classTabs .active").dataset.c));
}

/* ---------------- Subset Sum ---------------- */
function initSubset() {
  let nums = [], target = 0, sel = new Set(), running = false, cancel = false;
  const box = $("ssNums");
  const render = (sol) => {
    box.innerHTML = nums.map((v, i) => `<button data-i="${i}" class="${sel.has(i) ? "on" : ""} ${sol && sol.has(i) ? "sol" : ""}">${v}</button>`).join("");
    box.querySelectorAll("button").forEach((b) => (b.onclick = () => { if (running) return; const i = +b.dataset.i; sel.has(i) ? sel.delete(i) : sel.add(i); render(); upd(); }));
  };
  const upd = () => ($("ssSum").textContent = [...sel].reduce((a, i) => a + nums[i], 0));
  const gen = () => {
    const n = +$("ssSlider").value; $("ssN").textContent = n;
    nums = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 99));
    const pick = nums.map(() => Math.random() < 0.4); if (!pick.some(Boolean)) pick[n - 1] = true;
    target = nums.reduce((a, v, i) => a + (pick[i] ? v : 0), 0);
    $("ssTarget").textContent = target; sel = new Set(); render(); upd();
    $("ssStatus").innerHTML = `Ada 2<sup>${n}</sup> = <b>${fmt(2 ** n)}</b> subset yang mungkin.`;
  };
  $("ssSlider").oninput = () => !running && gen();
  $("ssNew").onclick = () => !running && gen();
  $("ssVerify").onclick = () => {
    if (running) return;
    const sum = [...sel].reduce((a, i) => a + nums[i], 0);
    const ops = sel.size + 1;
    $("ssStatus").innerHTML = sel.size === 0 ? "Pilih beberapa angka dulu sebagai sertifikat." :
      `${sum === target ? "✅ Sertifikat VALID" : "❌ Sertifikat tidak valid"} (jumlah ${sum} ${sum === target ? "=" : "≠"} ${target}). Verifikasi hanya butuh <b>${ops}</b> operasi → <b>O(n)</b>.`;
  };
  $("ssBrute").onclick = async () => {
    if (running) { cancel = true; return; }
    running = true; cancel = false; $("ssBrute").textContent = "■ Hentikan";
    const n = nums.length, total = 2 ** n, t0 = performance.now();
    let mask = 1, ops = 0, found = -1;
    while (mask < total && found < 0 && !cancel) {
      const end = Math.min(total, mask + 60000);
      for (; mask < end; mask++) {
        let s = 0; for (let i = 0; i < n; i++) if (mask & (1 << i)) s += nums[i];
        ops += n; if (s === target) { found = mask; break; }
      }
      $("ssStatus").innerHTML = `Mencoba… <b>${fmt(Math.min(mask, total - 1))}</b> / ${fmt(total - 1)} subset · ${fmt(ops)} operasi`;
      await sleep(0);
    }
    const ms = performance.now() - t0;
    if (found >= 0) {
      const sol = new Set(); for (let i = 0; i < n; i++) if (found & (1 << i)) sol.add(i);
      sel = new Set(); render(sol); upd();
      $("ssStatus").innerHTML = `⚡ Ditemukan setelah mencoba <b>${fmt(found)}</b> subset (${fmt(ops)} operasi, ${ms.toFixed(0)} ms). Kasus terburuk: 2<sup>${n}</sup> × n = <b>${fmt(total * n)}</b> operasi → <b>O(2ⁿ·n)</b>. Coba naikkan n!`;
    } else $("ssStatus").innerHTML = cancel ? `Dihentikan setelah ${fmt(mask)} subset.` : "Tidak ditemukan.";
    running = false; $("ssBrute").textContent = "⚡ Cari brute force";
  };
  gen();
}

/* ---------------- SAT ---------------- */
function initSAT() {
  const CL = [[1, -2, 3], [-1, 2, 4], [2, -3, -4], [-1, -2, -4], [1, 3, 4], [-2, 3, -4]];
  const V = 4; let val = [null, false, false, false, false];
  const lit = (l) => (l < 0 ? "¬x" : "x") + Math.abs(l);
  $("satFormula").innerHTML = "φ = " + CL.map((c) => "(" + c.map(lit).join(" ∨ ") + ")").join(" ∧ ");
  const evalC = (c, v) => c.some((l) => (l > 0 ? v[l] : !v[-l]));
  const render = () => {
    $("satVars").innerHTML = [1, 2, 3, 4].map((i) => `<button data-i="${i}" class="${val[i] ? "t" : "f"}">x${i} = ${val[i] ? "1" : "0"}</button>`).join("");
    $("satVars").querySelectorAll("button").forEach((b) => (b.onclick = () => { val[+b.dataset.i] = !val[+b.dataset.i]; render(); }));
    const res = CL.map((c) => evalC(c, val));
    $("satClauses").innerHTML = CL.map((c, i) => `<span class="${res[i] ? "ok" : "no"}">(${c.map(lit).join(" ∨ ")}) ${res[i] ? "✓" : "✗"}</span>`).join("") +
      `<span class="${res.every(Boolean) ? "ok" : "no"}"><b>${res.every(Boolean) ? "φ TERPENUHI — verifikasi O(n)" : "φ belum terpenuhi"}</b></span>`;
  };
  $("satBrute").onclick = async () => {
    const tb = $("satTable"); let html = "<tr><th>x1</th><th>x2</th><th>x3</th><th>x4</th><th>φ</th></tr>"; tb.innerHTML = html; let cnt = 0;
    for (let m = 0; m < 1 << V; m++) {
      const v = [null, ...[0, 1, 2, 3].map((b) => !!(m & (8 >> b)))];
      const ok = CL.every((c) => evalC(c, v)); if (ok) cnt++;
      html += `<tr>${[1, 2, 3, 4].map((i) => `<td>${+v[i]}</td>`).join("")}<td class="${ok ? "ok" : ""}">${ok ? "1 ✓" : "0"}</td></tr>`;
      tb.innerHTML = html; await sleep(70);
    }
    tb.innerHTML = html + `<tr><td colspan="5">${cnt} dari 16 penugasan memenuhi φ. Untuk n variabel ada 2ⁿ baris — n = 100 ⇒ ≈ 1,3 × 10³⁰.</td></tr>`;
  };
  render();
}

/* ---------------- diagram reduksi ---------------- */
const RED = {
  NP: { x: 110, y: 50, t: "Semua masalah NP", d: "Teorema Cook–Levin: <b>setiap</b> masalah di NP dapat direduksi ke SAT, karena perhitungan Mesin Turing nondeterministik dapat dikodekan menjadi formula boolean." },
  SAT: { x: 450, y: 50, t: "SAT", d: "<b>Boolean Satisfiability</b>: adakah penugasan nilai benar/salah yang membuat formula bernilai benar? NP-Complete pertama (Cook, 1971; Levin, 1973)." },
  "3-SAT": { x: 450, y: 135, t: "3-SAT", d: "SAT dengan tiap klausa berisi tepat 3 literal. Tetap NP-Complete, dan sering dipakai sebagai titik awal reduksi." },
  CLIQUE: { x: 150, y: 225, t: "CLIQUE", d: "Adakah k simpul yang saling terhubung semua? Aplikasi: deteksi komunitas di jejaring sosial." },
  HAM: { x: 380, y: 225, t: "SIKLUS HAMILTON", d: "Adakah siklus yang melewati semua simpul tepat sekali? Dasar dari TSP." },
  SUBSET: { x: 610, y: 225, t: "SUBSET-SUM", d: "Adakah subset bilangan yang jumlahnya tepat target? Lihat demo Subset Sum di atas." },
  COLOR: { x: 815, y: 225, t: "3-COLORING", d: "Bisakah simpul graf diwarnai 3 warna tanpa tetangga berwarna sama? Dasar <b>penjadwalan kuliah/ujian</b> tanpa bentrok." },
  VC: { x: 150, y: 315, t: "VERTEX COVER", d: "Adakah ≤ k simpul yang menyentuh semua sisi? Aplikasi: penempatan kamera/sensor minimum." },
  TSP: { x: 380, y: 315, t: "TSP (keputusan)", d: "Adakah rute keliling dengan panjang ≤ B? Versi optimasinya (rute terpendek) adalah NP-Hard. Aplikasi: rute kurir/ojek online." },
};
const RED_E = [["NP", "SAT"], ["SAT", "3-SAT"], ["3-SAT", "CLIQUE"], ["3-SAT", "HAM"], ["3-SAT", "SUBSET"], ["3-SAT", "COLOR"], ["CLIQUE", "VC"], ["HAM", "TSP"]];
function initReduction() {
  const svg = $("redSvg"); let sel = null;
  function draw() {
    svg.innerHTML = "";
    const defs = svgEl("defs", {}, svg);
    const mk = svgEl("marker", { id: "rah", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, defs);
    svgEl("path", { d: "M0,0 L10,5 L0,10 z", style: `fill:${css("--npc")}` }, mk);
    RED_E.forEach(([a, b]) => {
      const A = RED[a], B = RED[b];
      const hl = sel && (sel === a || sel === b);
      const sx = a === "NP" ? A.x + 95 : A.x, sy = a === "NP" ? A.y : A.y + 20, ex = b === "SAT" && a === "NP" ? B.x - 50 : B.x, ey = b === "SAT" && a === "NP" ? B.y : B.y - 22;
      svgEl("line", { x1: sx, y1: sy, x2: ex, y2: ey, "marker-end": "url(#rah)", style: `stroke:${css("--npc")};stroke-width:${hl ? 3.5 : 2};opacity:${sel && !hl ? 0.35 : 1}` }, svg);
    });
    Object.entries(RED).forEach(([k, n]) => {
      const g = svgEl("g", {}, svg);
      const w = n.t.length * 9.2 + 30, isNP = k === "NP";
      const c = isNP ? css("--np") : css("--npc");
      svgEl("rect", { x: n.x - w / 2, y: n.y - 20, width: w, height: 40, rx: 20, style: `fill:${sel === k ? c : `color-mix(in srgb,${c} 16%,${css("--card")})`};stroke:${c};stroke-width:2.5` }, g);
      const t = svgEl("text", { x: n.x, y: n.y + 5, "text-anchor": "middle", style: `fill:${sel === k ? "#fff" : css("--txt")};font:700 14px Inter` }, g);
      t.textContent = n.t;
      g.onclick = () => { sel = k; draw(); $("redInfo").innerHTML = `<h4>${n.t}</h4><p>${n.d}</p>`; };
    });
  }
  draw(); onRedraw(draw);
}

/* ---------------- diagram Euler ---------------- */
const PROBS = [
  { k: "sort", t: "Sorting", cls: "P", neq: [190, 345], eq: [170, 300], d: "Dapat diselesaikan dalam O(n log n) → kelas <b>P</b> (otomatis juga di NP)." },
  { k: "path", t: "Jalur terpendek", cls: "P", neq: [245, 395], eq: [220, 360], d: "Dijkstra berjalan dalam waktu polinomial → <b>P</b>." },
  { k: "prime", t: "Uji prima", cls: "P", neq: [290, 335], eq: [300, 330], d: "AKS (2002) membuktikan PRIMES ∈ <b>P</b>." },
  { k: "fact", t: "Faktorisasi", cls: "NP", neq: [400, 330], eq: [360, 390], d: "Di <b>NP</b> (cukup kalikan faktornya untuk verifikasi), tetapi belum diketahui ada di P dan tidak diyakini NP-Complete. Keamanan RSA bergantung pada sulitnya masalah ini." },
  { k: "sudoku", t: "Sudoku", cls: "NPC", neq: [165, 215], eq: [190, 230], d: "Sudoku umum (n²×n²) adalah <b>NP-Complete</b>: mudah diperiksa, sulit diselesaikan untuk ukuran besar." },
  { k: "sat", t: "SAT", cls: "NPC", neq: [280, 212], eq: [270, 200], d: "NP-Complete pertama (Cook–Levin, 1971)." },
  { k: "ham", t: "Siklus Hamilton", cls: "NPC", neq: [385, 222], eq: [350, 250], d: "<b>NP-Complete</b> (Karp, 1972)." },
  { k: "tsp", t: "TSP optimasi", cls: "NPH", neq: [120, 80], eq: [120, 80], d: "Mencari rute terpendek: bukan masalah ya/tidak, sehingga tidak di NP, tetapi <b>NP-Hard</b>." },
  { k: "halt", t: "Halting Problem", cls: "NPH", neq: [390, 80], eq: [390, 80], d: "<b>NP-Hard</b> sekaligus <b>undecidable</b> — jelas tidak berada di NP." },
];
function initEuler() {
  const svg = $("eulerSvg"); let world = "neq", sel = null;
  function draw() {
    svg.innerHTML = "";
    const c = (v) => css(v);
    const label = (x, y, s, color, size = 17) => { const t = svgEl("text", { x, y, "text-anchor": "middle", style: `fill:${color};font:800 ${size}px Inter` }, svg); t.textContent = s; };
    if (world === "neq") {
      svgEl("rect", { x: 25, y: 25, width: 470, height: 210, rx: 26, class: "rg", style: `fill:color-mix(in srgb,${c("--nph")} 12%,transparent);stroke:${c("--nph")};stroke-width:2.5` }, svg);
      const defs = svgEl("defs", {}, svg); const cp = svgEl("clipPath", { id: "npClip" }, defs);
      svgEl("ellipse", { cx: 260, cy: 300, rx: 215, ry: 150 }, cp);
      svgEl("ellipse", { cx: 260, cy: 300, rx: 215, ry: 150, class: "rg", style: `fill:color-mix(in srgb,${c("--np")} 12%,transparent);stroke:${c("--np")};stroke-width:2.5` }, svg);
      svgEl("rect", { x: 25, y: 25, width: 470, height: 210, "clip-path": "url(#npClip)", style: `fill:color-mix(in srgb,${c("--npc")} 35%,transparent)` }, svg);
      svgEl("ellipse", { cx: 240, cy: 362, rx: 115, ry: 68, class: "rg", style: `fill:color-mix(in srgb,${c("--p")} 18%,transparent);stroke:${c("--p")};stroke-width:2.5` }, svg);
      label(260, 52, "NP-Hard", c("--nph")); label(260, 168, "NP-Complete", c("--npc"), 15);
      label(430, 300, "NP", c("--np")); label(240, 425, "P", c("--p"));
    } else {
      svgEl("rect", { x: 25, y: 25, width: 470, height: 420, rx: 26, class: "rg", style: `fill:color-mix(in srgb,${c("--nph")} 12%,transparent);stroke:${c("--nph")};stroke-width:2.5` }, svg);
      svgEl("ellipse", { cx: 260, cy: 300, rx: 205, ry: 135, class: "rg", style: `fill:color-mix(in srgb,${c("--p")} 16%,transparent);stroke:${c("--p")};stroke-width:2.5` }, svg);
      label(260, 52, "NP-Hard", c("--nph")); label(260, 190, "P = NP = NP-Complete*", c("--p"), 16);
      const f = svgEl("text", { x: 260, y: 465, "text-anchor": "middle", style: `fill:${c("--muted")};font:12px Inter` }, svg); f.textContent = "*kecuali bahasa trivial ∅ dan Σ*";
    }
    PROBS.forEach((p) => {
      const [x, y] = p[world]; const on = sel === p.k;
      const g = svgEl("g", { style: "cursor:pointer" }, svg);
      svgEl("circle", { cx: x, cy: y, r: on ? 9 : 6, style: `fill:${on ? c("--y") : c("--txt")};stroke:${c("--bg")};stroke-width:2` }, g);
      if (on) svgEl("circle", { cx: x, cy: y, r: 16, style: `fill:none;stroke:${c("--y")};stroke-width:2` }, g);
      const t = svgEl("text", { x, y: y - 13, "text-anchor": "middle", style: `fill:${on ? c("--y") : c("--txt")};font:600 12px Inter` }, g); t.textContent = p.t;
      g.onclick = () => pick(p.k);
    });
  }
  function pick(k) {
    sel = k; const p = PROBS.find((q) => q.k === k);
    document.querySelectorAll("#probChips button").forEach((b) => b.classList.toggle("on", b.dataset.k === k));
    const eqNote = world === "eq" && p.cls !== "NPH" ? " <br><i>Jika P = NP, masalah ini dapat diselesaikan dalam waktu polinomial.</i>" : "";
    $("probInfo").innerHTML = `<h4>${p.t}</h4><p>${p.d}${eqNote}</p>`; draw();
  }
  $("probChips").innerHTML = PROBS.map((p) => `<button data-k="${p.k}">${p.t}</button>`).join("");
  $("probChips").querySelectorAll("button").forEach((b) => (b.onclick = () => pick(b.dataset.k)));
  document.querySelectorAll("#worldSwitch button").forEach((b) => (b.onclick = () => {
    world = b.dataset.w; document.querySelectorAll("#worldSwitch button").forEach((x) => x.classList.toggle("active", x === b));
    svg.style.opacity = 0; setTimeout(() => { draw(); svg.style.opacity = 1; if (sel) pick(sel); }, 180);
  }));
  svg.style.transition = "opacity .18s"; draw(); onRedraw(draw);
}

/* ---------------- pemanfaatan ---------------- */
const APPS = [
  { i: "🧑‍💻", t: "Kompilator & interpreter", tag: ["p", "P · CFG"], s: "Sintaks bahasa pemrograman ditulis sebagai grammar bebas konteks.", m: "Parser LL/LR memeriksa kode dalam O(n) untuk grammar deterministik; algoritma umum seperti CYK/Earley O(n³). Pohon penurunan seperti pada demo bagian 04 adalah bentuk awal <i>abstract syntax tree</i> yang dipakai Python, Java, maupun browser." },
  { i: "🔎", t: "Regex, validasi input & lexer", tag: ["p", "P · DFA"], s: "Validasi format email, nomor HP, atau NIM memakai ekspresi reguler.", m: "Ekspresi reguler dikompilasi menjadi automata hingga, lalu memeriksa input dalam O(n). Contoh pola NIM: <span class='m'>^[A-Z]\\d{9}$</span>. Lexer kompilator juga berupa DFA." },
  { i: "🔐", t: "Kriptografi & keamanan", tag: ["np", "NP"], s: "Keamanan RSA bergantung pada sulitnya memfaktorkan bilangan besar.", m: "Faktorisasi berada di NP (verifikasi cukup dengan perkalian) tetapi belum diketahui algoritma polinomial klasiknya. Seandainya P = NP dengan algoritma yang praktis, banyak skema kriptografi modern akan runtuh." },
  { i: "🛵", t: "Logistik & ojek online", tag: ["nph", "NP-Hard"], s: "Menentukan rute kurir/armada terpendek = TSP / Vehicle Routing Problem.", m: "Karena NP-Hard, perusahaan logistik memakai heuristik dan metaheuristik (nearest neighbor, 2-opt, algoritma genetika) yang cepat dan hasilnya cukup baik — lihat studi kasus di bawah." },
  { i: "📅", t: "Penjadwalan kuliah & ujian", tag: ["npc", "NP-Complete"], s: "Menyusun jadwal tanpa bentrok = pewarnaan graf (graph coloring).", m: "Mata kuliah = simpul, bentrok = sisi, slot waktu = warna. k-coloring untuk k ≥ 3 adalah NP-Complete, sehingga sistem penjadwalan kampus memakai algoritma greedy atau metaheuristik." },
  { i: "✅", t: "Verifikasi chip & perangkat lunak", tag: ["npc", "NP-Complete · SAT"], s: "SAT solver memeriksa kebenaran desain prosesor dan program.", m: "Walau SAT NP-Complete, SAT solver modern (CDCL) mampu menyelesaikan banyak instans industri berisi jutaan variabel. Teori kompleksitas menjelaskan mengapa ada instans yang tetap sulit." },
];
function initApps() {
  const box = $("apps");
  box.innerHTML = APPS.map((a) => `<div class="card app"><div class="ico">${a.i}</div><span class="tag ${a.tag[0]}">${a.tag[1]}</span><h4>${a.t}</h4><p class="small">${a.s}</p><div class="more">${a.m}</div><span class="hint">Klik untuk detail ▾</span></div>`).join("");
  box.querySelectorAll(".app").forEach((el) => (el.onclick = () => el.classList.toggle("open")));
  const st = document.createElement("div"); st.className = "card top-gap";
  st.innerHTML = `<h4>🧭 Strategi saat bertemu masalah NP-Hard</h4><div class="apps" style="margin-top:10px">
    <div><b>1. Batasi ukuran input</b><p class="small muted">Untuk n kecil, algoritma eksak (brute force, dynamic programming) masih layak.</p></div>
    <div><b>2. Heuristik & aproksimasi</b><p class="small muted">Cari solusi “cukup baik” secara cepat, sebagian dengan jaminan rasio terhadap optimum.</p></div>
    <div><b>3. Manfaatkan struktur khusus</b><p class="small muted">Banyak kasus khusus berada di P, mis. 2-SAT dan pewarnaan graf bipartit dengan 2 warna.</p></div></div>`;
  box.after(st);
}

/* ---------------- TSP ---------------- */
function initTSP() {
  const c = $("tspCanvas"); let pts = [], exact = null, nn = null;
  const dist = (a, b, w, h) => Math.hypot((a.x - b.x) * w, (a.y - b.y) * h) / 10;
  const tourLen = (t, w, h) => t.reduce((s, v, i) => s + dist(pts[v], pts[t[(i + 1) % t.length]], w, h), 0);
  function draw() {
    const { ctx, w, h } = fitCanvas(c);
    ctx.clearRect(0, 0, w, h);
    const path = (t, color, dash, lw) => {
      if (!t) return; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash); ctx.beginPath();
      t.forEach((v, i) => { const p = pts[v]; i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h); });
      ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    };
    path(exact?.t, css("--p"), [], 4); path(nn?.t, css("--nph"), [8, 6], 2.5);
    pts.forEach((p, i) => {
      ctx.beginPath(); ctx.arc(p.x * w, p.y * h, 13, 0, 7); ctx.fillStyle = i ? css("--np") : css("--y"); ctx.fill();
      ctx.fillStyle = "#0b1020"; ctx.font = "700 12px Inter"; ctx.textAlign = "center"; ctx.fillText(i ? i : "🏠", p.x * w, p.y * h + 4);
    });
    if (!pts.length) { ctx.fillStyle = css("--muted"); ctx.font = "15px Inter"; ctx.textAlign = "center"; ctx.fillText("Klik di sini untuk menambah lokasi", w / 2, h / 2); }
    stats(w, h);
  }
  function stats(w, h) {
    const n = pts.length; let f = 1; for (let k = 2; k < n; k++) f *= k;
    let html = `<div class="row"><span>Jumlah lokasi</span><b>${n}</b></div><div class="row"><span>Rute berbeda (n−1)!/2</span><b>${n > 2 ? fmt(f / 2) : n ? 1 : 0}</b></div>`;
    if (exact) html += `<div class="row"><span style="color:${css("--p")}">● Eksak — panjang</span><b>${exact.len.toFixed(1).replace(".", ",")}</b></div><div class="row"><span>rute diperiksa</span><b>${fmt(exact.checked)}</b></div><div class="row"><span>waktu</span><b>${exact.ms.toFixed(1).replace(".", ",")} ms</b></div>`;
    if (nn) html += `<div class="row"><span style="color:${css("--nph")}">┅ Heuristik — panjang</span><b>${nn.len.toFixed(1).replace(".", ",")}</b></div><div class="row"><span>waktu</span><b>${nn.ms.toFixed(2).replace(".", ",")} ms</b></div>`;
    if (exact && nn) html += `<p class="small">Heuristik <b>${(((nn.len - exact.len) / exact.len) * 100).toFixed(1).replace(".", ",")}%</b> lebih panjang dari optimum, tetapi jauh lebih cepat dan tetap bisa dipakai untuk ribuan lokasi.</p>`;
    else html += `<p class="small muted">Dengan 20 lokasi saja ada ± 6 × 10¹⁶ rute — brute force tidak lagi mungkin.</p>`;
    $("tspStats").innerHTML = html;
  }
  c.onclick = (e) => {
    if (pts.length >= 10) { $("tspStats").insertAdjacentHTML("afterbegin", `<p class="small c-red">Maksimal 10 lokasi agar brute force tetap cepat.</p>`); return; }
    const r = c.getBoundingClientRect(); pts.push({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }); exact = nn = null; draw();
  };
  $("tspRand").onclick = () => {
    pts = []; let guard = 0;
    while (pts.length < 8 && guard++ < 2000) { const p = { x: 0.06 + Math.random() * 0.88, y: 0.08 + Math.random() * 0.84 }; if (pts.every((q) => Math.hypot((p.x - q.x) * 2.2, p.y - q.y) > 0.16)) pts.push(p); }
    exact = nn = null; draw();
  };
  $("tspClear").onclick = () => { pts = []; exact = nn = null; draw(); };
  $("tspExact").onclick = () => {
    if (pts.length < 3) return; const { w, h } = { w: c.clientWidth, h: c._h };
    const t0 = performance.now(); const rest = pts.map((_, i) => i).slice(1); let best = Infinity, bt = null, checked = 0;
    const perm = (a, k) => {
      if (k === a.length) { checked++; const t = [0, ...a]; const L = tourLen(t, w, h); if (L < best) { best = L; bt = t; } return; }
      for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; perm(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; }
    };
    perm(rest, 0); exact = { t: bt, len: best, checked, ms: performance.now() - t0 }; draw();
  };
  $("tspNN").onclick = () => {
    if (pts.length < 3) return; const { w, h } = { w: c.clientWidth, h: c._h };
    const t0 = performance.now(); const t = [0], used = new Set([0]);
    while (t.length < pts.length) { const last = pts[t[t.length - 1]]; let bi = -1, bd = Infinity; pts.forEach((p, i) => { if (!used.has(i)) { const d = dist(last, p, w, h); if (d < bd) { bd = d; bi = i; } } }); t.push(bi); used.add(bi); }
    nn = { t, len: tourLen(t, w, h), ms: performance.now() - t0 }; draw();
  };
  $("tspRand").onclick(); onRedraw(draw);
}

/* ---------------- kuis ---------------- */
const QUIZ = [
  { q: "Kompleksitas waktu T(n) = 5n³ + 2n² + 100 dalam notasi Big-O adalah…", o: ["O(n²)", "O(n³)", "O(5n³)", "O(100)"], a: 1, e: "Ambil suku dengan pertumbuhan tercepat (n³) dan buang konstanta 5." },
  { q: "Kasus terburuk pencarian linear pada array berisi n elemen membutuhkan…", o: ["O(1)", "O(log n)", "O(n)", "O(n²)"], a: 2, e: "Elemen bisa berada di posisi terakhir atau tidak ada, sehingga semua n elemen diperiksa." },
  { q: "DFA memutuskan apakah w termasuk bahasa reguler dengan kompleksitas…", o: ["Waktu O(n), memori O(1)", "Waktu O(n³), memori O(n²)", "Waktu O(2ⁿ), memori O(n)", "Tidak dapat diputuskan"], a: 0, e: "DFA membaca setiap simbol satu kali dan hanya mengingat state saat ini." },
  { q: "Algoritma CYK untuk uji keanggotaan bahasa bebas konteks berjalan dalam waktu…", o: ["O(n)", "O(n log n)", "O(n³)", "O(2ⁿ)"], a: 2, e: "Tiga perulangan bersarang: panjang substring, posisi awal, dan titik potong. Karena itu keanggotaan CFL ∈ P." },
  { q: "Definisi kelas P yang tepat adalah…", o: ["Masalah yang tidak bisa diselesaikan komputer", "Masalah yang diputuskan Mesin Turing deterministik dalam waktu polinomial", "Masalah yang hanya bisa diverifikasi", "Masalah dengan solusi eksponensial"], a: 1, e: "P = kelas bahasa yang dapat diputuskan MT deterministik dalam waktu O(nᵏ)." },
  { q: "Singkatan “NP” berarti…", o: ["Non-Polynomial", "Not Possible", "Nondeterministic Polynomial time", "New Problem"], a: 2, e: "NP = Nondeterministic Polynomial time: diputuskan MT nondeterministik dalam waktu polinomial, setara dengan dapat diverifikasi dalam waktu polinomial." },
  { q: "Masalah yang pertama kali dibuktikan NP-Complete (Teorema Cook–Levin) adalah…", o: ["TSP", "SAT", "Sorting", "Halting Problem"], a: 1, e: "Stephen Cook (1971) dan Leonid Levin membuktikan SAT adalah NP-Complete." },
  { q: "Contoh masalah yang NP-Hard tetapi TIDAK berada di NP adalah…", o: ["Halting Problem", "3-SAT", "Pengurutan", "Uji bilangan prima"], a: 0, e: "Halting Problem undecidable sehingga tidak di NP, tetapi semua masalah NP dapat direduksi ke dalamnya." },
  { q: "Jika suatu masalah NP-Complete dapat diselesaikan dalam waktu polinomial, maka…", o: ["P ≠ NP terbukti", "P = NP", "NP-Hard menjadi kosong", "Tidak ada pengaruhnya"], a: 1, e: "Semua masalah NP tereduksi ke masalah NP-Complete tersebut, sehingga semuanya menjadi polinomial." },
  { q: "Jika A ≤ₚ B dan B ∈ P, maka…", o: ["A ∈ P", "A NP-Hard", "B NP-Complete", "A undecidable"], a: 0, e: "Ubah input A menjadi input B dalam waktu polinomial, lalu selesaikan B dalam waktu polinomial: totalnya tetap polinomial." },
];
function initQuiz() {
  const box = $("quiz"); let i = 0, score = 0, answers = [];
  function show() {
    if (i >= QUIZ.length) {
      const pct = Math.round((score / QUIZ.length) * 100);
      box.innerHTML = `<div class="score"><span class="muted">Skor Anda</span><b class="grad">${score} / ${QUIZ.length}</b><p>${pct >= 80 ? "🎉 Luar biasa! Anda memahami konsep kompleksitas dengan baik." : pct >= 50 ? "👍 Cukup baik — tinjau lagi bagian yang salah." : "📚 Coba pelajari ulang materi lalu ulangi kuis."}</p><button class="btn primary" id="qAgain">Ulangi kuis</button></div>`;
      $("qAgain").onclick = () => { i = 0; score = 0; answers = []; show(); };
      return;
    }
    const Q = QUIZ[i];
    box.innerHTML = `<div class="q-top"><span>Soal ${i + 1} dari ${QUIZ.length}</span><span>Skor: ${score}</span></div><div class="qbar"><i style="width:${(i / QUIZ.length) * 100}%"></i></div><h3>${Q.q}</h3><div class="opts">${Q.o.map((o, k) => `<button data-k="${k}">${String.fromCharCode(65 + k)}. ${o}</button>`).join("")}</div><div id="qExp"></div>`;
    box.querySelectorAll(".opts button").forEach((b) => (b.onclick = () => {
      const k = +b.dataset.k, ok = k === Q.a; if (ok) score++; answers.push(ok);
      box.querySelectorAll(".opts button").forEach((x) => { x.disabled = true; if (+x.dataset.k === Q.a) x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      $("qExp").innerHTML = `<div class="explain">${ok ? "✅ Benar!" : "❌ Kurang tepat."} ${Q.e}</div><div class="controls"><button class="btn primary sm" id="qNext">${i + 1 < QUIZ.length ? "Soal berikutnya →" : "Lihat skor"}</button></div>`;
      $("qNext").onclick = () => { i++; show(); };
    }));
  }
  show();
}

/* ---------------- mulai ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  const steps = [initIdentity, initNav, initHero, initVideo, initResource, initSearch, initGrowth, initCalc, initChomsky, initDFA, initTM, initCFG, initCYK, initClasses, initSubset, initSAT, initReduction, initEuler, initApps, initTSP, initQuiz];
  steps.forEach((f) => { try { f(); } catch (e) { console.error(f.name, e); } });
});
})();

// EcoSocia reader. Views are chosen by the URL hash; content comes from data/*.json (see scripts/build-content.mjs).
const view = document.getElementById("view");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Keeps signed numbers such as +59% in reading order inside Arabic text.
const figure = v => esc(v).replace(/[+\-−]\d[\d.,]*%?/g, m => `<bdi dir="ltr">${m}</bdi>`);
const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const date = d => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(d || ""); return m && MONTHS[m[2] - 1] ? `${m[3] ? +m[3] + " " : ""}${MONTHS[m[2] - 1]} ${m[1]}` : d || ""; };
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

/* ---- content ---- */
const cache = {}, byId = new Map();
// The single-file edition (scripts/build-standalone.mjs) carries its content inside the page.
const load = async name => {
  const inside = document.getElementById("data-" + name);
  if (inside) return JSON.parse(inside.textContent);
  const r = await fetch(`data/${name}.json`);
  if (!r.ok) throw new Error(r.status);
  return r.json();
};
const get = name => cache[name] ??= load(name)
  .then(a => { if (Array.isArray(a)) a.forEach(x => byId.set(x.id, x)); return a; })
  .catch(e => { delete cache[name]; throw e; });
const TYPES = ["explainers", "qatar", "crossings", "facts", "ideas"];
const LABEL = { explainers: "شرح", qatar: "قطر", crossings: "زاوية مركبة", facts: "رقم", ideas: "فكرة" };
const HOME = { explainers: "world", qatar: "qatar", crossings: "world", facts: "numbers", ideas: "library" };

/* ---- saved items stay on this device ---- */
const KEY = "ecosocia.saved";
let saved = [];
try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v)) saved = v; } catch {}
// A copy is kept with each saved id, because daily updates retire older items from data/*.json.
let copies = {};
try { const v = JSON.parse(localStorage.getItem(KEY + ".copies")); if (v && typeof v === "object") copies = v; } catch {}
const find = id => byId.get(id) || (saved.includes(id) && Object.hasOwn(copies, id) ? copies[id] : undefined);
const keepCopies = () => {
  copies = Object.fromEntries(saved.map(id => [id, find(id)]).filter(e => e[1]));
  try { localStorage.setItem(KEY, JSON.stringify(saved)); localStorage.setItem(KEY + ".copies", JSON.stringify(copies)); } catch {}
};
const toggleSaved = id => { saved = saved.includes(id) ? saved.filter(x => x !== id) : [id, ...saved]; keepCopies(); };

/* ---- pieces ---- */
const link = x => `#r-${encodeURIComponent(x.id)}`;
const kick = (x, mixed) => `<p class="kick">${[mixed && LABEL[x.type], x.topic || x.kind].filter(Boolean).map((t, i) => i ? esc(t) : `<b>${esc(t)}</b>`).join(" · ")}${x.date && x.type !== "ideas" ? " · " + esc(date(x.date)) : ""}${x.author ? " · " + esc(x.author) : ""}</p>`;
const story = (x, mixed) => x.type === "facts" ? fact(x, mixed) : `<li><a href="${link(x)}">${kick(x, mixed)}<h3>${esc(x.title)}</h3>${x.deck ? `<p class="deck">${esc(x.deck)}</p>` : ""}</a></li>`;
const fact = (x, mixed) => `<li class="facts"><a href="${link(x)}"><strong${x.summary.length > 34 ? ' class="long"' : ""}>${figure(x.summary)}</strong><p>${esc(x.title)}</p>${kick(x, mixed)}</a></li>`;
const list = (a, cls = "", mixed) => `<ul class="list ${cls}">${a.map(x => story(x, mixed)).join("")}</ul>`;
const block = (title, href, more, html) => `<section><div class="bar"><h2>${title}</h2><a href="#${href}">${more}</a></div>${html}</section>`;
const norm = t => String(t).toLowerCase().replace(/[\u064b-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

/* ---- a filterable list page ---- */
const PAGE = 20, state = {};
function listPage(name, title, intro, items, filters) {
  const st = state[name] ??= { f: "", n: PAGE };
  const draw = () => {
    const a = st.f ? items.filter(filters.find(f => f[0] === st.f)[1]) : items;
    view.innerHTML = `<div class="wrap"><div class="head"><h1>${title}</h1><p>${intro}</p></div>
      <div class="chips" role="group" aria-label="تصفية"><button data-f="" aria-pressed="${!st.f}">الكل</button>${filters.map(f => `<button data-f="${esc(f[0])}" aria-pressed="${st.f === f[0]}">${esc(f[0])}</button>`).join("")}</div>
      ${a.length ? list(a.slice(0, st.n)) : '<p class="empty">لا مواد في هذا التصنيف بعد.</p>'}
      ${a.length > st.n ? `<button class="load">المزيد (${a.length - st.n})</button>` : ""}</div>`;
  };
  view.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.f !== undefined) { const x = view.querySelector(".chips").scrollLeft; st.f = b.dataset.f; st.n = PAGE; draw(); view.querySelector(".chips").scrollLeft = x; view.querySelector('[aria-pressed=true]').focus(); }
    else if (b.className === "load") { const from = st.n; st.n += PAGE; draw(); view.querySelectorAll(".list a")[from]?.focus({ preventScroll: true }); }
  };
  draw();
}
const topics = (items, max = 10) => { const c = {}; items.forEach(x => x.topic && (c[x.topic] = (c[x.topic] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, max).map(([t]) => [t, x => x.topic === t]); };

/* ---- views ---- */
const VIEWS = {
  async today() {
    const [meta, ex, qa, cr, fa, id] = await Promise.all(["meta", ...TYPES].map(get));
    const newest = ex.filter(x => x.added === ex[0]?.added);
    const lead = byId.get(meta.lead) || newest.sort((a, b) => (b.rank || 0) - (a.rank || 0))[0] || ex[0];
    const num = fa.find(x => /^قطر/.test(x.topic || "") && x.summary.length <= 16 && /\d/.test(x.summary) && !(x.reviewBy < today())) || fa[0];
    return () => {
      view.innerHTML = `<div class="lead"><a href="${link(lead)}"><p class="kick"><b>شرح اليوم</b> · عدد ${esc(date(meta.updated))}</p><h1>${esc(lead.title)}</h1>${lead.deck ? `<p class="deck">${esc(lead.deck)}</p>` : ""}<span class="more">اقرأ الشرح</span></a></div>
        <div class="wrap">
        ${block("قطر اليوم", "qatar", "كل الأخبار", list(qa.slice(0, 6), "cols"))}
        ${block("رقم اليوم", "numbers", "بنك الأرقام", `<a class="num" href="${link(num)}"><strong>${figure(num.summary)}</strong><span>${esc(num.title)}</span><small class="kick">${esc(num.outlet || "")}</small></a>`)}
        ${block("بلد يشرح بلداً", "world", "كل الزوايا", list(cr.slice(0, 4), "cols"))}
        ${block("من العالم", "world", "كل الشروح", list(ex.filter(x => x !== lead).slice(0, 6), "cols"))}
        ${block("من المكتبة", "library", "المكتبة", list(id.slice(0, 2), "cols"))}
        <footer>المحتوى رصد آلي يلخّص مصادره ويربط بها. ما راجعه محرر يحمل وسماً بذلك.</footer></div>`;
    };
  },
  async qatar() { const a = await get("qatar"); return () => listPage("qatar", "قطر", "ما يمس جيب الناس ويومهم في قطر، ولكل خبر مصدره.", a, topics(a)); },
  async world() {
    const [ex, cr] = await Promise.all([get("explainers"), get("crossings")]);
    const a = [...cr, ...ex].sort((x, y) => y.added.localeCompare(x.added));
    const regions = ["عربي", "آسيا", "أوروبا", "أمريكا", "أفريقيا", "أمريكا اللاتينية", "عالمي"].filter(r => ex.some(x => x.region === r));
    return () => listPage("world", "العالم", "أسئلة يومية عن المال من بلدان ولغات كثيرة، وزوايا تظهر حين نضع بلدين جنباً إلى جنب.", a, [["زوايا مركبة", x => x.type === "crossings"], ["تصلح لكل وقت", x => x.evergreen], ...regions.map(r => [r, x => x.region === r || !!x.places?.includes(r)])]);
  },
  async numbers() { const a = await get("facts"); return () => listPage("numbers", "الأرقام", "أرقام بتاريخها ومصدرها.", a, [["قطر", x => /قطر/.test(x.topic || "")], ["الخليج", x => /خليج|سعودي|كويت|إمارات|عُ?مان|بحرين/.test(x.topic || "")], ["العالم", x => !/قطر|خليج|سعودي|كويت|إمارات|عُ?مان|بحرين/.test(x.topic || "")]]); },
  async library() { const a = await get("ideas"); return () => listPage("library", "المكتبة", "كتب ومفاهيم ومفكرون، كل فكرة ببساطة ومعها مثال.", a, [["كتب", x => x.kind === "كتاب"], ["مفاهيم", x => x.kind === "مفهوم"], ["مفكرون", x => x.kind === "مفكر"]]); },
  async saved() {
    await Promise.all(TYPES.map(get));
    return () => { keepCopies(); const a = saved.map(find).filter(Boolean); view.innerHTML = `<div class="wrap"><div class="head"><h1>المحفوظات</h1><p>محفوظة على هذا الجهاز فقط.</p></div>${a.length ? list(a, "", true) : '<p class="empty">لم تحفظ شيئاً بعد. افتح أي مادة واضغط «حفظ».</p>'}</div>`; };
  },
  async search() {
    const all = (await Promise.all(TYPES.map(get))).flat();
    const st = state.search ??= { q: "" };
    const hay = state.hay ??= all.map(x => [norm([x.title, x.deck, x.topic, x.author, x.original].join(" ")), norm([x.summary, x.how, x.example, x.outlet].join(" "))]);
    return () => {
      view.innerHTML = `<div class="wrap"><div class="head"><h1>بحث</h1></div><input type="search" id="q" aria-label="ابحث في كل الأقسام" placeholder="إيجار، ذهب، قهوة…" autocomplete="off"><div id="hits" aria-live="polite"></div></div>`;
      const q = view.querySelector("#q"), hits = view.querySelector("#hits"); q.value = st.q;
      const run = () => {
        st.q = q.value; const w = norm(st.q).split(/\s+/).filter(Boolean);
        if (!w.length) { hits.innerHTML = '<p class="empty">ابحث في الشروح والأخبار والأرقام والأفكار معاً.</p>'; return; }
        const found = all.map((x, i) => [x, w.every(t => hay[i][0].includes(t)) ? 2 : w.every(t => (hay[i][0] + " " + hay[i][1]).includes(t)) ? 1 : 0]).filter(r => r[1]).sort((a, b) => b[1] - a[1] || b[0].added.localeCompare(a[0].added));
        hits.innerHTML = found.length ? `<p class="kick">${found.length} نتيجة${found.length > 40 ? "، تظهر أول 40" : ""}</p>${list(found.slice(0, 40).map(r => r[0]), "", true)}` : '<p class="empty">لا نتائج. جرّب كلمة أقصر.</p>';
      };
      q.oninput = run; run(); if (!st.q) q.focus();
    };
  }
};

async function reader(id) {
  if (!byId.has(id)) await Promise.all(TYPES.map(get));
  const x = find(id);
  if (!x) return () => { view.innerHTML = '<p class="empty">هذه المادة لم تعد متاحة. <a href="#today">عد إلى اليوم</a></p>'; };
  const peers = (await get(x.type)).filter(y => y !== x);
  const near = [...peers.filter(y => x.topic && y.topic === x.topic), ...peers.filter(y => !x.topic || y.topic !== x.topic)].slice(0, 3);
  const isFact = x.type === "facts", part = (h, t) => t ? `<h2>${h}</h2><p>${esc(t)}</p>` : "";
  return () => {
    const on = saved.includes(id);
    view.innerHTML = `<article><div class="acts"><button data-back><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>رجوع</button><button data-save aria-pressed="${on}"><svg viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4-6 4z"/></svg><span>${on ? "محفوظ" : "حفظ"}</span></button></div>
      ${kick(x, true)}<h1${isFact ? ' class="fact"' : ""}>${isFact ? figure(x.summary) : esc(x.title)}</h1>${x.deck ? `<p class="deck">${esc(x.deck)}</p>` : ""}
      <p class="body">${esc(isFact ? x.title : x.summary)}</p>
      ${x.how ? `<div class="how"><h2>لماذا يحدث هذا؟</h2><p>${esc(x.how)}</p></div>` : ""}
      ${part("مثال", x.example)}${part("ملاحظة", x.note)}
      ${x.original && x.original !== x.title ? part(x.type === "ideas" ? "الاسم الأصلي" : "عنوان المادة المرصودة", x.original) : ""}
      ${x.sources ? `<h2>المصادر</h2><div class="src">${x.sources.map(o => `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)}<small dir="ltr">${esc(new URL(o.url).hostname.replace(/^www\./, ""))}</small></a>`).join("")}</div>` : ""}
      ${isFact && x.reviewBy && x.reviewBy < today() ? `<p class="flag">قد يكون هذا الرقم تغيّر: كان موعد مراجعته ${esc(date(x.reviewBy))}.</p>` : ""}
      <p class="flag">${x.reviewed ? "راجعه محرر EcoSocia." : "رصد آلي غير مراجَع. ارجع إلى المصدر قبل الاعتماد عليه."}</p>
      <h2>اقرأ أيضاً</h2>${list(near)}</article>`;
    view.onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if ("back" in b.dataset) { if (depth > 0) history.back(); else location.hash = HOME[x.type]; }
      else { toggleSaved(id); const s = saved.includes(id); b.setAttribute("aria-pressed", s); b.lastElementChild.textContent = s ? "محفوظ" : "حفظ"; }
    };
  };
}

/* ---- routing: remembers scroll per view, so "back" returns to the same place ---- */
const scrolls = {}; let current = null, depth = 0, turn = 0, clicked = false, lastY = 0;
history.scrollRestoration = "manual";
document.addEventListener("click", e => { if (e.target.closest('a[href^="#"]')) clicked = true; });
async function route() {
  const h = location.hash.slice(1) || "today", mine = ++turn, first = current === null, byLink = clicked; clicked = false;
  if (!first) { scrolls[current] = lastY; depth = Math.max(0, depth + (byLink ? 1 : -1)); }
  const id = h.startsWith("r-") ? decodeURIComponent(h.slice(2)) : null, name = VIEWS[h] ? h : "today";
  let draw;
  try { draw = await (id ? reader(id) : VIEWS[name]()); }
  catch { draw = () => { view.innerHTML = '<p class="empty">تعذّر تحميل المحتوى. تحقق من الاتصال ثم أعد المحاولة.</p><button class="load" style="max-width:300px;margin-inline:auto">إعادة المحاولة</button>'; view.onclick = e => { if (e.target.closest("button")) route(); }; }; }
  if (mine !== turn) return;
  view.onclick = null; current = h; draw();
  const tab = id ? HOME[find(id)?.type] : name;
  document.querySelectorAll("#tabs a").forEach(a => a.getAttribute("href") === "#" + tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  view.classList.remove("in"); void view.offsetWidth; view.classList.add("in");
  scrollTo(0, !byLink && scrolls[h] || 0); lastY = scrollY;
  if (!first && name !== "search") view.focus({ preventScroll: true });
}
addEventListener("scroll", () => { lastY = scrollY; }, { passive: true });
addEventListener("hashchange", route);
route();

// Offline copy, where the host allows it (not inside a claude.ai page).
if (!document.getElementById("data-meta")) try { navigator.serviceWorker?.register("sw.js").catch(() => {}); } catch {}

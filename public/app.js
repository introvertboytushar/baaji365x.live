const $ = (s) => document.querySelector(s);
const WA = "8801898651877"; // অভিযোগ যাবে এই WhatsApp নম্বরে
const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const waNum = (p) => { p = String(p).replace(/\D/g, ""); return p.startsWith("0") ? "880" + p.slice(1) : p; };

let data = [], favs = new Set(), method = "all", flags = { on: false, ver: false, fav: false }, shown = 9;
try { favs = new Set(JSON.parse(localStorage.getItem("favs") || "[]")); } catch (e) {}

function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 1800);
}
const copy = (t) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject())
  .then(() => toast("কপি হয়েছে"), () => toast("কপি করা যায়নি"));

function methods() {
  const m = ["all", ...new Set(data.map((d) => d.method))];
  $("#methods").innerHTML = m.map((x) => `<button class="chip" data-m="${esc(x)}" aria-pressed="${x === method}">${x === "all" ? "সব মাধ্যম" : esc(x)}</button>`).join("");
}
function filtered() {
  const q = $("#q").value.trim().toLowerCase();
  const r = data.filter((d) =>
    (!q || [d.name, d.id, d.phone].some((v) => String(v).toLowerCase().includes(q))) &&
    (method === "all" || d.method === method) &&
    (!flags.on || d.online) && (!flags.ver || d.ver) && (!flags.fav || favs.has(d.id)));
  const s = $("#sort").value;
  r.sort((a, b) => s === "name" ? a.name.localeCompare(b.name, "bn") : s === "new" ? (b.t || 0) - (a.t || 0) : b.rating - a.rating);
  return r;
}
function render() {
  const r = filtered();
  $("#sTotal").textContent = bn(data.length);
  $("#sOn").textContent = bn(data.filter((d) => d.online).length);
  $("#sVer").textContent = bn(data.filter((d) => d.ver).length);
  $("#count").textContent = bn(r.length) + " জন এজেন্ট পাওয়া গেছে";
  $("#list").innerHTML = r.length ? r.slice(0, shown).map((d) => `
  <article class="card"><div class="top"><div class="av ${d.online ? "on" : ""}">${esc(d.name[0])}</div>
   <div><div class="nm">${esc(d.name)}${d.ver ? '<span class="ver">✔ ভেরিফাইড</span>' : ""}</div><div class="meta">${esc(d.id)} · ${d.online ? "অনলাইন" : "অফলাইন"}</div></div>
   <button class="fav" data-fav="${esc(d.id)}" aria-pressed="${favs.has(d.id)}" aria-label="ফেভারিট">★</button></div>
   <div class="tags"><span class="tag">${esc(d.method)}</span><span class="tag">⭐ ${bn(Number(d.rating).toFixed(1))}</span></div>
   <div class="info"><span>লেনদেন <b>${bn(d.deals)}</b></span><span>${esc(d.phone)}</span></div>${d.hours ? `<div class="meta">🕒 ${esc(d.hours)}</div>` : ""}
   <div class="acts"><a class="wa" target="_blank" rel="noopener" href="https://wa.me/${waNum(d.phone)}">WhatsApp</a>
   ${d.tg ? `<a class="tg" target="_blank" rel="noopener" href="https://t.me/${encodeURIComponent(d.tg)}">Telegram</a>` : `<a aria-disabled="true" style="opacity:.4;pointer-events:none">Telegram</a>`}
   <a href="tel:${esc(d.phone)}">কল</a><button data-copy="${esc(d.id)}">আইডি কপি</button><button data-share="${esc(d.id)}">শেয়ার</button><button data-report="${esc(d.id)}">⚠ অভিযোগ</button></div></article>`).join("")
    : `<div class="empty" style="grid-column:1/-1"><b>কোনো এজেন্ট পাওয়া যায়নি</b><br>অন্য নাম বা নম্বর দিয়ে খুঁজুন, অথবা ফিল্টার বাদ দিন।</div>`;
  $("#more").hidden = r.length <= shown;
}

async function load() {
  try {
    const r = await fetch("/api/agents");
    if (!r.ok) throw 0;
    data = await r.json();
  } catch (e) {
    if (!data.length) $("#list").innerHTML = `<div class="empty" style="grid-column:1/-1">তালিকা লোড করা যায়নি। একটু পরে আবার চেষ্টা করুন।</div>`;
    return;
  }
  methods(); render();
}

let tm;
$("#q").addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { shown = 9; render(); }, 120); });
$("#sort").onchange = () => { shown = 9; render(); };
$("#more").onclick = () => { shown += 9; render(); };
$("#theme").onclick = () => {
  const r = document.documentElement, dark = getComputedStyle(r).getPropertyValue("--bg").trim() === "#0a1122";
  r.dataset.theme = dark ? "light" : "dark";
};

document.addEventListener("click", (e) => {
  const c = e.target.closest("button"); if (!c) return;
  const D = c.dataset, a = D.copy || D.share || D.report ? data.find((x) => x.id === (D.copy || D.share || D.report)) : null;
  if (D.m) { method = D.m; shown = 9; methods(); render(); }
  if (D.f) { flags[D.f] = !flags[D.f]; c.setAttribute("aria-pressed", flags[D.f]); shown = 9; render(); }
  if (D.fav) { favs.has(D.fav) ? favs.delete(D.fav) : favs.add(D.fav); try { localStorage.setItem("favs", JSON.stringify([...favs])); } catch (x) {} render(); }
  if (D.copy) copy(D.copy);
  if (D.share && a) { const t = `${a.name} (${a.id}) ${a.phone}`; navigator.share ? navigator.share({ text: t }).catch(() => {}) : copy(t); }
  if (D.report && a) openCmp(a);
});

/* অভিযোগ -> WhatsApp */
function cmpMsg() {
  return `🚨 অভিযোগ\nএজেন্ট: ${$("#cAg").value.trim()}\nধরন: ${$("#cType").value}\nবিস্তারিত: ${$("#cDet").value.trim()}\nঅভিযোগকারী: ${$("#cMe").value.trim() || "উল্লেখ নেই"}`;
}
const cmpUpd = () => { $("#cSend").href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(cmpMsg()); };
function openCmp(a) {
  ["cAg", "cDet", "cMe"].forEach((i) => ($("#" + i).value = ""));
  if (a) $("#cAg").value = `${a.name} (${a.id}, ${a.phone})`;
  $("#cErr").textContent = ""; cmpUpd(); $("#cmpDlg").showModal();
}
$("#cmpForm").addEventListener("input", cmpUpd);
$("#cmpForm").addEventListener("submit", (e) => e.preventDefault());
$("#cCancel").onclick = () => $("#cmpDlg").close();
$("#cmpBtn").onclick = () => openCmp();
$("#cSend").addEventListener("click", (e) => {
  if (!$("#cAg").value.trim() || $("#cDet").value.trim().length < 10) {
    e.preventDefault(); $("#cErr").textContent = "এজেন্টের নাম/আইডি এবং কমপক্ষে ১০ অক্ষরের বিবরণ দিন।"; return;
  }
  setTimeout(() => { $("#cmpDlg").close(); toast("WhatsApp খুলছে…"); }, 300);
});

document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
load();

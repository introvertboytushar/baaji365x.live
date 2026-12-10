const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const bn = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const METHODS = ["bKash", "Nagad", "Rocket", "Upay", "Bank", "Other"];
let data = [], editing = null;

function toast(t) {
  const e = $("#toast"); e.textContent = t; e.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 2200);
}
async function api(path, opt = {}) {
  const r = await fetch(path, { credentials: "same-origin", ...opt, headers: { "Content-Type": "application/json", ...(opt.headers || {}) } });
  let j = {}; try { j = await r.json(); } catch (e) {}
  return { ok: r.ok, status: r.status, j };
}
function show(logged) { $("#loginBox").hidden = logged; $("#panel").hidden = !logged; $("#logout").hidden = !logged; }

async function load() {
  const r = await api("/api/agents?fresh=" + Date.now());
  if (r.ok) { data = r.j; render(); } else toast("লোড করা যায়নি");
}
async function save(msg = "সেভ হয়েছে — সাইটে লাইভ") {
  const r = await api("/api/agents", { method: "PUT", body: JSON.stringify({ agents: data }) });
  if (r.status === 401) { show(false); toast("সেশন শেষ। আবার লগইন করুন।"); return false; }
  if (!r.ok) { toast(r.j.error || "সেভ করা যায়নি"); await load(); return false; }
  toast(msg); return true;
}

function render() {
  const q = $("#aq").value.trim().toLowerCase();
  $("#sT").textContent = bn(data.length);
  $("#sO").textContent = bn(data.filter((d) => d.online).length);
  $("#sV").textContent = bn(data.filter((d) => d.ver).length);
  const list = data.filter((d) => !q || [d.name, d.id, d.phone].some((v) => String(v).toLowerCase().includes(q)));
  $("#rows").innerHTML = list.length ? list.map((d) => `
    <div class="rw"><div class="av ${d.online ? "on" : ""}">${esc(d.name[0])}</div>
      <div class="rm"><b>${esc(d.name)} ${d.ver ? '<span class="ver">✔ ভেরিফাইড</span>' : ""}</b>
        <span class="meta">${esc(d.id)} · ${esc(d.phone)} · ${esc(d.method)}${d.hours ? " · " + esc(d.hours) : ""}</span></div>
      <div class="ra">
        <button data-edit="${esc(d.id)}">এডিট</button>
        <button data-tv="${esc(d.id)}">${d.ver ? "ভেরিফাই বাদ" : "ভেরিফাই করুন"}</button>
        <button data-to="${esc(d.id)}">${d.online ? "অফলাইন করুন" : "অনলাইন করুন"}</button>
        <button class="danger" data-del="${esc(d.id)}">মুছুন</button>
      </div></div>`).join("")
    : `<div class="empty">কোনো এজেন্ট নেই। "+ নতুন এজেন্ট" বা CSV ইমপোর্ট দিয়ে যোগ করুন।</div>`;
}

/* লগইন / লগআউট */
$("#lf").addEventListener("submit", async (e) => {
  e.preventDefault(); $("#lerr").textContent = "";
  const r = await api("/api/login", { method: "POST", body: JSON.stringify({ password: $("#pw").value }) });
  if (!r.ok) return ($("#lerr").textContent = r.j.error || "লগইন ব্যর্থ");
  $("#pw").value = ""; show(true); load();
});
$("#logout").onclick = async () => { await api("/api/login", { method: "DELETE" }); data = []; show(false); };

/* এজেন্ট ফর্ম */
function openForm(a) {
  editing = a || null;
  const f = $("#ef"), el = f.elements; f.reset(); $("#eerr").textContent = "";
  $("#eh").textContent = a ? "এজেন্ট এডিট" : "নতুন এজেন্ট";
  if (a) {
    el.name.value = a.name; el.id.value = a.id; el.phone.value = a.phone; el.tg.value = a.tg || "";
    el.method.value = a.method; el.hours.value = a.hours || ""; el.rating.value = a.rating; el.deals.value = a.deals;
    el.ver.checked = !!a.ver; el.online.checked = !!a.online;
  }
  $("#ed").showModal();
}
$("#aNew").onclick = () => openForm();
$("#eCancel").onclick = () => $("#ed").close();
$("#ef").addEventListener("submit", async (e) => {
  e.preventDefault();
  const el = e.target.elements, id = el.id.value.trim(), phone = el.phone.value.replace(/[\s-]/g, "");
  if (!el.name.value.trim() || !id) return ($("#eerr").textContent = "নাম ও আইডি দিন।");
  if (!/^\+?\d{10,15}$/.test(phone)) return ($("#eerr").textContent = "সঠিক ফোন নম্বর দিন (01XXXXXXXXX)।");
  if (data.some((d) => d.id.toLowerCase() === id.toLowerCase() && d !== editing)) return ($("#eerr").textContent = "এই আইডি আগেই আছে।");
  const o = {
    name: el.name.value.trim(), id, phone, tg: el.tg.value.trim().replace(/^@/, ""), method: el.method.value,
    hours: el.hours.value.trim(), rating: Number(el.rating.value) || 0, deals: parseInt(el.deals.value, 10) || 0,
    ver: el.ver.checked, online: el.online.checked,
  };
  if (editing) Object.assign(editing, o); else data.push({ ...o, t: Date.now() });
  $("#ed").close(); render(); await save(editing ? "আপডেট হয়েছে — লাইভ" : "যোগ হয়েছে — লাইভ");
});

/* কার্ড বাটন */
$("#rows").addEventListener("click", async (e) => {
  const c = e.target.closest("button"); if (!c) return;
  const D = c.dataset, a = data.find((x) => x.id === (D.edit || D.tv || D.to || D.del)); if (!a) return;
  if (D.edit) return openForm(a);
  if (D.tv) a.ver = !a.ver;
  if (D.to) a.online = !a.online;
  if (D.del) {
    if (!confirm(`"${a.name}" (${a.id}) মুছে ফেলবেন?`)) return;
    data = data.filter((x) => x !== a);
  }
  render(); await save();
});
$("#aq").addEventListener("input", render);

/* CSV ইমপোর্ট */
$("#aImp").onclick = () => { $("#imErr").textContent = ""; $("#imTa").value = ""; $("#im").showModal(); };
$("#imCancel").onclick = () => $("#im").close();
$("#imf").addEventListener("submit", async (e) => {
  e.preventDefault(); let n = 0;
  $("#imTa").value.split(/\r?\n/).forEach((l) => {
    const [name, id, phone, tg, m, hours] = l.split(",").map((s) => (s || "").trim());
    if (!name || !id || name.toLowerCase() === "name" || !/^\+?\d{10,15}$/.test(phone || "")) return;
    if (data.some((d) => d.id.toLowerCase() === id.toLowerCase())) return;
    data.push({ name, id, phone, tg: (tg || "").replace(/^@/, ""), method: METHODS.includes(m) ? m : "bKash", hours: hours || "", rating: 4, deals: 0, ver: false, online: true, t: Date.now() + n });
    n++;
  });
  if (!n) return ($("#imErr").textContent = "কোনো সঠিক লাইন পাওয়া যায়নি (ফোন নম্বর ও আইডি দেখুন)।");
  $("#im").close(); render(); await save(bn(n) + " জন যোগ হয়েছে — লাইভ");
});

/* এক্সপোর্ট */
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("#aCsv").onclick = () => download("agents.csv",
  ["name,id,phone,telegram,method,hours", ...data.map((d) => [d.name, d.id, d.phone, d.tg || "", d.method, d.hours || ""].map((v) => String(v).replace(/,/g, " ")).join(","))].join("\n"), "text/csv");
$("#aJson").onclick = () => download("agents-backup.json", JSON.stringify(data, null, 2), "application/json");

$("#theme").onclick = () => {
  const r = document.documentElement, dark = getComputedStyle(r).getPropertyValue("--bg").trim() === "#0a1122";
  r.dataset.theme = dark ? "light" : "dark";
};

(async () => { const r = await api("/api/login"); if (r.j.admin) { show(true); load(); } else show(false); })();

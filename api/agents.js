const L = require("./_lib");

const METHODS = ["bKash", "Nagad", "Rocket", "Upay", "Bank", "Other"];

function clean(a) {
  if (!a || typeof a !== "object") return null;
  const s = (v, n) => String(v ?? "").trim().slice(0, n);
  const o = {
    name: s(a.name, 60),
    id: s(a.id, 30),
    phone: s(a.phone, 20).replace(/[\s-]/g, ""),
    tg: s(a.tg, 32).replace(/^@/, ""),
    method: METHODS.includes(a.method) ? a.method : "bKash",
    hours: s(a.hours, 30),
    rating: Math.min(5, Math.max(0, Number(a.rating) || 0)),
    deals: Math.max(0, parseInt(a.deals, 10) || 0),
    online: !!a.online,
    ver: !!a.ver,
    t: Number(a.t) || 0,
  };
  if (!o.name || !o.id) return null;
  if (!/^\+?\d{10,15}$/.test(o.phone)) return null;
  if (o.tg && !/^[A-Za-z0-9_]{3,32}$/.test(o.tg)) return null;
  return o;
}

module.exports = async (req, res) => {
  try {
    if (req.method === "GET") {
      const raw = await L.redis(["GET", "agents"]);
      res.setHeader("Cache-Control", "public, s-maxage=10, stale-while-revalidate=30");
      return res.status(200).json(raw ? JSON.parse(raw) : []);
    }

    if (req.method === "PUT") {
      if (!L.isAdmin(req)) return L.send(res, 401, { error: "লগইন করুন" });
      if (!String(req.headers["content-type"] || "").includes("application/json"))
        return L.send(res, 415, { error: "Invalid content type" });

      const list = req.body && req.body.agents;
      if (!Array.isArray(list) || list.length > 1000)
        return L.send(res, 400, { error: "ডেটা সঠিক নয়" });

      const out = [], seen = new Set();
      for (let i = 0; i < list.length; i++) {
        const c = clean(list[i]);
        if (!c) return L.send(res, 400, { error: `${i + 1} নম্বর এজেন্টের তথ্য সঠিক নয় (নাম, আইডি, ফোন দেখুন)` });
        const k = c.id.toLowerCase();
        if (seen.has(k)) return L.send(res, 400, { error: `আইডি "${c.id}" দুইবার আছে` });
        seen.add(k);
        out.push(c);
      }
      await L.redis(["SET", "agents", JSON.stringify(out)]);
      return L.send(res, 200, { ok: true, count: out.length });
    }

    return res.status(405).end();
  } catch (e) {
    return L.send(res, 500, { error: "সার্ভার সমস্যা। ডাটাবেস সংযোগ (Redis) ঠিক আছে কিনা দেখুন।" });
  }
};

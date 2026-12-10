const L = require("./_lib");

module.exports = async (req, res) => {
  // GET = লগইন আছে কিনা দেখা
  if (req.method === "GET") return L.send(res, 200, { admin: L.isAdmin(req) });

  // DELETE = লগআউট
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", L.cookie("", 0));
    return L.send(res, 200, { ok: true });
  }

  if (req.method !== "POST") return res.status(405).end();
  if (!L.PASS || !L.SECRET)
    return L.send(res, 500, { error: "সার্ভার সেটআপ অসম্পূর্ণ: ADMIN_PASSWORD ও SESSION_SECRET দিন।" });

  // ভুল পাসওয়ার্ড বারবার দিলে ১৫ মিনিটের জন্য ব্লক (প্রতি IP ৮ বার)
  const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim();
  const key = "rl:" + ip;
  try {
    const n = await L.redis(["INCR", key]);
    if (n === 1) await L.redis(["EXPIRE", key, 900]);
    if (n > 8) return L.send(res, 429, { error: "অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।" });
  } catch (e) {}

  const pw = String((req.body && req.body.password) || "");
  if (!L.safeEq(pw, L.PASS)) return L.send(res, 401, { error: "ভুল পাসওয়ার্ড" });

  try { await L.redis(["DEL", key]); } catch (e) {}
  res.setHeader("Set-Cookie", L.cookie(L.makeToken(), 8 * 3600));
  return L.send(res, 200, { ok: true });
};

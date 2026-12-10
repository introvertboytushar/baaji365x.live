const crypto = require("crypto");

const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const SECRET = process.env.SESSION_SECRET;
const PASS = process.env.ADMIN_PASSWORD;

async function redis(cmd) {
  const r = await fetch(DB_URL, {
    method: "POST",
    headers: { Authorization: "Bearer " + DB_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const safeEq = (a, b) => crypto.timingSafeEqual(sha(a), sha(b));
const hmac = (s) => crypto.createHmac("sha256", SECRET).update(String(s)).digest("hex");

function makeToken() {
  const exp = Date.now() + 8 * 3600 * 1000; // 8 ঘণ্টার সেশন
  return exp + "." + hmac(exp);
}

function isAdmin(req) {
  if (!SECRET) return false;
  const m = /(?:^|;\s*)sess=([^;]+)/.exec(req.headers.cookie || "");
  if (!m) return false;
  const [exp, sig] = m[1].split(".");
  return !!sig && Number(exp) > Date.now() && safeEq(sig, hmac(exp));
}

const cookie = (v, maxAge) =>
  `sess=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

function send(res, code, body) {
  res.setHeader("Cache-Control", "no-store");
  res.status(code).json(body);
}

module.exports = { redis, safeEq, makeToken, isAdmin, cookie, send, PASS, SECRET };

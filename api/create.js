const crypto = require("crypto");
const { Redis } = require("@upstash/redis");

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function generateId(length) {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CHARS[bytes[i] % CHARS.length];
  }
  return out;
}

function getRedis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Chỉ hỗ trợ phương thức POST." });
  }

  const redis = getRedis();
  if (!redis) {
    return res.status(500).json({
      error: "Chưa kết nối Upstash Redis trên Vercel. Hãy vào Storage -> Add -> Upstash Redis rồi Redeploy.",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const code = typeof body.code === "string" ? body.code : "";
    const includeKey = body.includeKey !== false;
    const rawLen = Number(body.length) || 16;
    const length = Math.min(32, Math.max(6, rawLen));

    if (!code.trim()) {
      return res.status(400).json({ error: "Vui lòng dán code trước khi tạo link." });
    }

    if (code.length > 500000) {
      return res.status(400).json({ error: "Code quá lớn (tối đa 500KB)." });
    }

    // Sinh mã ngẫu nhiên chỉ gồm CHỮ IN HOA và SỐ (A-Z, 0-9), không trùng lặp
    let id = "";
    let created = false;
    for (let attempt = 0; attempt < 20; attempt++) {
      id = generateId(length);
      const ok = await redis.set(`script:${id}`, code, { nx: true });
      if (ok === "OK") {
        created = true;
        break;
      }
    }

    if (!created) {
      return res.status(500).json({ error: "Không thể tạo mã không trùng, vui lòng thử lại." });
    }

    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const proto = req.headers["x-forwarded-proto"] || "https";
    const url = `${proto}://${host}/raw/${id}`;
    const loader = `loadstring(game:HttpGet("${url}"))()`;
    const loadstring = includeKey
      ? `ACTIVE_KEY = "" -- Leave it blank if not required\n${loader}`
      : loader;

    return res.status(200).json({ id, url, loadstring });
  } catch (err) {
    return res.status(500).json({ error: "Lỗi máy chủ khi lưu code." });
  }
};

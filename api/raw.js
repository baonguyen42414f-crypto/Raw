const { Redis } = require("@upstash/redis");

function getRedis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

module.exports = async (req, res) => {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  const id = String(req.query.id || "");
  if (!/^[A-Z0-9]{6,32}$/.test(id)) {
    return res.status(400).send("Invalid link ID.");
  }

  const redis = getRedis();
  if (!redis) {
    return res.status(500).send("Storage is not configured.");
  }

  const code = await redis.get(`script:${id}`);
  if (typeof code !== "string") {
    return res.status(404).send("Script not found.");
  }

  const userAgent = String(req.headers["user-agent"] || "");
  const accept = String(req.headers["accept"] || "");
  const secFetchMode = String(req.headers["sec-fetch-mode"] || "");

  // Chỉ coi là trình duyệt khi thực sự mở tab web (gửi text/html hoặc navigate),
  // tránh nhận nhầm Roblox / Delta HttpGet.
  const isBrowser =
    !/roblox/i.test(userAgent) &&
    (secFetchMode === "navigate" || accept.includes("text/html"));

  if (isBrowser) {
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const proto = req.headers["x-forwarded-proto"] || "https";
    const url = `${proto}://${host}/raw/${id}`;
    return res
      .status(200)
      .send(
        `This script is protected by Script Vault\n` +
          `You must run the script via this loadstring :\n\n` +
          `ACTIVE_KEY = "" -- Leave it blank if not required\n` +
          `loadstring(game:HttpGet("${url}"))()`
      );
  }

  return res.status(200).send(code);
};

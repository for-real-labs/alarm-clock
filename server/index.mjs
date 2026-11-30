import http from "node:http";
import { createHash } from "node:crypto";
import { validate, wave } from "./voice.mjs";
const buckets = new Map();
let inFlight = 0;
let day;
let dailyTotal = 0;
function reserve(request) {
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) {
    day = today;
    buckets.clear();
    dailyTotal = 0;
  }
  // The last hop in Railway's X-Forwarded-For chain is the connecting client.
  const ip = String(
    request.headers["x-forwarded-for"] ?? request.socket.remoteAddress
  )
    .split(",")
    .pop()
    .trim();
  const id = createHash("sha256")
    .update(today + ip)
    .digest("hex");
  if ((buckets.get(id) ?? 0) >= 8 || dailyTotal >= 60 || inFlight >= 3)
    return false;
  buckets.set(id, 1 + (buckets.get(id) ?? 0));
  dailyTotal++;
  return true;
}
const app = http.createServer(async (req, res) => {
  const reply = (status, message) => {
    res.writeHead(status, {
      "content-type": "application/json",
      "cache-control": "no-store",
    });
    res.end(JSON.stringify({ message }));
  };
  if (req.method === "GET" && req.url === "/health") return reply(200, "ok");
  if (req.method !== "POST" || req.url !== "/voice")
    return reply(404, "Unknown route.");
  let reserved = false;
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 2048) return reply(413, "Message is too long.");
      chunks.push(chunk);
    }
    let parsed;
    try {
      parsed = validate(JSON.parse(Buffer.concat(chunks).toString()));
    } catch {}
    if (!parsed)
      return reply(400, "Choose a voice and enter up to 120 characters.");
    if (!reserve(req))
      return reply(
        429,
        "Voice generation has reached its limit. Try again later or choose Chime."
      );
    inFlight++;
    reserved = true;
    const response = await fetch(
      "https://api.elevenlabs.io/v1/text-to-speech/" +
        parsed.voice +
        "?output_format=pcm_22050",
      {
        method: "POST",
        signal: AbortSignal.timeout(30000),
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          text: parsed.text,
          model_id: "eleven_flash_v2_5",
        }),
      }
    );
    if (!response.ok) {
      console.warn("Speech provider status", response.status);
      return reply(
        503,
        "Voice generation is temporarily unavailable. Try again or choose Chime."
      );
    }
    const audio = wave(Buffer.from(await response.arrayBuffer()));
    res.writeHead(200, {
      "content-type": "audio/wav",
      "cache-control": "no-store",
      "content-length": audio.length,
    });
    res.end(audio);
  } catch {
    if (!res.headersSent)
      reply(503, "Could not create this alarm sound. Try a shorter message.");
  } finally {
    if (reserved) inFlight--;
  }
});
app.requestTimeout = 35000;
app.listen(process.env.PORT || 8080, "0.0.0.0");

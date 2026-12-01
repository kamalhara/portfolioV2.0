import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";

const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = "user-read-currently-playing user-read-recently-played";

function readEnvLocal() {
  if (!fs.existsSync(".env.local")) return {};
  const entries = {};
  for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const idx = line.indexOf("=");
    if (idx > 0 && !line.trim().startsWith("#")) {
      entries[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return entries;
}

const localEnv = readEnvLocal();
const clientId =
  process.env.SPOTIFY_CLIENT_ID?.trim() || localEnv.SPOTIFY_CLIENT_ID || "";
const clientSecret =
  process.env.SPOTIFY_CLIENT_SECRET?.trim() ||
  localEnv.SPOTIFY_CLIENT_SECRET ||
  "";

if (!clientId || !clientSecret) {
  console.error(
    "Missing SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET in .env.local or environment.",
  );
  process.exit(1);
}

const state = crypto.randomBytes(16).toString("hex");
const authUrl = new URL("https://accounts.spotify.com/authorize");
authUrl.search = new URLSearchParams({
  client_id: clientId,
  response_type: "code",
  redirect_uri: REDIRECT_URI,
  scope: SCOPES,
  state,
}).toString();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end("Not found");
    return;
  }

  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");

  if (error || !code || returnedState !== state) {
    res
      .writeHead(400, { "Content-Type": "text/plain" })
      .end(`Authorization failed: ${error || "invalid state or code"}`);
    server.close();
    process.exit(1);
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
    }).toString(),
  });

  const payload = await tokenRes.json();
  if (!tokenRes.ok || !payload.refresh_token) {
    console.error("Failed to obtain refresh token:", payload);
    res
      .writeHead(500, { "Content-Type": "text/plain" })
      .end("Token exchange failed. Check your terminal.");
    server.close();
    process.exit(1);
  }

  console.log("\nAdd this to .env.local and Vercel Environment Variables:\n");
  console.log(`SPOTIFY_REFRESH_TOKEN=${payload.refresh_token}\n`);

  res
    .writeHead(200, { "Content-Type": "text/plain" })
    .end("Success! Copy SPOTIFY_REFRESH_TOKEN from your terminal.");
  server.close();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `1. Ensure Redirect URI in Spotify Dashboard is: ${REDIRECT_URI}`,
  );
  console.log(`2. Open this URL in your browser and approve:\n\n${authUrl}\n`);
});

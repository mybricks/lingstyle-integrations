#!/usr/bin/env node
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);

// ../shared/lingstyle/platform-origin.mjs
function getPlatformUrl() {
  const value = "https://lingstyle.ai";
  if (!value) throw new Error("\u8BF7\u8BBE\u7F6E\u73AF\u5883\u53D8\u91CF LINGSTYLE_PLATFORM_URL");
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("LINGSTYLE_PLATFORM_URL \u5FC5\u987B\u662F\u6709\u6548\u7684 HTTP(S) origin");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("LINGSTYLE_PLATFORM_URL \u5FC5\u987B\u662F\u6709\u6548\u7684 HTTP(S) origin");
  }
  return url.origin;
}

// ../shared/lingstyle/login.mjs
import http from "node:http";
import { randomInt } from "node:crypto";

// ../shared/lingstyle/auth.mjs
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
function credentialsPath() {
  return join(resolve(process.env.LINGSTYLE_DATA_DIR || join(homedir(), ".lingstyle")), "credentials.json");
}
async function readCredentials() {
  try {
    const value = JSON.parse(await readFile(credentialsPath(), "utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("\u51ED\u636E\u683C\u5F0F\u65E0\u6548");
    return value;
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
}
function parseExpiry(value, token) {
  if (value !== void 0 && value !== null && value !== "") {
    const n = Number(value);
    const time = Number.isFinite(n) ? n < 1e12 ? n * 1e3 : n : Date.parse(value);
    if (!Number.isFinite(time) || !Number.isFinite(new Date(time).getTime())) throw new Error("\u65E0\u6548\u7684\u8FC7\u671F\u65F6\u95F4");
    return new Date(time).toISOString();
  }
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return typeof payload.exp === "number" && Number.isFinite(payload.exp) ? new Date(payload.exp * 1e3).toISOString() : null;
  } catch {
    return null;
  }
}
async function saveCommunityToken(token, expiresAt) {
  if (typeof token !== "string" || !token.trim() || /[\r\n]/.test(token)) throw new Error("\u6388\u6743\u56DE\u8C03\u7F3A\u5C11\u6709\u6548 token");
  token = token.trim();
  const path = credentialsPath();
  await mkdir(dirname(path), { recursive: true, mode: 448 });
  const credentials = await readCredentials();
  credentials.community = { token, expiresAt: parseExpiry(expiresAt, token), updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(credentials, null, 2) + "\n", { mode: 384 });
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
  return { expiresAt: credentials.community.expiresAt };
}

// ../shared/lingstyle/login.mjs
var successPage = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>\u6388\u6743\u6210\u529F</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #f7f8fa; color: #1f2937; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
    main { width: 100%; max-width: 380px; padding: 40px 32px; border: 1px solid #e9edf2; border-radius: 16px; background: #fff; text-align: center; box-shadow: 0 8px 32px rgba(15, 23, 42, .06); }
    .check { display: grid; place-items: center; width: 48px; height: 48px; margin: 0 auto 20px; border-radius: 50%; background: #e9f8ef; color: #16803c; font-size: 25px; }
    h1 { margin: 0; font-size: 20px; font-weight: 600; }
    p { margin: 12px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6; }
  </style>
</head>
<body><main><div class="check" aria-hidden="true">\u2713</div><h1>\u6388\u6743\u6210\u529F</h1><p>\u5DF2\u83B7\u53D6 Lingstyle \u6388\u6743\uFF0C\u53EF\u4EE5\u5173\u95ED\u6B64\u9875\u9762\u5E76\u8FD4\u56DE\u5BF9\u8BDD\u3002</p></main></body>
</html>`;
async function startLogin({ authUrl } = {}) {
  const auth = new URL(authUrl || process.env.LINGSTYLE_AUTH_URL || "/oauth/authorize", getPlatformUrl());
  if (!["http:", "https:"].includes(auth.protocol)) throw new Error("\u6388\u6743\u9875\u9762\u5730\u5740\u65E0\u6548");
  const state = String(randomInt(0, 1e10)).padStart(10, "0");
  let settle;
  const done = new Promise((resolve2, reject) => {
    settle = { resolve: resolve2, reject };
  });
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    server.close();
    server.closeAllConnections?.();
  };
  const gracefulClose = () => {
    if (closed) return;
    closed = true;
    server.close();
  };
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (req.method !== "GET" || url.pathname !== "/callback") {
      res.writeHead(404).end();
      return;
    }
    if (url.searchParams.get("state") !== state) {
      res.writeHead(400).end("Invalid state");
      return;
    }
    if (url.searchParams.has("error")) {
      res.writeHead(400).end("Authorization failed");
      gracefulClose();
      settle.reject(new Error("Lingstyle \u6388\u6743\u5931\u8D25"));
      return;
    }
    try {
      const token = url.searchParams.get("token") || url.searchParams.get("access_token");
      let expiresAt = url.searchParams.get("expires_at");
      const expiresIn = url.searchParams.get("expires_in");
      if (!expiresAt && expiresIn != null) {
        const seconds = Number(expiresIn);
        if (!Number.isFinite(seconds) || seconds < 0) throw new Error("\u65E0\u6548\u7684\u8FC7\u671F\u65F6\u95F4");
        expiresAt = Date.now() + seconds * 1e3;
      }
      await saveCommunityToken(token, expiresAt);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(successPage);
      gracefulClose();
      settle.resolve();
    } catch (error) {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }).end("\u6388\u6743\u4FE1\u606F\u65E0\u6548\uFF0C\u8BF7\u91CD\u8BD5\u3002");
    }
  });
  await new Promise((resolve2, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve2);
  });
  auth.searchParams.set("type", "skill");
  auth.searchParams.set("redirect_uri", `http://127.0.0.1:${server.address().port}/callback`);
  auth.searchParams.set("state", state);
  return { url: auth.href, done, close };
}

// ../shared/lingstyle/scripts/login.mjs
async function main() {
  if (process.argv.length > 2) throw new Error("\u7528\u6CD5: node login.mjs");
  const session = await startLogin();
  console.log(JSON.stringify({ status: "waiting", url: session.url }));
  try {
    await session.done;
    console.log(JSON.stringify({ status: "authenticated" }));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

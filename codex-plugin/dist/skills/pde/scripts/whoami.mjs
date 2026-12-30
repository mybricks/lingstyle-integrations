#!/usr/bin/env node
import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);

// ../../../shared/lingstyle/platform-origin.mjs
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

// ../../../shared/lingstyle/auth.mjs
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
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
function communityCredential(credentials) {
  return credentials.community ?? credentials.mybricks;
}
async function platformRequest(path, { method = "GET", query, body, token, baseUrl = getPlatformUrl(), signal } = {}) {
  const base = new URL(baseUrl);
  if (!["https:", "http:"].includes(base.protocol)) throw new Error("\u65E0\u6548\u7684 Lingstyle \u670D\u52A1\u5730\u5740");
  const target = new URL(path, base);
  if (target.origin !== base.origin) throw new Error("\u65E0\u6548\u7684 Lingstyle \u63A5\u53E3\u5730\u5740");
  for (const [key, value] of Object.entries(query ?? {})) if (value !== void 0 && value !== null) target.searchParams.set(key, String(value));
  const response = await fetch(target, { method, headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...body === void 0 ? {} : { "Content-Type": "application/json" } }, ...body === void 0 ? {} : { body: JSON.stringify(body) }, signal: signal ?? AbortSignal.timeout(15e3), redirect: "error" });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail = typeof payload?.message === "string" ? payload.message : typeof payload?.msg === "string" ? payload.msg : "";
    const error = new Error(`Lingstyle \u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}${detail ? `\uFF1A${detail}` : ""}\uFF09`);
    error.status = response.status;
    throw error;
  }
  const result = await response.json();
  if (result?.code !== 1) throw new Error(`Lingstyle \u8BF7\u6C42\u5931\u8D25\uFF08${typeof result?.message === "string" ? result.message : typeof result?.msg === "string" ? result.msg : `code ${result?.code ?? "unknown"}`}\uFF09`);
  return result.data;
}

// ../../../shared/lingstyle/scripts/whoami.mjs
try {
  const credentials = await readCredentials();
  const token = communityCredential(credentials)?.token;
  if (typeof token !== "string" || !token) {
    console.log("Lingstyle\uFF1A\u672A\u767B\u5F55");
  } else {
    const user = await platformRequest("/paas/api/user/signed", { method: "POST", body: {}, token });
    if (!user || typeof user.id !== "string" && typeof user.id !== "number") throw new Error("Lingstyle \u8FD4\u56DE\u7684\u7528\u6237\u4FE1\u606F\u65E0\u6548");
    console.log(`Lingstyle\uFF1A\u5DF2\u767B\u5F55
\u7528\u6237\u540D\uFF1A${user.name || "\u672A\u8BBE\u7F6E"}
\u90AE\u7BB1\uFF1A${user.email || "\u672A\u8BBE\u7F6E"}
\u5934\u50CF\uFF1A${user.avatar || "\u672A\u8BBE\u7F6E"}`);
  }
} catch (error) {
  if (error.status === 401) console.log("Lingstyle\uFF1A\u767B\u5F55\u5DF2\u5931\u6548");
  else console.log(`Lingstyle\uFF1A\u65E0\u6CD5\u786E\u8BA4\u767B\u5F55\u72B6\u6001\uFF08${error.message}\uFF09`);
}

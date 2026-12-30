#!/usr/bin/env node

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

// ../../../shared/lingstyle/scripts/upgrade.mjs
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
var semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
async function localVersion() {
  const meta = JSON.parse(await readFile(new URL("meta.json", import.meta.url), "utf8"));
  if (meta.edition !== "public" || typeof meta.version !== "string" || !semver.test(meta.version)) throw new Error("\u672C\u5730\u7248\u672C\u4FE1\u606F\u65E0\u6548");
  return meta;
}
async function checkVersion({ version }) {
  const response = await fetch(new URL("/paas/api/skill/version", getPlatformUrl()), { headers: { accept: "application/json" }, signal: AbortSignal.timeout(15e3), redirect: "error" });
  if (!response.ok) throw new Error(`\u83B7\u53D6\u516C\u5F00\u7248\u7248\u672C\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
  const data = await response.json();
  if (typeof data?.version !== "string" || typeof data?.upgradeGuide !== "string") throw new Error("\u516C\u5F00\u7248\u7248\u672C\u4FE1\u606F\u65E0\u6548");
  const { version: latest, upgradeGuide } = data;
  if (typeof latest !== "string" || !semver.test(latest)) throw new Error("\u7EBF\u4E0A\u914D\u7F6E\u7F3A\u5C11\u6709\u6548\u7684\u7248\u672C\u53F7");
  const current = version.split(".").map(BigInt), online = latest.split(".").map(BigInt);
  const outdated = online.some((value, index) => value > current[index] && online.slice(0, index).every((part, i) => part === current[i]));
  return { outdated, upgradeGuide };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await checkVersion(await localVersion());
    console.log(result.outdated ? result.upgradeGuide : "\u5DF2\u662F\u6700\u65B0\u7248\u672C\u3002");
  } catch (error) {
    console.error(`\u68C0\u67E5\u66F4\u65B0\u5931\u8D25\uFF1A${error.message}`);
    process.exitCode = 1;
  }
}
export {
  checkVersion,
  localVersion
};

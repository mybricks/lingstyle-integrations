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
function credentialStatus(credential) {
  if (!credential || typeof credential.token !== "string" || !credential.token) return { status: "not_authenticated", expiresAt: null };
  const expiry = credential.expiresAt ? Date.parse(credential.expiresAt) : null;
  if (expiry !== null && !Number.isFinite(expiry)) return { status: "invalid", expiresAt: null };
  return { status: expiry !== null && expiry <= Date.now() ? "expired" : "authenticated", expiresAt: credential.expiresAt ?? null };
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

// ../../../shared/lingstyle/scripts/project.mjs
var args = process.argv.slice(2);
var communityProjectTypes = { workflow: "vibe.story", prototype: "vibe.page", design: "vibe.design", miniapp: "vibe.mini-program" };
var help = `\u7528\u6CD5\uFF1A
  node project.mjs project new --title \u9879\u76EE\u6807\u9898 [--type workflow|prototype|design|miniapp]
  node project.mjs project search [--title \u6807\u9898] [--id \u9879\u76EEID] [--page \u9875\u7801] [--page-size \u6BCF\u9875\u6570\u91CF]`;
function option(values, name) {
  const i = values.indexOf(name);
  if (i < 0) return void 0;
  if (!values[i + 1] || values[i + 1].startsWith("--")) throw new Error(`${name} \u9700\u8981\u53C2\u6570`);
  return values[i + 1];
}
function positiveInteger(value, fallback, name, max = Number.MAX_SAFE_INTEGER) {
  if (value === void 0) return fallback;
  const number = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1 || number > max) throw new Error(`${name} \u5FC5\u987B\u662F 1 \u5230 ${max} \u4E4B\u95F4\u7684\u6574\u6570`);
  return number;
}
function remoteUrl(path) {
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return null;
  const base = new URL(getPlatformUrl());
  const target = new URL(path, base);
  return target.origin === base.origin ? target.href : null;
}
function remoteSummary(item, path) {
  if (typeof item.id === "number" && !Number.isSafeInteger(item.id)) throw new Error("Lingstyle \u9879\u76EE ID \u8D85\u51FA\u5B89\u5168\u6574\u6570\u8303\u56F4");
  if (typeof item.id !== "string" && typeof item.id !== "number" || typeof item.name !== "string") throw new Error("Lingstyle \u8FD4\u56DE\u4E86\u65E0\u6548\u7684\u9879\u76EE\u4FE1\u606F");
  const id = String(item.id);
  const type = Object.entries(communityProjectTypes).find(([, extName]) => extName === item.extName)?.[0] ?? null;
  const groupId = item.extName === "group" ? id : item.groupId == null ? null : String(item.groupId);
  const group = groupId && Array.isArray(path) ? path.find((part) => part && String(part.id) === groupId) : null;
  const shared = !groupId && Array.isArray(path) && path[0]?.extName === "share";
  const space = groupId ? "group" : shared ? "shared" : "personal";
  const groupName = item.extName === "group" ? item.name : typeof group?.name === "string" ? group.name : null;
  return { id, projectId: id, title: item.name, type, url: remoteUrl(item.url), space, ...groupId ? { groupId, groupName } : {} };
}
async function withPreviews(token, items) {
  const missingGroups = items.filter((item) => item.groupId && !item.groupName);
  if (missingGroups.length) {
    try {
      const groups = await platformRequest("/paas/api/userGroup/getVisibleGroups", { token });
      if (!Array.isArray(groups)) throw new Error("\u534F\u4F5C\u7EC4\u5217\u8868\u8FD4\u56DE\u65E0\u6548\u6570\u636E");
      const names = new Map(groups.map((group) => [String(group.id), group.name]));
      for (const item of missingGroups) {
        const name = names.get(item.groupId);
        if (typeof name === "string" && name) item.groupName = name;
        else item.groupNameError = "\u672A\u83B7\u53D6\u5230\u534F\u4F5C\u7EC4\u540D\u79F0";
      }
    } catch (error) {
      for (const item of missingGroups) item.groupNameError = error.message;
    }
  }
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(8, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++];
      if (!item.type) continue;
      try {
        const file = await platformRequest("/paas/api/file/getFile", { token, query: { id: item.id } });
        if (typeof file?.icon !== "string" || !file.icon.trim()) continue;
        const url = new URL(file.icon, getPlatformUrl());
        if (["http:", "https:"].includes(url.protocol)) item.previewUrl = url.href;
      } catch (error) {
        item.previewError = error.message;
      }
    }
  }));
  return items;
}
function summaries(data) {
  return data.list.map((item, index) => remoteSummary(item, Array.isArray(data.path) ? data.path[index] : void 0));
}
async function remoteSearch(token, title, id, offset, limit) {
  if (id) {
    const chunk = 100;
    let cursor = 0;
    while (true) {
      const data2 = await platformRequest("/paas/api/workspace/globalSearch", { token, query: { name: title || "", limit: chunk, offset: cursor } });
      if (!Array.isArray(data2?.list)) throw new Error("Lingstyle \u641C\u7D22\u54CD\u5E94\u7F3A\u5C11\u9879\u76EE\u5217\u8868");
      const match = summaries(data2).find((item) => item.id.toLowerCase() === id);
      if (match) return { items: offset === 0 && limit > 0 ? await withPreviews(token, [match]) : [], total: 1, hasMore: false };
      if (data2.list.length < chunk) return { items: [], total: 0, hasMore: false };
      cursor += data2.list.length;
    }
  }
  if (limit === 0) return { items: [], total: null, hasMore: true };
  const data = await platformRequest("/paas/api/workspace/globalSearch", { token, query: { name: title || "", limit: limit + 1, offset } });
  if (!Array.isArray(data?.list)) throw new Error("Lingstyle \u641C\u7D22\u54CD\u5E94\u7F3A\u5C11\u9879\u76EE\u5217\u8868");
  const hasMore = data.list.length > limit;
  return { items: await withPreviews(token, summaries(data).slice(0, limit)), total: hasMore || offset > 0 && data.list.length === 0 ? null : offset + data.list.length, hasMore };
}
var community = {
  async token() {
    const credentials = await readCredentials(), credential = communityCredential(credentials), status = credentialStatus(credential);
    if (status.status !== "authenticated") throw new Error(status.status === "expired" ? "Lingstyle \u767B\u5F55\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55" : "Lingstyle \u5C1A\u672A\u767B\u5F55");
    return credential.token;
  },
  async search({ title, id, offset, limit }) {
    return remoteSearch(await this.token(), title, id, offset, limit);
  },
  async create(title, type) {
    const extName = communityProjectTypes[type];
    const created = await platformRequest("/paas/api/workspace/createFile", { method: "POST", token: await this.token(), body: { extName, parentId: null, groupId: null, name: title } });
    let item;
    try {
      item = remoteSummary({ id: created?.id, name: title, extName });
      if (typeof created?.conversationId === "number" && !Number.isSafeInteger(created.conversationId)) throw new Error("\u4F1A\u8BDD ID \u8D85\u51FA\u5B89\u5168\u6574\u6570\u8303\u56F4");
    } catch {
      throw new Error("Lingstyle \u9879\u76EE\u53EF\u80FD\u5DF2\u521B\u5EFA\uFF0C\u4F46\u8FD4\u56DE\u7684\u6807\u8BC6\u65E0\u6548\uFF1B\u8BF7\u5148\u641C\u7D22\u786E\u8BA4\uFF0C\u907F\u514D\u91CD\u590D\u521B\u5EFA");
    }
    return { ...item, url: remoteUrl(created?.url), ...created?.conversationId != null ? { conversationId: String(created.conversationId) } : {} };
  }
};
async function search(values) {
  const title = option(values, "--title")?.toLocaleLowerCase(), id = option(values, "--id")?.toLowerCase();
  const page = positiveInteger(option(values, "--page"), 1, "--page"), pageSize = positiveInteger(option(values, "--page-size"), 10, "--page-size", 100), offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(offset)) throw new Error("\u5206\u9875\u8D85\u51FA\u6709\u6548\u8303\u56F4");
  const remote = await community.search({ title, id, offset, limit: pageSize });
  return { projects: remote.items, total: remote.total, page, pageSize, hasMore: remote.hasMore };
}
try {
  const [group, action, ...rest] = args;
  let result;
  if (!group || ["help", "--help", "-h"].includes(group)) console.log(help);
  else if (group === "project" && action === "new") {
    const title = option(rest, "--title")?.trim();
    if (!title) throw new Error("\u9700\u8981 --title \u9879\u76EE\u6807\u9898");
    const type = option(rest, "--type") || "workflow";
    if (!Object.hasOwn(communityProjectTypes, type)) throw new Error("--type \u5FC5\u987B\u662F workflow\u3001prototype\u3001design \u6216 miniapp");
    result = await community.create(title, type);
  } else if (group === "project" && action === "search") result = await search(rest);
  else throw new Error(`\u672A\u77E5\u547D\u4EE4
${help}`);
  if (result) console.log(JSON.stringify(result));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

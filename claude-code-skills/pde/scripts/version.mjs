#!/usr/bin/env node
import { checkVersion, localVersion } from './upgrade.mjs';

try {
  const meta = await localVersion();
  console.log(meta.version);
  const result = await checkVersion(meta);
  if (result.outdated) console.log(result.upgradeGuide);
} catch (error) { console.error(`检查更新失败：${error.message}`); process.exitCode = 1; }

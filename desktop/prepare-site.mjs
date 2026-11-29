import { cp, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const desktopDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(desktopDir, "..");
const siteDir = path.join(desktopDir, "site");
const excluded = new Set([".git", ".github", "desktop", "node_modules"]);
await mkdir(siteDir, { recursive: true });

async function copyTree(from, to) {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) await copyTree(src, dest);
    else await cp(src, dest);
  }
}

await copyTree(rootDir, siteDir);
console.log("Copy Computer web pages staged for desktop.");

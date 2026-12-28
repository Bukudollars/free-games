// Run from apps/frontend. Never use the local source packs as the release manifest.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import assets from "../pages/runtime-assets.json" with { type: "json" };

function digest(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

const paths = Object.keys(assets);
for (const path of paths) assert.equal(digest(path), assets[path], `Unreviewed content in ${path}`);

if (process.argv.includes("--git")) {
  const files = execFileSync(
    "git",
    [
      "ls-files",
      "-co",
      "--exclude-standard",
      "-z",
      "--",
      "src/models",
      "src/animations",
      "assets",
      "public",
    ],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean);
  assert.deepEqual(
    files.sort(),
    [...paths, "assets/.gitignore", "public/credits.txt", "public/favicon.svg"].sort(),
    "Public Git candidates differ from the approved inventory",
  );
}

const output = "dist-pages";
const notices = readFileSync(`${output}/notices.txt`, "utf8");
assert(notices.includes("SIL OPEN FONT LICENSE") && notices.includes("The Babylon.js team"));
assert(
  readFileSync(`${output}/third-party-licenses.md`, "utf8").includes(
    "Lucide Icons and Contributors",
  ),
);
assert.equal(digest(`${output}/credits.txt`), digest("public/credits.txt"));
const remaining = new Set(paths);
for (const name of readdirSync(output, { recursive: true, withFileTypes: true })) {
  if (name.isDirectory()) continue;
  const file = name.name;
  const original = file.replace(/-[\w-]{8}(?=\.[^.]+$)/, "");
  if (file.endsWith(".woff2")) {
    assert.match(original, /^geist-[a-z-]+-wght-normal\.woff2$/);
    assert.equal(
      digest(`${name.parentPath}/${file}`),
      digest(`node_modules/@fontsource-variable/geist/files/${original}`),
    );
    continue;
  }
  if (
    /\.(js|css)$/.test(file) ||
    ["index.html", "favicon.svg", "credits.txt", "notices.txt", "third-party-licenses.md"].includes(
      file,
    )
  )
    continue;
  const source = paths.find((path) => basename(path) === original);
  assert(source && remaining.delete(source), `Unexpected Pages file: ${file}`);
  assert.equal(digest(`${name.parentPath}/${file}`), assets[source], `Changed Pages file: ${file}`);
}
assert.deepEqual([...remaining], [], "Missing approved assets");
console.log(`Verified ${paths.length} Pages assets against the reviewed inventory.`);

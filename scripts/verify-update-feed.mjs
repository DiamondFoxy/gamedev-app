import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const [, , repository, version, expectedPath] = process.argv;
assert.match(repository ?? "", /^[\w.-]+\/[\w.-]+$/);
assert.match(version ?? "", /^\d+\.\d+\.\d+$/);
const root = `https://github.com/${repository}/releases/`;
const expected = expectedPath && JSON.parse(readFileSync(expectedPath, "utf8"));

async function get(url, method = "GET") {
  const response = await fetch(url, {
    method,
    signal: AbortSignal.timeout(20_000),
  });
  assert.ok(response.ok, `${method} failed with ${response.status}: ${url}`);
  return response;
}

const response = await get(root + "latest/download/latest.json");
const feed = await response.json();
assert.equal(feed.version, version);
assert.ok(
  Number.isFinite(Date.parse(feed.pub_date)),
  "Invalid publication date",
);
if (expected) {
  assert.deepEqual(feed, expected, "Published feed differs from signed build");
  for (const key of ["windows-x86_64", "linux-x86_64", "linux-aarch64"])
    assert.ok(feed.platforms[key], `Missing platform alias: ${key}`);
}
for (const key of [
  "windows-x86_64-nsis",
  "windows-x86_64-msi",
  "linux-x86_64-appimage",
  "linux-aarch64-appimage",
])
  assert.ok(feed.platforms[key], `Missing signed platform: ${key}`);

const releasePrefix = root + `download/v${version}/`;
const urls = new Set();
for (const [key, entry] of Object.entries(feed.platforms)) {
  assert.ok(entry.url?.startsWith(releasePrefix), `Invalid URL for ${key}`);
  assert.match(entry.url.slice(releasePrefix.length), /^[\w.-]+$/);
  assert.match(
    Buffer.from(entry.signature, "base64").toString("utf8"),
    /^untrusted comment:/,
    `Invalid signature envelope for ${key}`,
  );
  urls.add(entry.url);
}
const downloadsPath =
  expectedPath && join(dirname(expectedPath), "update.json");
if (downloadsPath && existsSync(downloadsPath)) {
  const downloadsResponse = await get(root + "latest/download/update.json");
  const downloaded = await downloadsResponse.json();
  assert.deepEqual(downloaded, JSON.parse(readFileSync(downloadsPath, "utf8")));
  assert.equal(downloaded.version, version);
  for (const key of [
    "windows-portable-x86_64",
    "debian-x86_64",
    "debian-aarch64",
    "android",
  ]) {
    const entry = downloaded.downloads[key];
    assert.ok(
      entry?.url.startsWith(releasePrefix),
      `Invalid download for ${key}`,
    );
    assert.match(entry.url.slice(releasePrefix.length), /^[\w.-]+$/);
    assert.match(entry.sha256, /^[a-f\d]{64}$/);
    urls.add(entry.url);
  }
}
await Promise.all([...urls].map((url) => get(url, "HEAD")));
console.log(`Verified latest v${version} and ${urls.size} release asset URLs.`);

// Verifies that a song added on the WebDAV server appears in the library
// without a restart, and that the app is told to refresh its cache.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import { makeHost } from "./host.mjs";

// A tiny in-memory WebDAV server: PROPFIND returns the current folder tree.
const files = new Map();
const props = (path, item) => `<d:response>
  <d:href>/dav${path}</d:href>
  <d:propstat><d:prop>
    <d:resourcetype>${item.dir ? "<d:collection/>" : ""}</d:resourcetype>
    <d:getcontentlength>${item.size}</d:getcontentlength>
    <d:getlastmodified>${item.modified}</d:getlastmodified>
  </d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
</d:response>`;

let server, settings, invalidations;
before(async () => {
  files.set("/", { dir: true, size: 0, modified: "Mon, 01 Jan 2026 00:00:00 GMT" });
  files.set("/Song A.mp3", {
    dir: false, size: 1024, modified: "Mon, 01 Jan 2026 00:00:00 GMT",
    // A minimal MP3 with no tags: the plugin falls back to the filename.
    data: Buffer.from("ID3\x03\x00\x00\x00\x00\x00\x00"),
  });
  server = createServer((req, res) => {
    if (req.method === "PROPFIND") {
      const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\/dav/, "") || "/";
      const prefix = path === "/" ? "/" : path + "/";
      const entries = [...files.entries()]
        .filter(([p]) => p !== path && (path === "/" ? !p.slice(1).includes("/") : p.startsWith(prefix) && !p.slice(prefix.length).includes("/")))
        .map(([p, item]) => props(p, item));
      res.writeHead(207, { "Content-Type": "application/xml" });
      res.end(`<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">${props(path, files.get(path) || { dir: true })}${entries.join("")}</d:multistatus>`);
      return;
    }
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\/dav/, "");
    const item = files.get(path);
    if (!item) { res.writeHead(404); res.end(); return; }
    const range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || "");
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Number(range[2]) : item.data.length - 1;
    res.writeHead(206, { "Content-Type": "audio/mpeg", "Content-Range": `bytes ${start}-${end}/${item.data.length}` });
    res.end(item.data.subarray(start, end + 1));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  settings = { server: `http://127.0.0.1:${server.address().port}/dav`, username: "", password: "" };
});

after(() => server?.close());

test("a new file on the server is picked up and the app is told to refresh", async () => {
  makeHost(settings);
  invalidations = [];
  globalThis.host.cache = { invalidate: (paths) => invalidations.push(paths) };
  const p = await import("../index.js");
  p._setCheckInterval(0);
  await p.account();
  await p._scanning();

  let tracks = (await p.library({ kind: "tracks" })).tracks;
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].name, "Song A");
  assert.equal(invalidations.length, 1);

  // Simulate a song uploaded on the 123pan side, then ask the library again.
  files.set("/Song B.mp3", {
    dir: false, size: 1024, modified: "Tue, 02 Jan 2026 00:00:00 GMT",
    data: Buffer.from("ID3\x03\x00\x00\x00\x00\x00\x00"),
  });
  const rescan = p._scanning();
  tracks = (await p.library({ kind: "tracks" })).tracks;
  assert.equal(tracks.length, 2, "the newly added song should appear without restarting");
  await rescan;
  assert.ok(invalidations.some((x) => Array.isArray(x) && x.includes("library")), "the app should be told to refresh the library");
});

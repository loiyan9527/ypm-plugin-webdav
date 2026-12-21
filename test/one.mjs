import { makeHost } from "./host.mjs";
const settings = {"server":"https://webdav.123pan.cn/webdav","username":"17719093937","password":"lneexblv"};
makeHost(settings);
const dav = await import("../dav.js");
const tagsLib = await import("../tags.js");
const util = await import("../util.js");
const c = dav.config();
const path = process.argv[2];
console.log("path:", path);
const r = new dav.Reader(c, path, 0);
try {
  // size=0 让 Reader 从第一个 range 推断
  const meta = await tagsLib.readTags(r, util.extOf(path));
  console.log("OK", JSON.stringify({title:meta.title, ms:meta.duration, artists:meta.artists}, null, 2));
} catch (e) {
  console.log("FAILED", e.message, "code=", e.code, "\n", (e.stack||"").split("\n").slice(1,5).join("\n"));
}

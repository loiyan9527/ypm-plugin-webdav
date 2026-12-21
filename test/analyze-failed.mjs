import fs from "node:fs";
import { makeHost } from "./host.mjs";
const settings = {"server":"https://webdav.123pan.cn/webdav","username":"17719093937","password":"lneexblv"};
makeHost(settings);
const dav = await import("../dav.js");
const tagsLib = await import("../tags.js");
const util = await import("../util.js");
const c = dav.config();
const idx = JSON.parse(fs.readFileSync("C:/Users/ly/AppData/Roaming/YesPlayMusic/plugin-data/yesplaymusic.123pan/files/index.json","utf8"));
const failed = Object.entries(idx.files).filter(([k,v]) => v.r === 3);
console.log("failed count", failed.length);
for (const [path, e] of failed.slice(0, 5)) {
  console.log("\n---", path, "size", e.s);
  const r = new dav.Reader(c, path, e.s);
  try {
    const meta = await tagsLib.readTags(r, util.extOf(path));
    console.log("OK", JSON.stringify({title:meta.title, ms:meta.duration}));
  } catch (err) {
    console.log("FAILED:", err.message, "| code", err.code || "-");
  }
}

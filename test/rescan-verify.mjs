// 离线验证：复制应用当前索引，只重读其中失败(r=3)的歌，看重试后成功率。
import fs from "node:fs";
import { makeHost } from "./host.mjs";
const settings = {"server":"https://webdav.123pan.cn/webdav","username":"17719093937","password":"lneexblv"};
const dataDir = makeHost(settings);
// 把应用生成的索引复制到测试 dataDir
const src = "C:/Users/ly/AppData/Roaming/YesPlayMusic/plugin-data/yesplaymusic.123pan/files/index.json";
const dst = dataDir + "/files/index.json";
fs.mkdirSync(dataDir + "/files", {recursive:true});
fs.copyFileSync(src, dst);
const dav = await import("../dav.js");
const tagsLib = await import("../tags.js");
const util = await import("../util.js");
const c = dav.config();
const idx = JSON.parse(fs.readFileSync(src,"utf8"));
const failed = Object.entries(idx.files).filter(([k,v]) => v.r === 3);
console.log("failed before:", failed.length);
let ok = 0, stillFail = 0;
const nap = ms => new Promise(r=>setTimeout(r,ms));
// 串行 + 小并发
const queue = [...failed];
await Promise.all(Array.from({length:2}, async () => {
  while (queue.length) {
    const [path, e] = queue.shift();
    let done = false;
    for (let a=0; a<3 && !done; a++) {
      try {
        const r = new dav.Reader(c, path, e.s);
        const meta = await tagsLib.readTags(r, util.extOf(path));
        if (meta.title || meta.duration) { ok++; done = true; }
      } catch (err) { if (a<2) await nap(400*(a+1)); }
    }
    if (!done) stillFail++;
  }
}));
console.log("fixed:", ok, "still failed:", stillFail);

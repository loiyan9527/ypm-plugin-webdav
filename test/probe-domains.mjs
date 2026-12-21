// 抽样整个曲库，统计文件请求 302 跳转到的 CDN 域名集合。
// 用于确定 permissions.network 白名单要覆盖哪些域名。
import fs from "node:fs";
import { makeHost } from "./host.mjs";
const settings = {
  server: "https://webdav.123pan.cn/webdav",
  username: process.env.YPM_USER || "17719093937",
  password: process.env.YPM_PASS || "lneexblv",
};
makeHost(settings);
const dav = await import("../dav.js");
const c = dav.config();

const src = "C:/Users/ly/AppData/Roaming/YesPlayMusic/plugin-data/yesplaymusic.123pan/files/index.json";
const idx = JSON.parse(fs.readFileSync(src, "utf8"));
const paths = Object.keys(idx.files);
console.log("曲库总数:", paths.length);

// 均匀抽样：按排序后的路径每隔 N 取一个，覆盖不同艺人/目录
const N = Math.min(60, paths.length);
const step = Math.floor(paths.length / N);
const sample = [];
for (let i = 0; i < paths.length && sample.length < N; i += step) sample.push(paths[i]);
console.log("抽样数:", sample.length);

const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const hosts = new Map();
let done = 0, fail = 0;
const queue = [...sample];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const p = queue.shift();
      try {
        const loc = await dav.locate(c, p);
        const h = new URL(loc.url).host;
        hosts.set(h, (hosts.get(h) || 0) + 1);
      } catch {
        fail++;
      }
      done++;
      if (done % 10 === 0) await nap(200);
    }
  }),
);
console.log("\n跳转目标域名 (host -> 次数):");
for (const [h, n] of [...hosts].sort((a, b) => b[1] - a[1])) console.log("  ", h, n);
console.log("\n失败:", fail);
console.log("不同域名数:", hosts.size);
// 提取父域
const parents = new Set();
for (const h of hosts.keys()) {
  const parts = h.split(".");
  parents.add(parts.slice(-2).join("."));
}
console.log("父域集合:", [...parents].join(", "));

// 用真实 123pan 账号验证：跟随 CDN 跳转后能否读到标签、时长、歌词。
// 配置从环境变量读取，避免把账号密码写进文件：
//   YPM_SERVER=https://webdav.123pan.cn/webdav YPM_USER=手机号 YPM_PASS=... node test/verify.mjs
// 快速模式只验证单首歌的标签读取；设 VERIFY_FULL=1 再做全量扫描（较慢）。
import path from "node:path";
import { fileURLToPath } from "node:url";
import { makeHost } from "./host.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const settings = {
  server: process.env.YPM_SERVER || "https://webdav.123pan.cn/webdav",
  username: process.env.YPM_USER || "",
  password: process.env.YPM_PASS || "",
};
if (!settings.username || !settings.password) {
  throw new Error("请设置环境变量 YPM_USER 和 YPM_PASS");
}
const dataDir = path.join(here, "_verify-data");
makeHost(settings, dataDir);

const dav = await import("../dav.js");
const tags = await import("../tags.js");
const util = await import("../util.js");

const c = dav.config();
console.log("server:", c.base);

console.log("\n[1] PROPFIND 根目录");
const root = await dav.list(c, "/");
console.log("  文件夹", root.filter((e) => e.dir).length, "音频", root.filter((e) => !e.dir && util.audioTypes[util.extOf(e.name)]).length);

console.log("\n[2] 跟随 302 读取一首歌的文件头标签");
let song = root.find((e) => !e.dir && /\.(flac|mp3|m4a)$/i.test(e.name));
if (!song) {
  for (const d of root.filter((e) => e.dir).slice(0, 12)) {
    const items = await dav.list(c, d.path);
    song = items.find((e) => !e.dir && /\.(flac|mp3|m4a)$/i.test(e.name));
    if (!song) {
      for (const sub of items.filter((e) => e.dir).slice(0, 3)) {
        const deep = await dav.list(c, sub.path);
        song = deep.find((e) => !e.dir && /\.(flac|mp3|m4a)$/i.test(e.name));
        if (song) break;
      }
    }
    if (song) break;
  }
}
if (!song) throw new Error("没有找到音频文件");
console.log("  文件:", song.name, "size:", song.size);
const head = await new dav.Reader(c, song.path, song.size).read(0, 256 << 10);
console.log("  读到字节:", head.length);
const meta = await tags.readTags(new dav.Reader(c, song.path, song.size), util.extOf(song.path));
console.log("  解析结果:", JSON.stringify({
  title: meta.title, artists: meta.artists, album: meta.album,
  year: meta.year, duration: meta.duration, picture: !!meta.picture,
}, null, 2));

if (process.env.VERIFY_FULL === "1") {
  console.log("\n[3] 完整扫描（较慢）");
  const p = await import("../index.js");
  await p.account();
  const scanning = p._scanning();
  if (scanning) await scanning;
  const lib = await p.library({ kind: "tracks" });
  console.log("  曲目数:", lib.tracks.length,
    "有时长:", lib.tracks.filter((t) => t.duration > 0).length,
    "有封面:", lib.tracks.filter((t) => t.album?.imageUrl).length);
  if (lib.tracks.length) {
    const lyr = await p.lyrics({ id: lib.tracks[0].id });
    console.log("  歌词:", lib.tracks[0].name, "-> lrc 长度", (lyr.lrc || "").length);
  }
} else {
  console.log("\n[3] 已跳过全量扫描（设 VERIFY_FULL=1 开启）");
}

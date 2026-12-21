// 安全检查：验证跨站跳转时 WebDAV 密码是否会泄露到第三方主机。
// 起两个本地服务器：A 模拟 123pan WebDAV，B 模拟 CDN，记录收到的 Authorization。
import http from "node:http";
import { makeHost } from "./host.mjs";

const A = 18081, B = 18082;
const seen = []; // B 收到的所有请求

const serverB = http.createServer((req, res) => {
  seen.push({ url: req.url, authorization: req.headers.authorization || null });
  res.writeHead(206, {
    "Content-Range": "bytes 0-9/1000",
    "Content-Type": "application/octet-stream",
  });
  res.end(Buffer.alloc(10, 0x41));
});

const serverA = http.createServer((req, res) => {
  // 所有请求都 302 到 B（模拟 123pan 的文件跳转；也用来测 PROPFIND 被跳转的情形）
  res.writeHead(302, { Location: `http://127.0.0.1:${B}/cdn/target` });
  res.end();
});

await new Promise((r) => serverB.listen(B, "127.0.0.1", r));
await new Promise((r) => serverA.listen(A, "127.0.0.1", r));

makeHost({ server: `http://127.0.0.1:${A}`, username: "USER_NAME", password: "SECRET_PASSWORD" });

const dav = await import("../dav.js");
const c = dav.config();
console.log("config origin:", c.origin, "auth set:", !!c.auth);

// 1) ranged()：文件读取跳转
try { await dav.ranged(c, "/song.mp3", [0, 9]); } catch (e) { console.log("ranged err:", e.message); }
console.log("\n[1] ranged() 跨站跳转后，CDN 收到的 Authorization:");
console.log("   ", seen.length ? seen[seen.length - 1].authorization : "无请求");
console.log("    期望: null（密码不应到达 CDN）");

seen.length = 0;
// 2) locate()：播放地址解析跳转
try {
  const loc = await dav.locate(c, "/song.mp3");
  console.log("\n[2] locate() 返回给播放器的地址:", loc.url);
  console.log("    返回给播放器的 headers:", loc.headers || "（无）");
} catch (e) { console.log("locate err:", e.message); }
console.log("    CDN 收到的 Authorization:", seen.length ? seen[seen.length - 1].authorization : "无请求");

seen.length = 0;
// 3) list()/request()：PROPFIND 若被跳转（默认 fetch 行为）
try { await dav.list(c, "/"); } catch (e) { console.log("list err:", e.message); }
console.log("\n[3] list()/PROPFIND 跨站跳转后，目标收到的 Authorization:");
console.log("   ", seen.length ? seen[seen.length - 1].authorization : "无请求（跟随跳转失败或未跟）");
console.log("    期望: null（若这里是 Basic... 则说明 PROPFIND 会泄露密码）");

serverA.close();
serverB.close();

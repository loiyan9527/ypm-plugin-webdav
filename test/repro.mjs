import { makeHost } from "./host.mjs";
const settings = {"server":"https://webdav.123pan.cn/webdav","username":"17719093937","password":"lneexblv"};
makeHost(settings);
const p = await import("../index.js");
try {
  const acc = await p.account();
  console.log("ACCOUNT OK", acc);
} catch (e) {
  console.log("ACCOUNT FAILED", e.code || "", e.message, (e.stack||"").split("\n").slice(1,4).join("\n"));
}

# 123pan WebDAV for YesPlayMusic

基于 YesPlayMusic 官方 WebDAV 插件改造，专门适配 **123pan 官方 WebDAV**（`https://webdav.123pan.cn/webdav`）。

官方插件读不到 123pan 的歌曲信息，是因为 123pan 对文件请求返回 302 跳转到外部 CDN（`*.cjjd19.com`），而官方插件只允许访问配置里的服务器，遇到跨站跳转就放弃读取标签。本插件会跟随这个跳转、用 Range 请求只读文件头/尾部的标签字节，因此能正常显示：

- 歌曲名、歌手、专辑、年份、碟号、曲号
- **时长**（官方版全是 0）
- 内嵌封面 / 文件夹封面
- 内嵌歌词 / 同名 `.lrc`（含 `.trans.lrc` 翻译，UTF-8 或 GBK）

播放、搜索、专辑页、艺人页与官方版一致。

## 安装

在 YesPlayMusic 里打开 **设置 → 插件 → 安装插件**，粘贴：

```
github.com/loiyan9527/ypm-plugin-webdav
```

安装后在 **设置 → 插件 →「音乐来源」** 里切换到 **123pan WebDAV**。

这个链接会跟随仓库的最新 Release 安装；插件也支持自动更新（在插件设置里打开「自动更新」即可）。

## 配置

在 **设置 → 插件 → 123pan WebDAV → ⋯ → 插件设置…** 填写：

- **WebDAV 地址**：`https://webdav.123pan.cn/webdav`（可写到音乐所在的子目录）
- **手机号**：123pan 账号
- **WebDAV 密码**：在 123pan 网页端「设置 → WebDAV」里查看/开启后得到的密码

填完点「测试连接」，能看到文件夹数和歌曲数后即可。首次扫描需要几分钟（逐首读取标签），扫完曲库会逐步显示完整。

## 权限说明

网络权限是明确白名单，不用通配 `*`：

```json
"network": ["{setting:server}", "webdav.123pan.cn", "*.cjjd19.com", "*.123pan.cn", "*.123295.com"]
```

- `{setting:server}` / `webdav.123pan.cn`：你在设置里填的 WebDAV 服务器。
- `*.cjjd19.com`：123pan 文件下载跳转到的 CDN。抽样 60 首全部落在 `数字-v3.pd1.cjjd19.com` 这个父域下。
- `*.123pan.cn`、`*.123295.com`：备用，覆盖 123pan 偶发的其它下载域名。

凭据（手机号/密码）只会发给配置里的 WebDAV 服务器，**不会**发给跳转后的 CDN。

> 框架限制：YesPlayMusic 的 `permissions.network` 是安装时静态声明的，不能在运行时按用户设置动态增减。如果将来 123pan 更换了 CDN 父域，需要维护者更新 `plugin.json` 并发新版本。

## 已知限制

- 每次扫描会对每首歌发一个 302 请求（123pan 的机制，无法省略），但标签读取只传几十 KB，不会下载整首歌。
- 若某首歌跳转失败（网络问题或临时链接过期），该首会退回按文件名显示，播放不受影响。
- 更换 123pan 账号后需要点「测试连接」触发重新扫描。
- 首次扫描并发受 123pan 限流影响，插件已做低并发 + 重试；个别失败的点「测试连接」重扫即可补齐。

## 开发

从源码开发时，把本目录软链接到插件目录（`%APPDATA%\YesPlayMusic\plugins\yesplaymusic.123pan`），改完在设置里点「重新加载」。

发布新版本：先改 `plugin.json` 的 `version`，再发一个 tag 与之一致的 GitHub Release（`v0.1.2` 或 `0.1.2` 均可），最好附带一个把插件文件打包在**最外层**的 zip。

## 许可

MIT

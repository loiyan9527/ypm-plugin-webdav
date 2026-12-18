# 123pan WebDAV for YesPlayMusic

English · [简体中文](README.zh-CN.md)

A fork of the official YesPlayMusic WebDAV plugin, adapted specifically for **123pan's official WebDAV** (`https://webdav.123pan.cn/webdav`).

The official plugin can't read 123pan song info because 123pan answers file requests with a 302 redirect to an external CDN (`*.cjjd19.com`), and the official plugin refuses to follow cross-origin redirects. This plugin follows the redirect and uses Range requests to read just the tag bytes, so it shows:

- Title, artists, album, year, disc, track number
- **Duration** (always 0 in the official plugin)
- Embedded / folder cover art
- Embedded lyrics / matching `.lrc` files (UTF-8 or GBK)

Playback, search, album and artist pages are the same as the official plugin.

## Installation

In YesPlayMusic open **Settings → Plugins → Install Plugin** and paste:

```
github.com/loiyan9527/ypm-plugin-webdav
```

Then switch to **123pan WebDAV** under **Settings → Plugins → Music source**.

This link follows the repo's latest Release; the plugin also supports auto-update (enable it in the plugin settings).

## Configuration

In **Settings → Plugins → 123pan WebDAV → ⋯ → Plugin settings…**, fill in:

- **WebDAV address**: `https://webdav.123pan.cn/webdav` (optionally a subfolder)
- **Username**: your 123pan phone number
- **Password**: the WebDAV password from 123pan's web settings

Press **Test connection**. The first scan takes a few minutes; the library fills in as tags are read.

## Permissions

A explicit whitelist is used instead of the wildcard `*`:

```json
"network": ["{setting:server}", "webdav.123pan.cn", "*.cjjd19.com", "*.123pan.cn", "*.123295.com"]
```

Credentials are only sent to the configured WebDAV server, **never** to the redirect target.

## Known limitations

- Each file needs a 302 request (123pan's behavior), but only a few KB are transferred to read tags.
- If a redirect fails, that track falls back to its file name; playback is unaffected.
- The first scan uses low concurrency and retries to cope with 123pan rate limits; press Test connection again to fill in any misses.

## Development

To develop from source, symlink this directory into the plugin directory (`%APPDATA%\YesPlayMusic\plugins\yesplaymusic.123pan`) and press Reload in settings.

To release: bump `version` in `plugin.json`, then publish a GitHub Release with a matching tag (`v0.1.2` or `0.1.2`), ideally with a zip containing the plugin files at the top level.

## License

MIT

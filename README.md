<div align="center">

<img src="assets/icons/icon.png" alt="Sleeping Cat" width="104" height="104" />

# Sleeping Cat

**Your own music library, everywhere. A modern self-hosted player for Navidrome, Jellyfin and OpenSubsonic servers.**

[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-blue.svg)](./LICENSE)
[![Electron](https://img.shields.io/badge/electron-43-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![Platform: Linux](https://img.shields.io/badge/platform-linux-FCC624?logo=linux&logoColor=black)](https://github.com/KingOfBansieon/sleeping-Cat-client/releases)

</div>

---

Sleeping Cat connects to your own music server and gives you a fast, keyboard friendly desktop client for it: browse the library, build playlists, follow lyrics, and keep the music playing when the network is gone. It is a continuation of [Feishin](https://github.com/jeffvli/feishin), rebuilt around a full offline mode.

## Features

### Library

- Albums, album artists, artists, genres and playlists (including Navidrome smart playlists)
- Internet radio stations
- Full text search across the whole library
- Favorites and ratings, synced with the server

### Playback

- MPV backend (bundled or custom binary, EQ and audio filters) or web audio backend
- Crossfade with selectable style and duration
- Synchronized and unsynchronized lyrics, with translation providers
- Scrobbling to your server and to ListenBrainz; listens are queued locally and submitted later when the network is back
- MPRIS on Linux, DLNA renderers, Discord rich presence

### Offline mode

- Download albums, artists, tracks or whole playlists, artwork included
- The full library keeps working without a server: home, library pages, album and artist detail pages, playlists and search all fall back to the local index
- Downloads page with live queue (pause/resume/cancel), per-track progress and storage overview
- Covers are stored next to the tracks and backfilled automatically when the server returns
- When the server is unreachable the app switches to offline mode by itself and lands on the home page
- ListenBrainz scrobbles from offline playback are stored encrypted on disk and retried until they go through

### Remote control

- Optional web remote on your LAN (configurable port, password protected, loopback-only without a password) to control playback from your phone

### Interface

- 33 bundled themes plus custom themes and custom CSS
- Light and dark palettes, round artist artwork, sticky headers, compact and expanded playerbar
- Butterchurn and AudioMotion visualizers
- Translated into 39 languages

### Security

- Sandboxed renderer with context isolation, no Node in the page, strict CSP
- Credentials and tokens stored encrypted in the OS keychain, never in plain text
- Hardened builds: Electron fuses (no RunAsNode, asar integrity validation, cookie encryption), no production sourcemaps shipped

## Screenshots

<a href="./media/preview_home.png"><img src="./media/preview_home.png" alt="Home screen with explore, newly added releases and round artist artwork" width="49.5%"/></a> <a href="./media/preview_album_artist_detail.png"><img src="./media/preview_album_artist_detail.png" alt="Album artist detail with discography and favourite songs" width="49.5%"/></a>

<a href="./media/preview_album_detail.png"><img src="./media/preview_album_detail.png" alt="Album detail with multi disc track list and metadata" width="49.5%"/></a> <a href="./media/preview_downloads.png"><img src="./media/preview_downloads.png" alt="Downloads page with offline albums, artists and tracks" width="49.5%"/></a>

## Installation

Grab the latest build from the [releases](https://github.com/KingOfBansieon/sleeping-Cat-client/releases) page:

- **Linux**: `Sleeping-Cat-linux-x86_64.AppImage`, `.deb` or `.tar.xz`

> The AppImage ships its own runtime. If your distribution blocks FUSE, run it with `--appimage-extract-and-run`, or install `libfuse2`. `chmod +x` the file and start it from a terminal to see the log if anything goes wrong.

## Build from source

Fair warning: an AI wrote most of this code, so treat the internals with care. (:

Requirements: Node.js 22 or newer, pnpm 10 or newer, and the usual Electron build dependencies for your platform.

```bash
git clone https://github.com/KingOfBansieon/sleeping-Cat-client.git
cd sleeping-Cat-client
pnpm install
pnpm run dev              # development, hot reloaded renderer
pnpm run package:linux    # AppImage + deb + tar.xz for Linux
pnpm run package:dev      # unpacked production build
```

Useful scripts: `pnpm run lint` (typecheck + ESLint + Stylelint), `pnpm run test` (unit tests), `pnpm run build` (electron + remote web build).

## Credits

Sleeping Cat stands on the shoulders of [Feishin](https://github.com/jeffvli/feishin), [Sonixd](https://github.com/jeffvli/sonixd) and [Navidrome](https://github.com/navidrome/navidrome).

## License

[GNU General Public License v3.0](./LICENSE)

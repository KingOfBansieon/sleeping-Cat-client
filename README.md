<div align="center">

<img src="assets/icons/icon.png" alt="Sleeping Cat" width="104" height="104" />

# Sleeping Cat

**Your own music library, everywhere. A modern self-hosted player for Navidrome and Jellyfin.**

</div>

---

Sleeping Cat connects to your Navidrome or Jellyfin server and gives you a fast, keyboard friendly desktop client for it: browse your library, build playlists, follow lyrics and keep the music playing when the network is gone. It is a vibe coded continuation of [Feishin](https://github.com/jeffvli/feishin).

## Features

| Library | Playback |
| --- | --- |
| Albums, tracks, artists and genres | MPV or web player backend |
| Playlists and Navidrome smart playlists | Crossfade with selectable style and duration |
| Radio stations | Synchronized and unsynchronized lyrics |
| Full text search across the library | Scrobbling to your server and ListenBrainz |

| Downloads | Interface |
| --- | --- |
| Download albums, artists, tracks and playlists | 33 bundled themes plus custom themes |
| Full offline library with covers, even when the server is unreachable | Round artist artwork, sticky headers, compact and expanded playerbar |
| Download queue with live progress and storage overview | Light and dark palettes, translated into 39 languages |

- **Offline first**: every download is indexed locally, so your library keeps working on a plane, a train or when your server is asleep.
- **Server agnostic**: one client for servers that speak Navidrome or Jellyfin.

## Screenshots

<a href="./media/preview_home.png"><img src="./media/preview_home.png" alt="Home screen with explore, newly added releases and round artist artwork" width="49.5%"/></a> <a href="./media/preview_album_artist_detail.png"><img src="./media/preview_album_artist_detail.png" alt="Album artist detail with discography and favourite songs" width="49.5%"/></a>

<a href="./media/preview_album_detail.png"><img src="./media/preview_album_detail.png" alt="Album detail with multi disc track list and metadata" width="49.5%"/></a> <a href="./media/preview_downloads.png"><img src="./media/preview_downloads.png" alt="Downloads page with offline albums, artists and tracks" width="49.5%"/></a>

## Installation

Grab the build for your platform from the [latest release](https://github.com/KingOfBansieon/sleeping-Cat-client/releases):

- **Linux**: `Sleeping-Cat-linux-x86_64.AppImage` 
- **Windows**: maybe in the future

> The AppImage ships its own runtime. If your distribution blocks it, `chmod +x` the file and start it from a terminal to see the log.

## Build from source

Fair warning: an AI wrote most of this code, so treat the internals with care. (:

Requirements: Node.js 22 or newer, pnpm 10 or newer, and the usual Electron build dependencies for your platform.

```bash
git clone https://github.com/KingOfBansieon/sleeping-Cat-client.git
cd Sleeping-Cat
pnpm install
pnpm run dev          # development, hot reloaded renderer
pnpm run package:dev  # unpacked production build
pnpm run package      # installable artifacts for the current platform
```

Useful scripts: `pnpm run lint` (typecheck, ESLint, Stylelint), `pnpm run typecheck`, `pnpm run build`.

## Credits

Sleeping Cat stands on the shoulders of [Feishin](https://github.com/jeffvli/feishin), [Sonixd](https://github.com/jeffvli/sonixd), [Navidrome](https://github.com/navidrome/navidrome).

## License

[GNU General Public License v3.0](./LICENSE)

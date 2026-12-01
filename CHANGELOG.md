# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-11-30

### Changed

- The README reads cleaner: punctuation, typos, screenshot rows and one sentence about the AI written code instead of a shouting heading

### Fixed

- Finished ListenBrainz listens are submitted again. The threshold read a millisecond duration as seconds, so it waited for the 4 minute cap on every track, and the payload declared a thousand times the real length
- A rejected ListenBrainz payload no longer blocks the listens behind it, and the token stays out of the log
- Playing an album without a downloaded copy reports that instead of waiting ten seconds in silence

### Removed

- The bundled usage analytics, its settings section and the CSP exception for its host
- Windows and web build targets, the alpha and beta release channels, the winget publisher, the stale bot, the macOS entitlements, the leftover Docker nginx config and the Feishin branded assets

## [0.2.2] - 2026-11-30

### Added

- Offline mode switch under Settings > Downloads, so the app can stay on the downloaded library even while the server is reachable
- Sync covers button, plus an automatic cover refill once the server answers again
- The about section of an artist profile is filled from ListenBrainz and Wikipedia while the server is gone
- Favorites are stored on the device when the server is unreachable and synced back once it returns

### Changed

- ListenBrainz listens are queued in the main process, survive a restart, retry with backoff and show their status in the settings
- Album and artist pages resolve from the offline index first instead of waiting for a request that cannot succeed
- Album artwork on the downloads page comes from the local copies before the server

### Fixed

- Clicking an album cover on an artist profile left the album page in a loading state offline, so playback never started
- Related artists showed empty placeholder tiles on an artist profile offline
- Playing an album without a downloaded copy waited ten seconds before it failed silently

## [0.2.1] - 2026-11-29

### Fixed

- Downloads no longer make the app unresponsive: progress is rate limited to one update per track and interval instead of one per chunk
- The downloads page no longer re-renders its whole album, artist and track list on every progress update
- Three downloads run in parallel, which roughly triples the download throughput
- Album covers are downloaded once per cover instead of once per track, and a shared cover is only removed when no track uses it
- The offline index is kept in memory instead of being re-read and rewritten for every finished track and every audio range request

## [0.2.0] - 2026-11-29

### Added

- Offline downloads for albums, artists, tracks and playlists, including cover art
- Downloads page with offline albums, artists and tracks, a download queue with live progress and a storage overview
- Downloads settings tab to pick the download folder and manage stored files
- Home setting to show artists as a row of round artwork
- Offline routes for home, albums, artists and tracks when the server is unreachable

### Changed

- Album, artist and playlist artwork share the same rounded corners across the app
- README rewritten with current screenshots

### Removed

- Docker image and compose setup
- Legacy context menu download action in favour of the offline download action

## [0.1.0]

- Initial Sleeping Cat release

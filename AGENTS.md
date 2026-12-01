## General guidelines

- Never use the em dash "—". Use plain dash "-" instead.
- On an explicit commit request: `git add` the changes, run `pnpm lint:staged`, then commit. It lints only staged TS/TSX/CSS/SCSS via eslint+stylelint and auto-fixes; typecheck runs in CI (`test.yml`), not locally. Do not stage or run it outside a commit request.

## Agent skills

### Issue tracker

Issues live as markdown under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `CONTEXT.md` + `docs/adr/`. See `docs/agents/domain.md`.

### Architecture

Process boundaries (main / preload / renderer / remote, `window.api`, import rules): read `docs/agents/architecture.md` when crossing processes or builds.

### API

Server library data layer (controller, query keys, normalize): read `docs/agents/api.md` when adding or changing fetches, mutations, or backend mapping. Upstream OpenAPI links inside that doc — fetch only as a last resort when in-repo types/controllers are insufficient.

### Mantine

Wrapped UI lives under `/@/shared/components` and `/@/shared/hooks`. Read `docs/agents/mantine.md` only when debugging those wrappers or adding a new wrapped component/hook.

### Frontend

Renderer UI (imports, composition, CSS Modules, theme, i18n/icons/toasts/modals, Zustand): read `docs/agents/frontend.md` when writing or changing frontend UI, styles, or client state.

### Logging

App logging (renderer `logger` / main `log`): read `docs/agents/logging.md` when adding or changing diagnosable code paths — failures, fallbacks, engine/connection lifecycle.

### Commits

Conventional Commits + allowed scopes: read `docs/agents/commits.md` when writing a commit message. Enforced by commitlint in CI.

## Brand

Client name is Sleeping Cat. Version lives only in `package.json` (`version`, currently `0.2.1`); `scripts/update-app-stream.mjs` copies it into `org.kingofbansieon.sleepingcat.metainfo.xml` during a Linux build, so never edit the metainfo version by hand.

### Palette

Single source is `src/shared/styles/palette.css`, imported at the top of `src/shared/styles/global.css`. Three groups:

| Group | Variables | Use |
|---|---|---|
| Base | `--color-1`, `--color-2`, `--color-3` | analogous background colors: `#040621`, `#100421`, `#1f0421` |
| Accent | `--color-accent-50` .. `--color-accent-950` | `#f1e8fc` `#d7c0f7` `#be98f2` `#a570ed` `#8b49e8` `#7221e4` `#5e18c0` `#4a1398` `#370e70` `#230948` `#100421` |
| Neutral | `--color-neutral-50` .. `--color-neutral-950` | `#100421` `#191429` `#241e32` `#2e293b` `#393545` `#45404e` `#504d58` `#5c5962` `#68666c` `#747376` `#808080` |

The accent and neutral ramps both run 50..950, so the variables are namespaced. Do not add a second `--color-500`; pick a group prefix.

Default UI color is `#100421`, written as `rgb(16, 4, 33)` because the accent setting validates `rgb()` strings:

- `accent` default in `src/renderer/store/settings.store.ts`
- `primary` in `src/shared/themes/default.ts` and `src/shared/themes/default-dark/default-dark.ts`
- `--color-accent-default` in the palette

Changing the accent in Settings overrides all three at runtime.

### Theme

Shipped default is `Sleeping Cat Dark`: `src/shared/themes/sleeping-cat-dark/sleeping-cat-dark.ts`, registered in `app-theme.ts`, first entry of `THEME_DATA` and the default for `theme` and `themeDark`.

It maps the palette onto the theme contract: background `--color-2`, background-alternate `--color-1`, surface `--color-neutral-100`, foreground and white `--color-accent-50`, muted foreground `--color-accent-200`, primary `--color-accent-500`, state-info `--color-accent-400`, scrollbars `--color-accent-300` with alpha. Error, success and warning stay semantic and untouched.

The settings migration `version < 35` moves installs that still sit on `defaultDark` to the new theme. Never rename the persisted value `sleepingCatDark`, and bump the store version whenever a new migration is added.

### Icons

`assets/icons/` holds one PNG per size plus `icon.png` (copy of `512x512.png`). Tray and window icon come from `icons/icon.png`, the window bar imports `icons/32x32.png`.

Regenerate every size from one square source image:

```sh
for size in 16 24 32 48 64 72 96 128 256 512; do
    magick source.png -background none -resize ${size}x${size} -depth 8 -strip "${size}x${size}.png"
done
cp 512x512.png icon.png
```

## Working mode

Ponytail (lazy senior / YAGNI ladder) on coding tasks. See the `ponytail` skill.

### ListenBrainz

`src/renderer/features/listenbrainz/use-listenbrainz.ts` (mounted next to `ScrobbleHook` in `audio-players.tsx`) decides what counts as a listen: `playing_now` when a track starts, `single` when it hit the ListenBrainz threshold (50% or 4 min) before the next track starts or playback switches. `QueueSong.duration` is milliseconds. The submission itself goes through `src/main/features/core/listenbrainz`, which keeps undeliverable listens on disk for the rest of the session and retries them; a 4xx other than 429 is dropped, 5xx and network errors are retried. Config lives in `playback.listenBrainz` (`enabled`, `token`, `instanceUrl`) and is edited in General > ListenBrainz; the token is stored in the local settings file in plain text. Do not confuse it with `general.listenBrainz`, which only toggles the external links to listenbrainz.org in the UI.

### Offline playback

Downloads live in `src/main/features/core/offline/index.ts`. The index is a plain JSON file (`index.json`) inside the download folder, which defaults to `<userData>/offline` and can be changed through the `offline_folder` electron-store key. The renderer resolves a stream URL at download time and hands it to the main process, so a later transcode change does not affect a file that is already on disk. Files are served back to the audio element over the privileged `feishin://offline/<key>` scheme, because the CSP blocks `file:`. mpv gets the absolute path instead, it is a native process. The renderer keeps the index in `features/offline/offline-store.ts` and always plays the local file when an item exists. The switch `general.offlineMode` (Settings > Downloads) forces that behaviour even while the server answers. The Downloads page works without the server, that is why the no-network screen links to it. Artwork is stored next to the track as `<key>.cover.<ext>` and served over `feishin://cover/<key>`; older downloads get theirs backfilled by `offline-fetch-covers` when the page opens. The page itself mirrors the home layout with an albums and an artists carousel plus a track list. The home page has a configurable `HomeItem.ARTISTS` row (circular artwork) and its carousels fall back to the offline index, so home keeps working without a server. Album and artist cards open the regular detail routes; there the queries fall back to the offline index via `features/offline/offline-queries.ts` when the server fails, and `fetchSongsByItemType` falls back to downloaded copies so the header play buttons work without a server. Downloads store `albumArtistId` so artist cards can use the server artist image instead of an album cover.

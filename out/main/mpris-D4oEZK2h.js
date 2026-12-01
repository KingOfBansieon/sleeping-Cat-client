"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const require$$0 = require("electron");
const Player = require("mpris-service");
const index = require("./index.js");
const log = require("electron-log/main");
const mprisPlayer = Player({
  desktopEntry: "org.kingofbansieon.sleepingcat",
  identity: "Sleeping Cat",
  maximumRate: 1,
  minimumRate: 1,
  name: "Sleeping Cat",
  rate: 1,
  supportedInterfaces: ["player"],
  supportedMimeTypes: ["audio/mpeg", "application/ogg"],
  supportedUriSchemes: ["file"]
});
mprisPlayer.on("quit", () => {
  process.exit();
});
const hasData = () => {
  return mprisPlayer.metadata && !!mprisPlayer.metadata["mpris:trackid"];
};
mprisPlayer.on("stop", () => {
  index.getMainWindow()?.webContents.send("renderer-player-stop");
  mprisPlayer.playbackStatus = "Paused";
});
mprisPlayer.on("pause", () => {
  if (!hasData()) return;
  index.getMainWindow()?.webContents.send("renderer-player-pause");
  mprisPlayer.playbackStatus = "Paused";
});
mprisPlayer.on("play", () => {
  if (!hasData()) return;
  index.getMainWindow()?.webContents.send("renderer-player-play");
  mprisPlayer.playbackStatus = "Playing";
});
mprisPlayer.on("playpause", () => {
  if (!hasData()) return;
  index.getMainWindow()?.webContents.send("renderer-player-play-pause");
  if (mprisPlayer.playbackStatus !== "Playing") {
    mprisPlayer.playbackStatus = "Playing";
  } else {
    mprisPlayer.playbackStatus = "Paused";
  }
});
mprisPlayer.on("next", () => {
  if (!hasData()) return;
  index.getMainWindow()?.webContents.send("renderer-player-next");
  if (mprisPlayer.playbackStatus !== "Playing") {
    mprisPlayer.playbackStatus = "Playing";
  }
});
mprisPlayer.on("previous", () => {
  if (!hasData()) return;
  index.getMainWindow()?.webContents.send("renderer-player-previous");
  if (mprisPlayer.playbackStatus !== "Playing") {
    mprisPlayer.playbackStatus = Player.PLAYBACK_STATUS_PLAYING;
  }
});
mprisPlayer.on("volume", (vol) => {
  let volume = Math.round(vol * 100);
  if (volume > 100) {
    volume = 100;
  } else if (volume < 0) {
    volume = 0;
  }
  index.getMainWindow()?.webContents.send("request-volume", {
    volume
  });
  mprisPlayer.volume = volume / 100;
});
mprisPlayer.on("shuffle", (event) => {
  index.getMainWindow()?.webContents.send("mpris-request-toggle-shuffle", { shuffle: event });
  mprisPlayer.shuffle = event;
});
mprisPlayer.on("loopStatus", (event) => {
  index.getMainWindow()?.webContents.send("mpris-request-toggle-repeat", { repeat: event });
  mprisPlayer.loopStatus = event;
});
mprisPlayer.on("position", (event) => {
  index.getMainWindow()?.webContents.send("request-position", {
    position: event.position / 1e6
  });
});
mprisPlayer.on("seek", (event) => {
  index.getMainWindow()?.webContents.send("request-seek", {
    offset: event / 1e6
  });
});
mprisPlayer.on("raise", () => {
  index.showMainWindow();
});
require$$0.ipcMain.on("update-position", (_event, arg) => {
  mprisPlayer.getPosition = () => arg * 1e6;
});
require$$0.ipcMain.on("update-seek", (_event, arg) => {
  mprisPlayer.seeked(arg * 1e6);
});
require$$0.ipcMain.on("update-volume", (_event, volume) => {
  mprisPlayer.volume = Number(volume) / 100;
});
require$$0.ipcMain.on("update-playback", (_event, status) => {
  mprisPlayer.playbackStatus = status === index.PlayerStatus.PLAYING ? "Playing" : status === index.PlayerStatus.STOPPED ? "Stopped" : "Paused";
});
const REPEAT_TO_MPRIS = {
  [index.PlayerRepeat.ALL]: "Playlist",
  [index.PlayerRepeat.NONE]: "None",
  [index.PlayerRepeat.ONE]: "Track"
};
require$$0.ipcMain.on("update-repeat", (_event, arg) => {
  mprisPlayer.loopStatus = REPEAT_TO_MPRIS[arg];
});
require$$0.ipcMain.on("update-shuffle", (_event, shuffle) => {
  mprisPlayer.shuffle = shuffle;
});
require$$0.ipcMain.on("update-lyrics", (_event, lyrics) => {
  mprisPlayer.metadata["xesam:asText"] = lyrics;
});
require$$0.ipcMain.on(
  "update-song",
  (_event, song, imageUrl) => {
    try {
      if (!song?.id) {
        mprisPlayer.metadata = {};
        return;
      }
      if (song._serverId === "") {
        mprisPlayer.metadata = {
          "mpris:trackid": mprisPlayer.objectPath(`track/radio`),
          "xesam:album": song.album || null,
          "xesam:artist": song.artists?.length ? song.artists.map((artist) => artist.name) : null,
          "xesam:title": song.name || null
        };
        return;
      }
      mprisPlayer.metadata = {
        "mpris:artUrl": imageUrl || null,
        "mpris:length": song.duration ? Math.round((song.duration || 0) * 1e3) : null,
        "mpris:trackid": song.id ? mprisPlayer.objectPath(`track/${song.id?.replace("-", "")}`) : "",
        "xesam:album": song.album || null,
        "xesam:albumArtist": song.albumArtists?.length ? song.albumArtists.map((artist) => artist.name) : null,
        "xesam:artist": song.artists?.length ? song.artists.map((artist) => artist.name) : null,
        "xesam:audioBpm": song.bpm,
        // Comment is a `list of strings` type
        "xesam:comment": song.comment ? [song.comment] : null,
        "xesam:contentCreated": song.releaseDate,
        "xesam:discNumber": song.discNumber ? song.discNumber : null,
        "xesam:genre": song.genres?.length ? song.genres.map((genre) => genre.name) : null,
        "xesam:lastUsed": song.lastPlayedAt,
        "xesam:title": song.name || null,
        "xesam:trackNumber": song.trackNumber ? song.trackNumber : null,
        "xesam:useCount": song.playCount !== null && song.playCount !== void 0 ? song.playCount : null,
        // User ratings are only on Navidrome/Subsonic and are on a scale of 1-5
        "xesam:userRating": song.userRating ? song.userRating / 5 : null
      };
    } catch (err) {
      log.error(err);
    }
  }
);
exports.mprisPlayer = mprisPlayer;
//# sourceMappingURL=mpris-D4oEZK2h.js.map

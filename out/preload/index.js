"use strict";
const electron = require("electron");
const discover$1 = (onReply) => {
  const { port1: local, port2: remote2 } = new MessageChannel();
  electron.ipcRenderer.postMessage("autodiscover-ping", {}, [remote2]);
  local.onmessage = (ev) => {
    onReply(ev.data);
  };
  return new Promise((resolve) => {
    local.addEventListener("close", () => resolve());
  });
};
const autodiscover = {
  discover: discover$1
};
const exit = () => {
  electron.ipcRenderer.send("window-close");
};
const maximize = () => {
  electron.ipcRenderer.send("window-maximize");
};
const minimize = () => {
  electron.ipcRenderer.send("window-minimize");
};
const unmaximize = () => {
  electron.ipcRenderer.send("window-unmaximize");
};
const quit$2 = () => {
  electron.ipcRenderer.send("window-quit");
};
const devtools = () => {
  electron.ipcRenderer.send("window-dev-tools");
};
const clearCache = () => {
  return electron.ipcRenderer.invoke("window-clear-cache");
};
const browser = {
  clearCache,
  devtools,
  exit,
  maximize,
  minimize,
  quit: quit$2,
  unmaximize
};
const get$1 = async () => {
  return electron.ipcRenderer.invoke("custom-themes-get");
};
const reload = async () => {
  return electron.ipcRenderer.invoke("custom-themes-reload");
};
const openFolder$1 = async () => {
  return electron.ipcRenderer.invoke("custom-themes-open-folder");
};
const onUpdate = (cb) => {
  const listener = (_event, themes) => cb(themes);
  electron.ipcRenderer.on("custom-themes-updated", listener);
  return () => electron.ipcRenderer.removeListener("custom-themes-updated", listener);
};
const customThemes = {
  get: get$1,
  onUpdate,
  openFolder: openFolder$1,
  reload
};
const initialize$1 = (clientId) => {
  const client = electron.ipcRenderer.invoke("discord-rpc-initialize", clientId);
  return client;
};
const isConnected = () => {
  const isConnected2 = electron.ipcRenderer.invoke("discord-rpc-is-connected");
  return isConnected2;
};
const clearActivity = () => {
  electron.ipcRenderer.invoke("discord-rpc-clear-activity");
};
const setActivity = (activity) => {
  electron.ipcRenderer.invoke("discord-rpc-set-activity", activity);
};
const quit$1 = () => {
  electron.ipcRenderer.invoke("discord-rpc-quit");
};
const discordRpc = {
  clearActivity,
  initialize: initialize$1,
  isConnected,
  quit: quit$1,
  setActivity
};
const discover = () => electron.ipcRenderer.invoke("dlna-discover");
const connect = (device) => electron.ipcRenderer.invoke("dlna-connect", device);
const disconnect = () => electron.ipcRenderer.invoke("dlna-disconnect");
const disconnectPassive = () => electron.ipcRenderer.invoke("dlna-disconnect-passive");
const playUrl = (url, metadata, options) => electron.ipcRenderer.send("dlna-play-url", { metadata, url, ...options });
const setNextUrl = (url, metadata) => electron.ipcRenderer.send("dlna-set-next-url", { metadata, url });
const clearNextUrl = () => electron.ipcRenderer.send("dlna-clear-next");
const play$1 = () => electron.ipcRenderer.send("dlna-play");
const pause$1 = () => electron.ipcRenderer.send("dlna-pause");
const stop$1 = () => electron.ipcRenderer.send("dlna-stop");
const seek$1 = (seconds) => electron.ipcRenderer.send("dlna-seek", seconds);
const volume$1 = (value) => electron.ipcRenderer.send("dlna-volume", value);
const mute$1 = (muted) => electron.ipcRenderer.send("dlna-mute", muted);
const getPosition = () => electron.ipcRenderer.invoke("dlna-get-position");
const setRadioMode = (enabled) => electron.ipcRenderer.send("dlna-set-radio-mode", enabled);
const addGroupMember = (device) => electron.ipcRenderer.invoke("dlna-group-add-member", device);
const removeGroupMember = (deviceId) => electron.ipcRenderer.invoke("dlna-group-remove-member", deviceId);
const setGroupMemberVolume = (deviceId, vol) => electron.ipcRenderer.send("dlna-group-member-volume", { deviceId, volume: vol });
const setGroupMemberMute = (deviceId, muted) => electron.ipcRenderer.send("dlna-group-member-mute", { deviceId, muted });
const getGroupState = () => electron.ipcRenderer.invoke("dlna-group-get-state");
function singleOn(channel, cb) {
  electron.ipcRenderer.on(channel, cb);
  return () => electron.ipcRenderer.removeListener(channel, cb);
}
const rendererCurrentTime$1 = (cb) => singleOn("renderer-dlna-current-time", cb);
const rendererDlnaTrackEnded = (cb) => singleOn("renderer-dlna-track-ended", cb);
const rendererTrackEnded$1 = rendererDlnaTrackEnded;
const rendererDlnaConnectPlayback = (cb) => singleOn("renderer-dlna-connect-playback", cb);
const rendererDlnaTransportState = (cb) => singleOn("renderer-dlna-transport-state", cb);
const rendererDlnaPrevTrack = (cb) => singleOn("renderer-dlna-prev-track", cb);
const rendererDlnaVolume = (cb) => singleOn("renderer-dlna-volume", cb);
const rendererDlnaToast = (cb) => singleOn("renderer-dlna-toast", cb);
const rendererDlnaGroupState = (cb) => singleOn("renderer-dlna-group-state", cb);
const rendererDlnaGroupMemberVolume = (cb) => singleOn("renderer-dlna-group-member-volume", cb);
const rendererDlnaDiscoveryUpdate = (cb) => singleOn("renderer-dlna-discovery-update", cb);
const prepareSpeedFile = (data) => electron.ipcRenderer.invoke("dlna-prepare-speed-file", data);
const checkSpeedFile = (data) => electron.ipcRenderer.invoke("dlna-check-speed-file", data);
const cancelSpeedFile = (data) => electron.ipcRenderer.send("dlna-cancel-speed-file", data);
const getSpeakerProperties = (deviceId) => electron.ipcRenderer.invoke("dlna-get-speaker-properties", deviceId);
const createSpeedProxy = (data) => electron.ipcRenderer.invoke("dlna-create-speed-proxy", data);
const destroySpeedProxy = () => electron.ipcRenderer.send("dlna-destroy-speed-proxy");
const setSpeakerProperty = (deviceId, property, value) => electron.ipcRenderer.send("dlna-set-speaker-property", { deviceId, property, value });
const dlnaPlayer = {
  addGroupMember,
  cancelSpeedFile,
  checkSpeedFile,
  clearNextUrl,
  connect,
  createSpeedProxy,
  destroySpeedProxy,
  disconnect,
  disconnectPassive,
  discover,
  getGroupState,
  getPosition,
  getSpeakerProperties,
  mute: mute$1,
  pause: pause$1,
  play: play$1,
  playUrl,
  prepareSpeedFile,
  removeGroupMember,
  seek: seek$1,
  setGroupMemberMute,
  setGroupMemberVolume,
  setNextUrl,
  setRadioMode,
  setSpeakerProperty,
  stop: stop$1,
  volume: volume$1
};
const dlnaPlayerListener = {
  rendererCurrentTime: rendererCurrentTime$1,
  rendererDlnaConnectPlayback,
  rendererDlnaDiscoveryUpdate,
  rendererDlnaGroupMemberVolume,
  rendererDlnaGroupState,
  rendererDlnaPrevTrack,
  rendererDlnaToast,
  rendererDlnaTrackEnded,
  rendererDlnaTransportState,
  rendererDlnaVolume,
  rendererTrackEnded: rendererTrackEnded$1
};
const removeAllListeners = (channel) => {
  electron.ipcRenderer.removeAllListeners(channel);
};
const send = (channel, ...args) => {
  electron.ipcRenderer.send(channel, ...args);
};
const removeListener = (channel, listener) => {
  electron.ipcRenderer.removeListener(channel, listener);
};
const ipc = {
  removeAllListeners,
  removeListener,
  send
};
const submit = (args) => electron.ipcRenderer.invoke("listenbrainz-submit", args);
const status$1 = () => electron.ipcRenderer.invoke("listenbrainz-status");
const validateToken = (args) => electron.ipcRenderer.invoke("listenbrainz-validate-token", args);
const listenbrainz = {
  status: status$1,
  submit,
  validateToken
};
const set = (property, value) => {
  electron.ipcRenderer.send("settings-set", { property, value });
};
const setSync = async (property, value) => {
  return electron.ipcRenderer.invoke("settings-set-sync", { property, value });
};
const get = async (property) => {
  return electron.ipcRenderer.invoke("settings-get", { property });
};
const restart$1 = () => {
  electron.ipcRenderer.send("app-restart");
};
const enableMediaKeys = () => {
  electron.ipcRenderer.send("global-media-keys-enable");
};
const disableMediaKeys = () => {
  electron.ipcRenderer.send("global-media-keys-disable");
};
const passwordGet = async (server) => {
  return electron.ipcRenderer.invoke("password-get", server);
};
const passwordRemove = (server) => {
  electron.ipcRenderer.send("password-remove", server);
};
const passwordSet = async (password, server) => {
  return electron.ipcRenderer.invoke("password-set", password, server);
};
const setZoomFactor = (zoomFactor) => {
  electron.webFrame.setZoomFactor(zoomFactor / 100);
};
const fontError = (cb) => {
  electron.ipcRenderer.on("custom-font-error", (_, file) => cb(file));
};
const themeSet = (theme) => {
  electron.ipcRenderer.send("theme-set", theme);
};
const openFileSelector = async (options) => {
  const result = await electron.ipcRenderer.invoke("open-file-selector", options);
  return result;
};
const toServerType = (value) => {
  switch (value?.toLowerCase()) {
    case "jellyfin":
      return "jellyfin";
    case "navidrome":
      return "navidrome";
    case "subsonic":
      return "subsonic";
    default:
      return null;
  }
};
const SERVER_TYPE = toServerType(process.env.SERVER_TYPE);
const env = {
  LEGACY_AUTHENTICATION: SERVER_TYPE !== null ? process.env.LEGACY_AUTHENTICATION?.toLocaleLowerCase() === "true" : false,
  REMOTE_URL: process.env.REMOTE_URL ?? "",
  SERVER_LOCK: SERVER_TYPE !== null ? process.env.SERVER_LOCK?.toLocaleLowerCase() === "true" : false,
  SERVER_NAME: process.env.SERVER_NAME ?? "",
  SERVER_TYPE,
  SERVER_URL: process.env.SERVER_URL ?? "http://",
  START_MAXIMIZED: void 0
};
get("maximized").then((value) => {
  env.START_MAXIMIZED = value;
});
const localSettings = {
  disableMediaKeys,
  enableMediaKeys,
  env,
  fontError,
  get,
  openFileSelector,
  passwordGet,
  passwordRemove,
  passwordSet,
  restart: restart$1,
  set,
  setSync,
  setZoomFactor,
  themeSet
};
const getRemoteLyricsBySong = (song) => {
  const result = electron.ipcRenderer.invoke("lyric-by-song", song);
  return result;
};
const searchRemoteLyrics = (params) => {
  const result = electron.ipcRenderer.invoke("lyric-search", params);
  return result;
};
const getRemoteLyricsByRemoteId = (id) => {
  const result = electron.ipcRenderer.invoke("lyric-by-remote-id", id);
  return result;
};
const convertFurigana = (text) => {
  return electron.ipcRenderer.invoke("lyric-convert-furigana", text);
};
const convertFuriganaFragment = (text) => {
  return electron.ipcRenderer.invoke("lyric-convert-furigana-fragment", text);
};
const parseLyricsTextTokens = (text) => {
  return electron.ipcRenderer.invoke("lyric-parse-text-tokens", text);
};
const convertRomaji = (text) => {
  return electron.ipcRenderer.invoke("lyric-convert-romaji", text);
};
const convertRomajiTokens = (text) => {
  return electron.ipcRenderer.invoke("lyric-convert-romaji-tokens", text);
};
const lyrics = {
  convertFurigana,
  convertFuriganaFragment,
  convertRomaji,
  convertRomajiTokens,
  getRemoteLyricsByRemoteId,
  getRemoteLyricsBySong,
  parseLyricsTextTokens,
  searchRemoteLyrics
};
const updatePosition$1 = (timeSec) => {
  electron.ipcRenderer.send("update-position", timeSec);
};
const updateSeek = (timeSec) => {
  electron.ipcRenderer.send("update-seek", timeSec);
};
const updateVolume$1 = (volume2) => {
  electron.ipcRenderer.send("update-volume", volume2);
};
const updateStatus = (status2) => {
  electron.ipcRenderer.send("update-playback", status2);
};
const updateRepeat$1 = (repeat) => {
  electron.ipcRenderer.send("update-repeat", repeat);
};
const updateShuffle$1 = (shuffle) => {
  electron.ipcRenderer.send("update-shuffle", shuffle);
};
const updateLyrics = (lyrics2) => {
  electron.ipcRenderer.send("update-lyrics", lyrics2);
};
const updateSong$1 = (song, imageUrl) => {
  electron.ipcRenderer.send("update-song", song, imageUrl);
};
const requestSeek$1 = (cb) => {
  electron.ipcRenderer.on("request-seek", (_, data) => cb(data));
};
const requestPosition$1 = (cb) => {
  electron.ipcRenderer.on("request-position", (_, data) => cb(data));
};
const requestToggleRepeat = (cb) => {
  electron.ipcRenderer.on("mpris-request-toggle-repeat", (_, data) => cb(data));
};
const requestToggleShuffle = (cb) => {
  electron.ipcRenderer.on("mpris-request-toggle-shuffle", (_, data) => cb(data));
};
const requestVolume$1 = (cb) => {
  electron.ipcRenderer.on("request-volume", (_, data) => cb(data));
};
const mpris = {
  requestPosition: requestPosition$1,
  requestSeek: requestSeek$1,
  requestToggleRepeat,
  requestToggleShuffle,
  requestVolume: requestVolume$1,
  updateLyrics,
  updatePosition: updatePosition$1,
  updateRepeat: updateRepeat$1,
  updateSeek,
  updateShuffle: updateShuffle$1,
  updateSong: updateSong$1,
  updateStatus,
  updateVolume: updateVolume$1
};
const initialize = (data) => {
  return electron.ipcRenderer.invoke("player-initialize", data);
};
const restart = (data) => {
  return electron.ipcRenderer.invoke("player-restart", data);
};
const isRunning = () => {
  return electron.ipcRenderer.invoke("player-is-running");
};
const cleanup = () => {
  return electron.ipcRenderer.invoke("player-clean-up");
};
const setProperties = (data) => {
  electron.ipcRenderer.send("player-set-properties", data);
};
const autoNext = (url) => {
  electron.ipcRenderer.send("player-auto-next", url);
};
const currentTime = () => {
  electron.ipcRenderer.send("player-current-time");
};
const mute = (mute2) => {
  electron.ipcRenderer.send("player-mute", mute2);
};
const next = () => {
  electron.ipcRenderer.send("player-next");
};
const pause = () => {
  electron.ipcRenderer.send("player-pause");
};
const play = () => {
  electron.ipcRenderer.send("player-play");
};
const previous = () => {
  electron.ipcRenderer.send("player-previous");
};
const seek = (seconds) => {
  electron.ipcRenderer.send("player-seek", seconds);
};
const seekTo = (seconds) => {
  electron.ipcRenderer.send("player-seek-to", seconds);
};
const setQueue = (current, next2, pause2) => {
  electron.ipcRenderer.send("player-set-queue", current, next2, pause2);
};
const setQueueNext = (url) => {
  electron.ipcRenderer.send("player-set-queue-next", url);
};
const stop = () => {
  electron.ipcRenderer.send("player-stop");
};
const volume = (value) => {
  electron.ipcRenderer.send("player-volume", value);
};
const quit = () => {
  electron.ipcRenderer.send("player-quit");
};
const getCurrentTime = async () => {
  return electron.ipcRenderer.invoke("player-get-time");
};
const updateMetadata = (data) => {
  electron.ipcRenderer.send("player-update-metadata", data);
};
const getMetadata = async () => {
  return electron.ipcRenderer.invoke("player-metadata");
};
const getStreamMetadata = async () => {
  return electron.ipcRenderer.invoke("player-stream-metadata");
};
const getAudioDevices = async () => {
  return electron.ipcRenderer.invoke("player-get-audio-devices");
};
const rendererTrackEnded = (cb) => {
  electron.ipcRenderer.on("renderer-player-track-ended", () => cb());
};
const rendererAutoNext = (cb) => {
  electron.ipcRenderer.on("renderer-player-auto-next", (_, data) => cb(data));
};
const rendererCurrentTime = (cb) => {
  electron.ipcRenderer.on("renderer-player-current-time", (_, data) => cb(data));
};
const rendererNext = (cb) => {
  electron.ipcRenderer.on("renderer-player-next", (_, data) => cb(data));
};
const rendererNextAlbum = (cb) => {
  electron.ipcRenderer.on("renderer-player-next-album", (_, data) => cb(data));
};
const rendererPause = (cb) => {
  electron.ipcRenderer.on("renderer-player-pause", (_, data) => cb(data));
};
const rendererPlay = (cb) => {
  electron.ipcRenderer.on("renderer-player-play", (_, data) => cb(data));
};
const rendererPlayPause = (cb) => {
  electron.ipcRenderer.on("renderer-player-play-pause", (_, data) => cb(data));
};
const rendererPrevious = (cb) => {
  electron.ipcRenderer.on("renderer-player-previous", (_, data) => cb(data));
};
const rendererPreviousAlbum = (cb) => {
  electron.ipcRenderer.on("renderer-player-previous-album", (_, data) => cb(data));
};
const rendererStop = (cb) => {
  electron.ipcRenderer.on("renderer-player-stop", (_, data) => cb(data));
};
const rendererSkipForward = (cb) => {
  electron.ipcRenderer.on("renderer-player-skip-forward", (_, data) => cb(data));
};
const rendererSkipBackward = (cb) => {
  electron.ipcRenderer.on("renderer-player-skip-backward", (_, data) => cb(data));
};
const rendererVolumeUp = (cb) => {
  electron.ipcRenderer.on("renderer-player-volume-up", (_, data) => cb(data));
};
const rendererVolumeDown = (cb) => {
  electron.ipcRenderer.on("renderer-player-volume-down", (_, data) => cb(data));
};
const rendererVolumeMute = (cb) => {
  electron.ipcRenderer.on("renderer-player-volume-mute", (_, data) => cb(data));
};
const rendererToggleRepeat = (cb) => {
  electron.ipcRenderer.on("renderer-player-toggle-repeat", (_, data) => cb(data));
};
const rendererToggleShuffle = (cb) => {
  electron.ipcRenderer.on("renderer-player-toggle-shuffle", (_, data) => cb(data));
};
const rendererQuit = (cb) => {
  electron.ipcRenderer.on("renderer-player-quit", () => cb());
};
const rendererError = (cb) => {
  electron.ipcRenderer.on("renderer-player-error", (_, data) => cb(data));
};
const rendererPlayerFallback = (cb) => {
  electron.ipcRenderer.on("renderer-player-fallback", (_, data) => cb(data));
};
const rendererMpvReconnect = (cb) => {
  electron.ipcRenderer.on("renderer-mpv-reconnect", () => cb());
};
const mpvPlayer = {
  autoNext,
  cleanup,
  currentTime,
  getAudioDevices,
  getCurrentTime,
  getMetadata,
  getStreamMetadata,
  initialize,
  isRunning,
  mute,
  next,
  pause,
  play,
  previous,
  quit,
  restart,
  seek,
  seekTo,
  setProperties,
  setQueue,
  setQueueNext,
  stop,
  updateMetadata,
  volume
};
const mpvPlayerListener = {
  rendererAutoNext,
  rendererCurrentTime,
  rendererError,
  rendererMpvReconnect,
  rendererNext,
  rendererNextAlbum,
  rendererPause,
  rendererPlay,
  rendererPlayerFallback,
  rendererPlayPause,
  rendererPrevious,
  rendererPreviousAlbum,
  rendererQuit,
  rendererSkipBackward,
  rendererSkipForward,
  rendererStop,
  rendererToggleRepeat,
  rendererToggleShuffle,
  rendererTrackEnded,
  rendererVolumeDown,
  rendererVolumeMute,
  rendererVolumeUp
};
const list = () => electron.ipcRenderer.invoke("offline-list");
const status = () => electron.ipcRenderer.invoke("offline-status");
const download = (requests) => electron.ipcRenderer.invoke("offline-download", requests);
const cancel = (key) => electron.ipcRenderer.invoke("offline-cancel", key);
const fetchCovers = (requests) => electron.ipcRenderer.invoke("offline-fetch-covers", requests);
const remove = (key) => electron.ipcRenderer.invoke("offline-remove", key);
const clear = () => electron.ipcRenderer.invoke("offline-clear");
const setFolder = (folder) => electron.ipcRenderer.invoke("offline-set-folder", folder);
const pickFolder = () => electron.ipcRenderer.invoke("offline-pick-folder");
const openFolder = () => electron.ipcRenderer.invoke("offline-open-folder");
const getPath = (key) => electron.ipcRenderer.invoke("offline-path", key);
const onProgress = (callback) => {
  const handler = (_event, progress) => callback(progress);
  electron.ipcRenderer.on("offline-download-progress", handler);
  return () => electron.ipcRenderer.removeListener("offline-download-progress", handler);
};
const offline = {
  cancel,
  clear,
  download,
  fetchCovers,
  getPath,
  list,
  onProgress,
  openFolder,
  pickFolder,
  remove,
  setFolder,
  status
};
const requestTracks = (cb) => {
  electron.ipcRenderer.on("request-tracks", (_, data) => cb(data));
};
const requestAlbums = (cb) => {
  electron.ipcRenderer.on("request-albums", (_, data) => cb(data));
};
const requestPlaylists = (cb) => {
  electron.ipcRenderer.on("request-playlists", (_, data) => cb(data));
};
const requestRadio = (cb) => {
  electron.ipcRenderer.on("request-radio", (_, data) => cb(data));
};
const requestClearQueue = (cb) => {
  electron.ipcRenderer.on("request-clear-queue", (_, data) => cb(data));
};
const requestPlayTrack = (cb) => {
  electron.ipcRenderer.on("request-play-track", (_, data) => cb(data));
};
const requestPlayTrackRadio = (cb) => {
  electron.ipcRenderer.on("request-play-track-radio", (_, data) => cb(data));
};
const requestPlayAlbum = (cb) => {
  electron.ipcRenderer.on("request-play-album", (_, data) => cb(data));
};
const requestPlayPlaylist = (cb) => {
  electron.ipcRenderer.on("request-play-playlist", (_, data) => cb(data));
};
const requestPlayRadio = (cb) => {
  electron.ipcRenderer.on("request-play-radio", (_, data) => cb(data));
};
const requestQueueJump = (cb) => {
  electron.ipcRenderer.on("request-queue-jump", (_, data) => cb(data));
};
const requestAddToPlaylist = (cb) => {
  electron.ipcRenderer.on("request-add-to-playlist", (_, data) => cb(data));
};
const requestRemoveFromQueue = (cb) => {
  electron.ipcRenderer.on("request-remove-from-queue", (_, data) => cb(data));
};
const requestReorderQueue = (cb) => {
  electron.ipcRenderer.on("request-reorder-queue", (_, data) => cb(data));
};
const respondTracks = (requestId, hasMore, items) => {
  electron.ipcRenderer.send("respond-tracks", requestId, hasMore, items);
};
const respondAlbums = (requestId, hasMore, items) => {
  electron.ipcRenderer.send("respond-albums", requestId, hasMore, items);
};
const respondPlaylists = (requestId, hasMore, items) => {
  electron.ipcRenderer.send("respond-playlists", requestId, hasMore, items);
};
const respondRadio = (requestId, hasMore, items) => {
  electron.ipcRenderer.send("respond-radio", requestId, hasMore, items);
};
const respondOperation = (requestId, error) => {
  electron.ipcRenderer.send("respond-operation", requestId, error);
};
const updateQueue = (currentUniqueId, items) => {
  electron.ipcRenderer.send("update-queue", currentUniqueId, items);
};
const updateRadioStatus = (status2) => {
  electron.ipcRenderer.send("update-radio-status", status2);
};
const updateConfirmQueueChangesSetting = (enabled) => {
  electron.ipcRenderer.send("update-confirm-queue-changes-setting", enabled);
};
const updateAccentColor = (color) => {
  electron.ipcRenderer.send("update-accent-color", color);
};
const requestFavorite = (cb) => {
  electron.ipcRenderer.on("request-favorite", (_, data) => cb(data));
};
const requestPosition = (cb) => {
  electron.ipcRenderer.on("request-position", (_, data) => cb(data));
};
const requestRating = (cb) => {
  electron.ipcRenderer.on("request-rating", (_, data) => cb(data));
};
const requestSeek = (cb) => {
  electron.ipcRenderer.on("request-seek", (_, data) => cb(data));
};
const requestVolume = (cb) => {
  electron.ipcRenderer.on("request-volume", (_, data) => cb(data));
};
const setRemoteEnabled = (enabled) => {
  const result = electron.ipcRenderer.invoke("remote-enable", enabled);
  return result;
};
const setRemotePort = (port) => {
  const result = electron.ipcRenderer.invoke("remote-port", port);
  return result;
};
const updateFavorite = (favorite, serverId, ids) => {
  electron.ipcRenderer.send("update-favorite", favorite, serverId, ids);
};
const updatePassword = (password) => {
  electron.ipcRenderer.send("remote-password", password);
};
const updatePlayback = (playback) => {
  electron.ipcRenderer.send("update-playback", playback);
};
const updateSetting = (enabled, port, username, password) => {
  return electron.ipcRenderer.invoke("remote-settings", enabled, port, username, password);
};
const updateRating = (rating, serverId, ids) => {
  electron.ipcRenderer.send("update-rating", rating, serverId, ids);
};
const updateRepeat = (repeat) => {
  electron.ipcRenderer.send("update-repeat", repeat);
};
const updateShuffle = (shuffle) => {
  electron.ipcRenderer.send("update-shuffle", shuffle);
};
const updateSong = (song, imageUrl) => {
  electron.ipcRenderer.send("update-song", song, imageUrl);
};
const updateUsername = (username) => {
  electron.ipcRenderer.send("remote-username", username);
};
const updateVolume = (volume2) => {
  electron.ipcRenderer.send("update-volume", volume2);
};
const updatePosition = (timeSec) => {
  electron.ipcRenderer.send("update-position", timeSec);
};
const remote = {
  requestAddToPlaylist,
  requestAlbums,
  requestClearQueue,
  requestFavorite,
  requestPlayAlbum,
  requestPlaylists,
  requestPlayPlaylist,
  requestPlayRadio,
  requestPlayTrack,
  requestPlayTrackRadio,
  requestPosition,
  requestQueueJump,
  requestRadio,
  requestRating,
  requestRemoveFromQueue,
  requestReorderQueue,
  requestSeek,
  requestTracks,
  requestVolume,
  respondAlbums,
  respondOperation,
  respondPlaylists,
  respondRadio,
  respondTracks,
  setRemoteEnabled,
  setRemotePort,
  updateAccentColor,
  updateConfirmQueueChangesSetting,
  updateFavorite,
  updatePassword,
  updatePlayback,
  updatePosition,
  updateQueue,
  updateRadioStatus,
  updateRating,
  updateRepeat,
  updateSetting,
  updateShuffle,
  updateSong,
  updateUsername,
  updateVolume
};
const isMacOS = () => {
  return process.platform === "darwin";
};
const isWindows = () => {
  return process.platform === "win32";
};
const isLinux = () => {
  return process.platform === "linux";
};
const openItem = async (path) => {
  return electron.ipcRenderer.invoke("open-item", path);
};
const cancelReadSongMetadata = () => {
  electron.ipcRenderer.invoke("cancel-read-song-metadata");
};
const readSongMetadataBatch = (filePaths) => {
  return electron.ipcRenderer.invoke("read-song-metadata-batch", filePaths);
};
const writeSongTagsBatch = (filePaths, edits, removed, artworkOp) => {
  return electron.ipcRenderer.invoke("write-song-tags-batch", filePaths, edits, removed, artworkOp);
};
const onBatchProgress = (cb) => {
  electron.ipcRenderer.on("batch-progress", cb);
};
const offBatchProgress = (cb) => {
  electron.ipcRenderer.removeListener("batch-progress", cb);
};
const readLocalImage = (filePath) => {
  return electron.ipcRenderer.invoke("read-local-image", filePath);
};
const openApplicationDirectory = async () => {
  return electron.ipcRenderer.invoke("open-application-directory");
};
const getCustomCss = async () => {
  return electron.ipcRenderer.invoke("custom-css-get");
};
const saveCustomCss = async (content) => {
  return electron.ipcRenderer.invoke("custom-css-save", { content });
};
const openCustomCssFolder = async () => {
  return electron.ipcRenderer.invoke("custom-css-open-folder");
};
const openLogsFolder = async () => {
  return electron.ipcRenderer.invoke("logger-open-folder");
};
const exportDiagnostics = async (payload) => {
  return electron.ipcRenderer.invoke("logger-export-diagnostics", payload);
};
const customCssUpdatedListener = (cb) => {
  const listener = (_event, data) => cb(data);
  electron.ipcRenderer.on("custom-css-updated", listener);
  return () => {
    electron.ipcRenderer.removeListener("custom-css-updated", listener);
  };
};
const playerErrorListener = (cb) => {
  electron.ipcRenderer.on("player-error-listener", (_, data) => cb(data));
};
const mainMessageListener = (cb) => {
  electron.ipcRenderer.on("toast-from-main", (_, data) => cb(data));
};
const startPowerSaveBlocker = (full) => {
  return electron.ipcRenderer.invoke("power-save-blocker-start", { full });
};
const stopPowerSaveBlocker = () => {
  return electron.ipcRenderer.invoke("power-save-blocker-stop");
};
const forceGarbageCollection = () => {
  try {
    if (typeof global.gc === "function") {
      global.gc();
      electron.webFrame.clearCache();
      return true;
    }
    if (typeof window.gc === "function") {
      window.gc();
      electron.webFrame.clearCache();
      return true;
    }
    return false;
  } catch {
    return false;
  }
};
const setInputFocused = (focused) => {
  electron.ipcRenderer.send("input-focus-state", focused);
};
const rendererOpenSettings = (cb) => {
  electron.ipcRenderer.on("renderer-open-settings", () => cb());
};
const rendererOpenCommandPalette = (cb) => {
  electron.ipcRenderer.on("renderer-open-command-palette", () => cb());
};
const rendererOpenManageServers = (cb) => {
  electron.ipcRenderer.on("renderer-open-manage-servers", () => cb());
};
const rendererOpenCreatePlaylist = (cb) => {
  electron.ipcRenderer.on("renderer-open-create-playlist", () => cb());
};
const rendererTogglePrivateMode = (cb) => {
  electron.ipcRenderer.on("renderer-toggle-private-mode", cb);
};
const rendererToggleSidebar = (cb) => {
  electron.ipcRenderer.on("renderer-toggle-sidebar", () => cb());
};
const utils = {
  cancelReadSongMetadata,
  customCssUpdatedListener,
  exportDiagnostics,
  forceGarbageCollection,
  getCustomCss,
  isLinux,
  isMacOS,
  isWindows,
  mainMessageListener,
  offBatchProgress,
  onBatchProgress,
  openApplicationDirectory,
  openCustomCssFolder,
  openItem,
  openLogsFolder,
  playerErrorListener,
  readLocalImage,
  readSongMetadataBatch,
  rendererOpenCommandPalette,
  rendererOpenCreatePlaylist,
  rendererOpenManageServers,
  rendererOpenSettings,
  rendererTogglePrivateMode,
  rendererToggleSidebar,
  saveCustomCss,
  separator: isWindows() ? "\\" : "/",
  setInputFocused,
  startPowerSaveBlocker,
  stopPowerSaveBlocker,
  writeSongTagsBatch
};
const setLocalSurfaceVisible = (visible) => {
  electron.ipcRenderer.send("visualizer-set-local-surface-visible", visible);
};
const visualizer = {
  setLocalSurfaceVisible
};
const api = {
  autodiscover,
  browser,
  customThemes,
  discordRpc,
  dlnaPlayer,
  dlnaPlayerListener,
  getPathForFile: electron.webUtils.getPathForFile,
  ipc,
  listenbrainz,
  localSettings,
  lyrics,
  mpris,
  mpvPlayer,
  mpvPlayerListener,
  offline,
  remote,
  utils,
  visualizer
};
if (process.contextIsolated) {
  try {
    electron.contextBridge.exposeInMainWorld("api", api);
  } catch (error) {
    console.error(error);
  }
} else {
  window.api = api;
}
//# sourceMappingURL=index.js.map

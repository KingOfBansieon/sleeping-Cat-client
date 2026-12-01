"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const utils = require("@electron-toolkit/utils");
const require$$0 = require("electron");
const electronLocalShortcut = require("electron-localshortcut");
const require$$1 = require("fs");
const path$1 = require("path");
const crypto = require("crypto");
const require$$0$1 = require("stream");
const Store = require("electron-store");
const log = require("electron-log/main");
const node_fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const util = require("node:util");
const node_zlib = require("node:zlib");
const zod = require("zod");
const i18n = require("i18next");
const axios = require("axios");
const promises = require("fs/promises");
const http = require("http");
const ws = require("ws");
const zlib = require("zlib");
const dgram = require("dgram");
const child_process = require("child_process");
const os$1 = require("os");
const validateColor = require("validate-color");
const Kuroshiro = require("kuroshiro");
const KuromojiAnalyzer = require("kuroshiro-analyzer-kuromoji");
const util$1 = require("kuroshiro/lib/util");
const cheerio = require("cheerio");
const Fuse = require("fuse.js");
const uniq = require("lodash/uniq");
const MpvAPI = require("node-mpv");
const node_process = require("node:process");
const process$1 = require("process");
const discordRpc = require("@xhayper/discord-rpc");
const taglibWasm = require("taglib-wasm");
require("url");
const version = "0.3.0";
const packageJson = {
  version
};
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 1 ? crc >>> 1 ^ 3988292384 : crc >>> 1;
    }
    table[i] = crc >>> 0;
  }
  return table;
})();
const crc32 = (data) => {
  let crc = 4294967295;
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC_TABLE[(crc ^ data[i]) & 255] ^ crc >>> 8;
  }
  return (crc ^ 4294967295) >>> 0;
};
const createZipBuffer = (entries2) => {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of entries2) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const compressed = node_zlib.deflateRawSync(entry.data);
    const checksum = crc32(entry.data);
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(67324752, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(entry.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    localParts.push(localHeader, nameBuf, compressed);
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(33639248, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(entry.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(101010256, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries2.length, 8);
  end.writeUInt16LE(entries2.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, ...centralParts, end]);
};
const SENSITIVE_KEY_PATTERN = /password|token|credential|authorization|secret|cookie/i;
const MAX_DEPTH = 20;
const sanitizeForDiagnostics = (value, depth = 0) => {
  if (value === null || value === void 0) {
    return value;
  }
  if (typeof value !== "object") {
    return value;
  }
  if (depth >= MAX_DEPTH) {
    return "[Truncated]";
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForDiagnostics(item, depth + 1));
  }
  const result = {};
  for (const [key, nested] of Object.entries(value)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      result[key] = "[Redacted]";
      continue;
    }
    if (key === "server" && nested && typeof nested === "object" && !Array.isArray(nested) && Object.values(nested).every((v) => typeof v === "string")) {
      result[key] = Object.fromEntries(
        Object.keys(nested).map((id) => [id, "[Redacted]"])
      );
      continue;
    }
    result[key] = sanitizeForDiagnostics(nested, depth + 1);
  }
  return result;
};
const PROCESS_WIDTH = 10;
const LEVEL_WIDTH = 5;
const RESET = "\x1B[0m";
const levelColors = {
  debug: "\x1B[38;2;100;149;237m",
  // #6495ED
  error: "\x1B[38;2;255;100;100m",
  // #ff6464
  info: "\x1B[38;2;76;175;80m",
  // #4caf50
  warn: "\x1B[38;2;225;125;50m"
  // #e17d32
};
const formatLogLine = ({
  colorize = false,
  data,
  level,
  message
}) => {
  const processType = message.variables?.processType === "renderer" ? "renderer" : "main";
  const paddedLevel = String(level).toUpperCase().padEnd(LEVEL_WIDTH, " ");
  const levelLabel = colorize && levelColors[level] ? `${levelColors[level]}${paddedLevel}${RESET}` : paddedLevel;
  const processLabel = `[${processType}]`.padEnd(PROCESS_WIDTH, " ");
  const text = data.map((item) => {
    if (typeof item === "string") {
      return item;
    }
    return util.inspect(item, {
      breakLength: 80,
      colors: colorize,
      compact: false,
      depth: null
    });
  }).join(" ");
  return [`${message.date.toISOString()} ${levelLabel} ${processLabel} ${text}`];
};
const isLogLevel = (value) => {
  return value === "debug" || value === "info";
};
const setLogLevel = (level) => {
  log.transports.file.level = level;
  log.transports.console.level = level;
};
log.initialize();
setLogLevel(
  process.env.NODE_ENV === "development" || process.env.DEBUG_PROD === "true" ? "debug" : "info"
);
log.transports.file.format = (params) => formatLogLine({ ...params, colorize: false });
log.transports.file.maxSize = 1024 * 1024 * 10;
log.transports.console.format = (params) => formatLogLine({ ...params, colorize: true });
require$$0.ipcMain.on("logger-set-level", (_event, level) => {
  if (isLogLevel(level)) {
    setLogLevel(level);
  }
});
require$$0.ipcMain.handle("logger-open-folder", async () => {
  const logFilePath = log.transports.file.getFile().path;
  const logsPath = path.dirname(logFilePath);
  await require$$0.shell.openPath(logsPath);
  return true;
});
const exportDiagnosticsArchive = async (payload = {}) => {
  const parentWindow = require$$0.BrowserWindow.getFocusedWindow() ?? require$$0.BrowserWindow.getAllWindows()[0];
  const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const saveOptions = {
    defaultPath: `sleeping-cat-diagnostics-${stamp}.zip`,
    filters: [{ extensions: ["zip"], name: "Zip" }]
  };
  const result = parentWindow ? await require$$0.dialog.showSaveDialog(parentWindow, saveOptions) : await require$$0.dialog.showSaveDialog(saveOptions);
  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }
  const logFile = log.transports.file.getFile();
  const logsDir = path.dirname(logFile.path);
  const entries2 = [];
  const { store: store2 } = await Promise.resolve().then(() => index);
  const diagnostics = {
    app: {
      name: require$$0.app.getName(),
      version: require$$0.app.getVersion()
    },
    arch: process.arch,
    chrome: process.versions.chrome,
    electron: process.versions.electron,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    locale: require$$0.app.getLocale(),
    logLevel: payload.logLevel ?? null,
    node: process.versions.node,
    os: {
      release: os.release(),
      type: os.type(),
      version: typeof os.version === "function" ? os.version() : void 0
    },
    platform: process.platform,
    server: payload.server ?? null,
    settings: {
      ignoreCors: store2.get("ignore_cors"),
      ignoreSsl: store2.get("ignore_ssl")
    }
  };
  entries2.push({
    data: Buffer.from(`${JSON.stringify(diagnostics, null, 2)}
`, "utf8"),
    name: "diagnostics.json"
  });
  try {
    const configRaw = await node_fs.promises.readFile(store2.path, "utf8");
    const configJson = JSON.parse(configRaw);
    entries2.push({
      data: Buffer.from(
        `${JSON.stringify(sanitizeForDiagnostics(configJson), null, 2)}
`,
        "utf8"
      ),
      name: "main-config.json"
    });
  } catch (error) {
    log.warn("Failed to read main config for diagnostics export", error);
  }
  if (payload.rendererSettings) {
    entries2.push({
      data: Buffer.from(
        `${JSON.stringify(sanitizeForDiagnostics(payload.rendererSettings), null, 2)}
`,
        "utf8"
      ),
      name: "renderer-settings.json"
    });
  }
  try {
    const logFiles = await node_fs.promises.readdir(logsDir);
    for (const fileName of logFiles) {
      if (!fileName.endsWith(".log")) {
        continue;
      }
      const filePath = path.join(logsDir, fileName);
      const data = await node_fs.promises.readFile(filePath);
      entries2.push({ data, name: `logs/${fileName}` });
    }
  } catch (error) {
    log.warn("Failed to read log files for export", error);
  }
  if (!entries2.some((entry) => entry.name.startsWith("logs/"))) {
    try {
      entries2.push({
        data: await node_fs.promises.readFile(logFile.path),
        name: `logs/${path.basename(logFile.path)}`
      });
    } catch (error) {
      log.error("Failed to read active log file for export", error);
      throw error;
    }
  }
  const zipBuffer = createZipBuffer(entries2);
  await node_fs.promises.writeFile(result.filePath, zipBuffer);
  return { canceled: false, path: result.filePath };
};
require$$0.ipcMain.handle("logger-export-diagnostics", async (_event, payload) => {
  return exportDiagnosticsArchive(payload);
});
var JFAlbumArtistListSort = /* @__PURE__ */ ((JFAlbumArtistListSort2) => {
  JFAlbumArtistListSort2["ALBUM"] = "Album,SortName";
  JFAlbumArtistListSort2["DURATION"] = "Runtime,AlbumArtist,Album,SortName";
  JFAlbumArtistListSort2["NAME"] = "SortName,Name";
  JFAlbumArtistListSort2["RANDOM"] = "Random,SortName";
  JFAlbumArtistListSort2["RECENTLY_ADDED"] = "DateCreated,SortName";
  JFAlbumArtistListSort2["RELEASE_DATE"] = "PremiereDate,AlbumArtist,Album,SortName";
  return JFAlbumArtistListSort2;
})(JFAlbumArtistListSort || {});
var JFAlbumListSort = /* @__PURE__ */ ((JFAlbumListSort2) => {
  JFAlbumListSort2["ALBUM_ARTIST"] = "AlbumArtist,SortName";
  JFAlbumListSort2["COMMUNITY_RATING"] = "CommunityRating,SortName";
  JFAlbumListSort2["CRITIC_RATING"] = "CriticRating,SortName";
  JFAlbumListSort2["NAME"] = "SortName";
  JFAlbumListSort2["PLAY_COUNT"] = "PlayCount";
  JFAlbumListSort2["RANDOM"] = "Random,SortName";
  JFAlbumListSort2["RECENTLY_ADDED"] = "DateCreated,SortName";
  JFAlbumListSort2["RELEASE_DATE"] = "ProductionYear,PremiereDate,SortName";
  return JFAlbumListSort2;
})(JFAlbumListSort || {});
var JFArtistListSort = /* @__PURE__ */ ((JFArtistListSort2) => {
  JFArtistListSort2["ALBUM"] = "Album,SortName";
  JFArtistListSort2["DURATION"] = "Runtime,AlbumArtist,Album,SortName";
  JFArtistListSort2["NAME"] = "SortName,Name";
  JFArtistListSort2["RANDOM"] = "Random,SortName";
  JFArtistListSort2["RECENTLY_ADDED"] = "DateCreated,SortName";
  JFArtistListSort2["RELEASE_DATE"] = "PremiereDate,AlbumArtist,Album,SortName";
  return JFArtistListSort2;
})(JFArtistListSort || {});
var JFGenreListSort = /* @__PURE__ */ ((JFGenreListSort2) => {
  JFGenreListSort2["NAME"] = "SortName";
  return JFGenreListSort2;
})(JFGenreListSort || {});
var JFPlaylistListSort = /* @__PURE__ */ ((JFPlaylistListSort2) => {
  JFPlaylistListSort2["ALBUM_ARTIST"] = "AlbumArtist,SortName";
  JFPlaylistListSort2["DURATION"] = "Runtime";
  JFPlaylistListSort2["NAME"] = "SortName";
  JFPlaylistListSort2["RECENTLY_ADDED"] = "DateCreated,SortName";
  JFPlaylistListSort2["SONG_COUNT"] = "ChildCount";
  return JFPlaylistListSort2;
})(JFPlaylistListSort || {});
var JFSongListSort = /* @__PURE__ */ ((JFSongListSort2) => {
  JFSongListSort2["ALBUM"] = "Album,SortName";
  JFSongListSort2["ALBUM_ARTIST"] = "AlbumArtist,Album,SortName";
  JFSongListSort2["ARTIST"] = "Artist,Album,SortName";
  JFSongListSort2["COMMUNITY_RATING"] = "CommunityRating,SortName";
  JFSongListSort2["DURATION"] = "Runtime,AlbumArtist,Album,SortName";
  JFSongListSort2["NAME"] = "Name";
  JFSongListSort2["PLAY_COUNT"] = "PlayCount,SortName";
  JFSongListSort2["RANDOM"] = "Random,SortName";
  JFSongListSort2["RECENTLY_ADDED"] = "DateCreated,SortName";
  JFSongListSort2["RECENTLY_PLAYED"] = "DatePlayed,SortName";
  JFSongListSort2["RELEASE_DATE"] = "PremiereDate,AlbumArtist,Album,SortName";
  return JFSongListSort2;
})(JFSongListSort || {});
var JFSortOrder = /* @__PURE__ */ ((JFSortOrder2) => {
  JFSortOrder2["ASC"] = "Ascending";
  JFSortOrder2["DESC"] = "Descending";
  return JFSortOrder2;
})(JFSortOrder || {});
const sortOrderValues$1 = ["Ascending", "Descending"];
zod.z.object({
  errors: zod.z.object({
    recursive: zod.z.array(zod.z.string())
  }),
  status: zod.z.number(),
  title: zod.z.string(),
  traceId: zod.z.string(),
  type: zod.z.string()
});
const baseParameters = zod.z.object({
  AlbumArtistIds: zod.z.string().optional(),
  ArtistIds: zod.z.string().optional(),
  ContributingArtistIds: zod.z.string().optional(),
  EnableImageTypes: zod.z.string().optional(),
  EnableTotalRecordCount: zod.z.boolean().optional(),
  EnableUserData: zod.z.boolean().optional(),
  EnableUserDataTypes: zod.z.boolean().optional(),
  ExcludeArtistIds: zod.z.string().optional(),
  ExcludeItemIds: zod.z.string().optional(),
  ExcludeItemTypes: zod.z.string().optional(),
  Fields: zod.z.array(zod.z.string()).readonly().optional(),
  FolderId: zod.z.string().optional(),
  ImageTypeLimit: zod.z.number().optional(),
  IncludeArtists: zod.z.boolean().optional(),
  IncludeGenres: zod.z.boolean().optional(),
  IncludeItemTypes: zod.z.string().optional(),
  IncludeMedia: zod.z.boolean().optional(),
  IncludePeople: zod.z.boolean().optional(),
  IncludeStudios: zod.z.boolean().optional(),
  IsFavorite: zod.z.boolean().optional(),
  Limit: zod.z.number().optional(),
  MediaTypes: zod.z.string().optional(),
  NameStartsWith: zod.z.string().optional(),
  ParentId: zod.z.string().optional(),
  Recursive: zod.z.boolean().optional(),
  SearchTerm: zod.z.string().optional(),
  SortBy: zod.z.string().optional(),
  SortOrder: zod.z.enum(sortOrderValues$1).optional(),
  StartIndex: zod.z.number().optional(),
  Tags: zod.z.string().optional(),
  UserId: zod.z.string().optional(),
  Years: zod.z.string().optional()
});
const paginationParameters$1 = zod.z.object({
  Limit: zod.z.number().optional(),
  SortOrder: zod.z.enum(sortOrderValues$1).optional(),
  StartIndex: zod.z.number().optional()
});
const pagination = zod.z.object({
  StartIndex: zod.z.number(),
  TotalRecordCount: zod.z.number()
});
const imageTags = zod.z.object({
  Logo: zod.z.string().optional(),
  Primary: zod.z.string().optional()
});
const imageBlurHashes = zod.z.object({
  Backdrop: zod.z.record(zod.z.string(), zod.z.string()).optional(),
  Logo: zod.z.record(zod.z.string(), zod.z.string()).optional(),
  Primary: zod.z.record(zod.z.string(), zod.z.string()).optional()
});
const userData = zod.z.object({
  IsFavorite: zod.z.boolean(),
  Key: zod.z.string(),
  PlaybackPositionTicks: zod.z.number(),
  PlayCount: zod.z.number(),
  Played: zod.z.boolean()
});
const externalUrl = zod.z.object({
  Name: zod.z.string(),
  Url: zod.z.string()
});
const mediaStream = zod.z.object({
  AspectRatio: zod.z.string().optional(),
  BitDepth: zod.z.number().optional(),
  BitRate: zod.z.number().optional(),
  ChannelLayout: zod.z.string().optional(),
  Channels: zod.z.number().optional(),
  Codec: zod.z.string(),
  CodecTimeBase: zod.z.string(),
  ColorSpace: zod.z.string().optional(),
  Comment: zod.z.string().optional(),
  DisplayTitle: zod.z.string().optional(),
  Height: zod.z.number().optional(),
  Index: zod.z.number(),
  IsDefault: zod.z.boolean(),
  IsExternal: zod.z.boolean(),
  IsForced: zod.z.boolean(),
  IsInterlaced: zod.z.boolean(),
  IsTextSubtitleStream: zod.z.boolean(),
  Level: zod.z.number(),
  PixelFormat: zod.z.string().optional(),
  Profile: zod.z.string().optional(),
  RealFrameRate: zod.z.number().optional(),
  RefFrames: zod.z.number().optional(),
  SampleRate: zod.z.number().optional(),
  SupportsExternalStream: zod.z.boolean(),
  TimeBase: zod.z.string(),
  Type: zod.z.string(),
  Width: zod.z.number().optional()
});
const mediaSources = zod.z.object({
  Bitrate: zod.z.number(),
  Container: zod.z.string(),
  DefaultAudioStreamIndex: zod.z.number(),
  ETag: zod.z.string(),
  Formats: zod.z.array(zod.z.any()),
  GenPtsInput: zod.z.boolean(),
  Id: zod.z.string(),
  IgnoreDts: zod.z.boolean(),
  IgnoreIndex: zod.z.boolean(),
  IsInfiniteStream: zod.z.boolean(),
  IsRemote: zod.z.boolean(),
  MediaAttachments: zod.z.array(zod.z.any()),
  MediaStreams: zod.z.array(mediaStream),
  Name: zod.z.string(),
  Path: zod.z.string(),
  Protocol: zod.z.string(),
  ReadAtNativeFramerate: zod.z.boolean(),
  RequiredHttpHeaders: zod.z.any(),
  RequiresClosing: zod.z.boolean(),
  RequiresLooping: zod.z.boolean(),
  RequiresOpening: zod.z.boolean(),
  RunTimeTicks: zod.z.number(),
  Size: zod.z.number(),
  SupportsDirectPlay: zod.z.boolean(),
  SupportsDirectStream: zod.z.boolean(),
  SupportsProbing: zod.z.boolean(),
  SupportsTranscoding: zod.z.boolean(),
  Type: zod.z.string()
});
const sessionInfo = zod.z.object({
  AdditionalUsers: zod.z.array(zod.z.any()),
  ApplicationVersion: zod.z.string(),
  Capabilities: zod.z.object({
    PlayableMediaTypes: zod.z.array(zod.z.any()),
    SupportedCommands: zod.z.array(zod.z.any()),
    SupportsContentUploading: zod.z.boolean(),
    SupportsMediaControl: zod.z.boolean(),
    SupportsPersistentIdentifier: zod.z.boolean(),
    SupportsSync: zod.z.boolean()
  }),
  Client: zod.z.string(),
  DeviceId: zod.z.string(),
  DeviceName: zod.z.string(),
  HasCustomDeviceName: zod.z.boolean(),
  Id: zod.z.string(),
  IsActive: zod.z.boolean(),
  LastActivityDate: zod.z.string(),
  LastPlaybackCheckIn: zod.z.string(),
  NowPlayingQueue: zod.z.array(zod.z.any()),
  NowPlayingQueueFullItems: zod.z.array(zod.z.any()),
  PlayableMediaTypes: zod.z.array(zod.z.any()),
  PlayState: zod.z.object({
    CanSeek: zod.z.boolean(),
    IsMuted: zod.z.boolean(),
    IsPaused: zod.z.boolean(),
    PositionTicks: zod.z.number().optional(),
    RepeatMode: zod.z.string()
  }),
  RemoteEndPoint: zod.z.string(),
  ServerId: zod.z.string(),
  SupportedCommands: zod.z.array(zod.z.any()),
  SupportsMediaControl: zod.z.boolean(),
  SupportsRemoteControl: zod.z.boolean(),
  UserId: zod.z.string(),
  UserName: zod.z.string()
});
const configuration = zod.z.object({
  DisplayCollectionsView: zod.z.boolean(),
  DisplayMissingEpisodes: zod.z.boolean(),
  EnableLocalPassword: zod.z.boolean(),
  EnableNextEpisodeAutoPlay: zod.z.boolean(),
  GroupedFolders: zod.z.array(zod.z.any()),
  HidePlayedInLatest: zod.z.boolean(),
  LatestItemsExcludes: zod.z.array(zod.z.any()),
  MyMediaExcludes: zod.z.array(zod.z.any()),
  OrderedViews: zod.z.array(zod.z.any()),
  PlayDefaultAudioTrack: zod.z.boolean(),
  RememberAudioSelections: zod.z.boolean(),
  RememberSubtitleSelections: zod.z.boolean(),
  SubtitleLanguagePreference: zod.z.string(),
  SubtitleMode: zod.z.string()
});
const policy = zod.z.object({
  AccessSchedules: zod.z.array(zod.z.any()),
  AuthenticationProviderId: zod.z.string(),
  BlockedChannels: zod.z.array(zod.z.any()),
  BlockedMediaFolders: zod.z.array(zod.z.any()),
  BlockedTags: zod.z.array(zod.z.any()),
  BlockUnratedItems: zod.z.array(zod.z.any()),
  EnableAllChannels: zod.z.boolean(),
  EnableAllDevices: zod.z.boolean(),
  EnableAllFolders: zod.z.boolean(),
  EnableAudioPlaybackTranscoding: zod.z.boolean(),
  EnableContentDeletion: zod.z.boolean(),
  EnableContentDeletionFromFolders: zod.z.array(zod.z.any()),
  EnableContentDownloading: zod.z.boolean(),
  EnabledChannels: zod.z.array(zod.z.any()),
  EnabledDevices: zod.z.array(zod.z.any()),
  EnabledFolders: zod.z.array(zod.z.any()),
  EnableLiveTvAccess: zod.z.boolean(),
  EnableLiveTvManagement: zod.z.boolean(),
  EnableMediaConversion: zod.z.boolean(),
  EnableMediaPlayback: zod.z.boolean(),
  EnablePlaybackRemuxing: zod.z.boolean(),
  EnablePublicSharing: zod.z.boolean(),
  EnableRemoteAccess: zod.z.boolean(),
  EnableRemoteControlOfOtherUsers: zod.z.boolean(),
  EnableSharedDeviceControl: zod.z.boolean(),
  EnableSyncTranscoding: zod.z.boolean(),
  EnableUserPreferenceAccess: zod.z.boolean(),
  EnableVideoPlaybackTranscoding: zod.z.boolean(),
  ForceRemoteSourceTranscoding: zod.z.boolean(),
  InvalidLoginAttemptCount: zod.z.number(),
  IsAdministrator: zod.z.boolean(),
  IsDisabled: zod.z.boolean(),
  IsHidden: zod.z.boolean(),
  LoginAttemptsBeforeLockout: zod.z.number(),
  MaxActiveSessions: zod.z.number(),
  PasswordResetProviderId: zod.z.string(),
  RemoteClientBitrateLimit: zod.z.number(),
  SyncPlayAccess: zod.z.string()
});
const user$1 = zod.z.object({
  Configuration: configuration,
  EnableAutoLogin: zod.z.boolean(),
  HasConfiguredEasyPassword: zod.z.boolean(),
  HasConfiguredPassword: zod.z.boolean(),
  HasPassword: zod.z.boolean(),
  Id: zod.z.string(),
  LastActivityDate: zod.z.string(),
  LastLoginDate: zod.z.string(),
  Name: zod.z.string(),
  Policy: policy,
  ServerId: zod.z.string()
});
zod.z.object({
  Pw: zod.z.string(),
  Username: zod.z.string()
});
zod.z.object({
  AccessToken: zod.z.string(),
  ServerId: zod.z.string(),
  SessionInfo: sessionInfo,
  User: user$1
});
zod.z.object({
  AppName: zod.z.string().optional(),
  AppVersion: zod.z.string().optional(),
  Authenticated: zod.z.boolean().optional(),
  Code: zod.z.string().optional(),
  DateAdded: zod.z.string().optional(),
  DeviceId: zod.z.string().optional(),
  DeviceName: zod.z.string().optional(),
  Secret: zod.z.string().optional()
});
zod.z.object({
  Secret: zod.z.string()
});
const genreItem = zod.z.object({
  Id: zod.z.string(),
  Name: zod.z.string()
});
const genre$1 = zod.z.object({
  BackdropImageTags: zod.z.array(zod.z.any()),
  ChannelId: zod.z.null(),
  Id: zod.z.string(),
  ImageBlurHashes: imageBlurHashes,
  ImageTags: imageTags,
  LocationType: zod.z.string(),
  Name: zod.z.string(),
  ServerId: zod.z.string(),
  Type: zod.z.string()
});
pagination.extend({
  Items: zod.z.array(genre$1)
});
const genreListSort$1 = {
  NAME: "SortName"
};
paginationParameters$1.merge(
  baseParameters.extend({
    SearchTerm: zod.z.string().optional(),
    SortBy: zod.z.nativeEnum(genreListSort$1).optional()
  })
);
const musicFolder = zod.z.object({
  BackdropImageTags: zod.z.array(zod.z.string()),
  ChannelId: zod.z.null(),
  CollectionType: zod.z.string(),
  Id: zod.z.string(),
  ImageBlurHashes: imageBlurHashes,
  ImageTags: imageTags,
  IsFolder: zod.z.boolean(),
  LocationType: zod.z.string(),
  Name: zod.z.string(),
  ServerId: zod.z.string(),
  Type: zod.z.string(),
  UserData: userData
});
zod.z.object({
  UserId: zod.z.string()
});
zod.z.object({
  Items: zod.z.array(musicFolder)
});
const playlist$1 = zod.z.object({
  BackdropImageTags: zod.z.array(zod.z.string()),
  ChannelId: zod.z.null(),
  ChildCount: zod.z.number().optional(),
  DateCreated: zod.z.string(),
  GenreItems: zod.z.array(genreItem),
  Genres: zod.z.array(zod.z.string()),
  Id: zod.z.string(),
  ImageBlurHashes: imageBlurHashes,
  ImageTags: imageTags,
  IsFolder: zod.z.boolean(),
  LocationType: zod.z.string(),
  MediaType: zod.z.string(),
  Name: zod.z.string(),
  Overview: zod.z.string().optional(),
  RunTimeTicks: zod.z.number(),
  ServerId: zod.z.string(),
  Type: zod.z.string(),
  UserData: userData
});
const playlistListSort = {
  ALBUM_ARTIST: "AlbumArtist,SortName",
  DURATION: "Runtime",
  NAME: "SortName",
  RECENTLY_ADDED: "DateCreated,SortName",
  SONG_COUNT: "ChildCount"
};
paginationParameters$1.merge(
  baseParameters.extend({
    IncludeItemTypes: zod.z.literal("Playlist"),
    SortBy: zod.z.nativeEnum(playlistListSort).optional()
  })
);
pagination.extend({
  Items: zod.z.array(playlist$1)
});
const genericItem = zod.z.object({
  Id: zod.z.string(),
  Name: zod.z.string()
});
const participant$1 = zod.z.object({
  Id: zod.z.string(),
  Name: zod.z.string(),
  Type: zod.z.string().optional()
});
const providerIds = zod.z.object({
  MusicBrainzAlbum: zod.z.string().optional(),
  MusicBrainzAlbumArtist: zod.z.string().optional(),
  MusicBrainzArtist: zod.z.string().optional(),
  MusicBrainzRecording: zod.z.string().optional(),
  MusicBrainzReleaseGroup: zod.z.string().optional(),
  MusicBrainzTrack: zod.z.string().optional()
});
const song$1 = zod.z.object({
  Album: zod.z.string(),
  AlbumArtist: zod.z.string(),
  AlbumArtists: zod.z.array(genericItem),
  AlbumId: zod.z.string().optional(),
  AlbumNormalizationGain: zod.z.number().optional(),
  AlbumPrimaryImageTag: zod.z.string(),
  ArtistItems: zod.z.array(genericItem),
  Artists: zod.z.array(zod.z.string()),
  BackdropImageTags: zod.z.array(zod.z.string()),
  ChannelId: zod.z.null(),
  DateCreated: zod.z.string(),
  ExternalUrls: zod.z.array(externalUrl),
  GenreItems: zod.z.array(genericItem),
  Genres: zod.z.array(zod.z.string()),
  Id: zod.z.string(),
  ImageBlurHashes: imageBlurHashes,
  ImageTags: imageTags,
  IndexNumber: zod.z.number(),
  IsFolder: zod.z.boolean(),
  LocationType: zod.z.string(),
  LUFS: zod.z.number().optional(),
  MediaSources: zod.z.array(mediaSources),
  MediaType: zod.z.string(),
  Name: zod.z.string(),
  NormalizationGain: zod.z.number().optional(),
  ParentId: zod.z.string().optional(),
  ParentIndexNumber: zod.z.number(),
  People: participant$1.array().optional(),
  PlaylistItemId: zod.z.string().optional(),
  PremiereDate: zod.z.string().optional(),
  ProductionYear: zod.z.number(),
  ProviderIds: providerIds.optional(),
  RunTimeTicks: zod.z.number(),
  ServerId: zod.z.string(),
  SortName: zod.z.string().optional(),
  Tags: zod.z.string().array().optional(),
  Type: zod.z.string(),
  UserData: userData.optional()
});
const albumArtist$1 = zod.z.object({
  AlbumCount: zod.z.number().optional(),
  BackdropImageTags: zod.z.array(zod.z.string()),
  ChannelId: zod.z.null(),
  DateCreated: zod.z.string(),
  ExternalUrls: zod.z.array(externalUrl),
  GenreItems: zod.z.array(genreItem),
  Genres: zod.z.array(zod.z.string()),
  Id: zod.z.string(),
  ImageBlurHashes: imageBlurHashes,
  ImageTags: imageTags,
  LocationType: zod.z.string(),
  Name: zod.z.string(),
  Overview: zod.z.string(),
  ProviderIds: providerIds.optional(),
  RunTimeTicks: zod.z.number(),
  ServerId: zod.z.string(),
  SongCount: zod.z.number().optional(),
  Type: zod.z.string(),
  UserData: userData.optional()
});
const studio = zod.z.object({
  Id: zod.z.string(),
  Name: zod.z.string()
});
const album$1 = zod.z.object({
  AlbumArtist: zod.z.string(),
  AlbumArtists: zod.z.array(genericItem),
  AlbumPrimaryImageTag: zod.z.string(),
  ArtistItems: zod.z.array(genericItem),
  Artists: zod.z.array(zod.z.string()),
  ChannelId: zod.z.null(),
  ChildCount: zod.z.number().optional(),
  DateCreated: zod.z.string(),
  DateLastMediaAdded: zod.z.string().optional(),
  ExternalUrls: zod.z.array(externalUrl),
  GenreItems: zod.z.array(genericItem),
  Genres: zod.z.array(zod.z.string()),
  Id: zod.z.string(),
  ImageBlurHashes: imageBlurHashes,
  ImageTags: imageTags,
  IsFolder: zod.z.boolean(),
  LocationType: zod.z.string(),
  Name: zod.z.string(),
  ParentLogoImageTag: zod.z.string(),
  ParentLogoItemId: zod.z.string(),
  People: participant$1.array().optional(),
  PremiereDate: zod.z.string().optional(),
  ProductionYear: zod.z.number(),
  ProviderIds: providerIds.optional(),
  RunTimeTicks: zod.z.number(),
  ServerId: zod.z.string(),
  Songs: zod.z.array(song$1).optional(),
  // This is not a native Jellyfin property -- this is used for combined album detail
  SortName: zod.z.string().optional(),
  Studios: zod.z.array(studio),
  Tags: zod.z.string().array().optional(),
  Type: zod.z.string(),
  UserData: userData.optional()
});
const albumListSort = {
  ALBUM_ARTIST: "AlbumArtist,SortName",
  COMMUNITY_RATING: "CommunityRating,SortName",
  CRITIC_RATING: "CriticRating,SortName",
  NAME: "SortName",
  PLAY_COUNT: "PlayCount",
  RANDOM: "Random,SortName",
  RECENTLY_ADDED: "DateCreated,SortName",
  RELEASE_DATE: "ProductionYear,PremiereDate,SortName"
};
paginationParameters$1.merge(
  baseParameters.extend({
    Filters: zod.z.string().optional(),
    GenreIds: zod.z.string().optional(),
    Genres: zod.z.string().optional(),
    IncludeItemTypes: zod.z.literal("MusicAlbum"),
    IsFavorite: zod.z.boolean().optional(),
    SearchTerm: zod.z.string().optional(),
    SortBy: zod.z.nativeEnum(albumListSort).optional(),
    Tags: zod.z.string().optional(),
    Years: zod.z.string().optional()
  })
);
pagination.extend({
  Items: zod.z.array(album$1)
});
const albumArtistListSort = {
  ALBUM: "Album,SortName",
  DURATION: "Runtime,AlbumArtist,Album,SortName",
  NAME: "SortName,Name",
  RANDOM: "Random,SortName",
  RECENTLY_ADDED: "DateCreated,SortName",
  RELEASE_DATE: "PremiereDate,AlbumArtist,Album,SortName"
};
paginationParameters$1.merge(
  baseParameters.extend({
    Filters: zod.z.string().optional(),
    Genres: zod.z.string().optional(),
    SortBy: zod.z.nativeEnum(albumArtistListSort).optional(),
    Years: zod.z.string().optional()
  })
);
pagination.extend({
  Items: zod.z.array(albumArtist$1)
});
baseParameters.extend({
  Limit: zod.z.number().optional()
});
const songListSort = {
  ALBUM: "Album,SortName",
  ALBUM_ARTIST: "AlbumArtist,Album,SortName",
  ALBUM_DETAIL: "ParentIndexNumber,IndexNumber,SortName",
  ARTIST: "Artist,Album,SortName",
  COMMUNITY_RATING: "CommunityRating,SortName",
  DURATION: "Runtime,AlbumArtist,Album,SortName",
  NAME: "Name",
  PLAY_COUNT: "PlayCount,SortName",
  RANDOM: "Random,SortName",
  RECENTLY_ADDED: "DateCreated,SortName",
  RECENTLY_PLAYED: "DatePlayed,SortName",
  RELEASE_DATE: "PremiereDate,AlbumArtist,Album,SortName"
};
paginationParameters$1.merge(
  baseParameters.extend({
    AlbumArtistIds: zod.z.string().optional(),
    AlbumIds: zod.z.string().optional(),
    ArtistIds: zod.z.string().optional(),
    Filters: zod.z.string().optional(),
    GenreIds: zod.z.string().optional(),
    Genres: zod.z.string().optional(),
    IsFavorite: zod.z.boolean().optional(),
    IsPlayed: zod.z.boolean().optional(),
    SearchTerm: zod.z.string().optional(),
    SortBy: zod.z.nativeEnum(songListSort).optional(),
    Tags: zod.z.string().optional(),
    Years: zod.z.string().optional()
  })
);
pagination.extend({
  Items: zod.z.array(song$1)
});
baseParameters.extend({
  Ids: zod.z.string()
});
zod.z.object({
  IsPublic: zod.z.boolean().optional(),
  MediaType: zod.z.literal("Audio"),
  Name: zod.z.string(),
  UserId: zod.z.string()
});
zod.z.object({
  Id: zod.z.string()
});
zod.z.null();
zod.z.object({
  Ids: zod.z.string().array().optional(),
  IsPublic: zod.z.boolean().optional(),
  Name: zod.z.string().optional()
});
zod.z.object({
  Added: zod.z.number()
});
zod.z.object({
  Ids: zod.z.string(),
  UserId: zod.z.string()
});
zod.z.null();
zod.z.object({
  EntryIds: zod.z.string()
});
zod.z.null();
zod.z.null();
zod.z.null();
zod.z.object({
  Id: zod.z.string()
});
const scrobbleParameters = zod.z.object({
  EventName: zod.z.string().optional(),
  IsPaused: zod.z.boolean().optional(),
  ItemId: zod.z.string(),
  NowPlayingQueue: zod.z.array(
    zod.z.object({
      Id: zod.z.string(),
      PlaylistItemId: zod.z.string().optional()
    })
  ).optional(),
  PositionTicks: zod.z.number().optional()
});
zod.z.any();
zod.z.object({
  IsFavorite: zod.z.boolean(),
  ItemId: zod.z.string(),
  Key: zod.z.string(),
  LastPlayedDate: zod.z.string(),
  Likes: zod.z.boolean(),
  PlaybackPositionTicks: zod.z.number(),
  PlayCount: zod.z.number(),
  Played: zod.z.boolean(),
  PlayedPercentage: zod.z.number(),
  Rating: zod.z.number(),
  UnplayedItemCount: zod.z.number()
});
zod.z.object({});
paginationParameters$1.merge(baseParameters);
zod.z.any();
const lyricText = zod.z.object({
  Start: zod.z.number().optional(),
  Text: zod.z.string()
});
zod.z.object({
  Lyrics: zod.z.array(lyricText)
});
zod.z.object({
  Version: zod.z.string()
});
const taskTriggerInfo = zod.z.object({
  DayOfWeek: zod.z.string().nullish(),
  IntervalTicks: zod.z.number().nullish(),
  MaxRuntimeTicks: zod.z.number().nullish(),
  TimeOfDayTicks: zod.z.number().nullish(),
  Type: zod.z.string().nullish()
});
const taskResult = zod.z.object({
  EndTimeUtc: zod.z.string().nullish(),
  ErrorMessage: zod.z.string().nullish(),
  Id: zod.z.string().nullish(),
  Key: zod.z.string().nullish(),
  LongErrorMessage: zod.z.string().nullish(),
  Name: zod.z.string().nullish(),
  StartTimeUtc: zod.z.string().nullish(),
  Status: zod.z.string().nullish()
});
const taskInfo = zod.z.object({
  Category: zod.z.string().nullish(),
  CurrentProgressPercentage: zod.z.number().nullish(),
  Description: zod.z.string().nullish(),
  Id: zod.z.string().nullish(),
  IsHidden: zod.z.boolean().optional(),
  Key: zod.z.string().nullish(),
  LastExecutionResult: taskResult.nullish(),
  Name: zod.z.string().nullish(),
  State: zod.z.enum(["Idle", "Cancelling", "Running"]).optional(),
  Triggers: zod.z.array(taskTriggerInfo).nullish()
});
zod.z.array(taskInfo);
zod.z.object({
  Fields: zod.z.array(zod.z.string()).readonly().optional(),
  Limit: zod.z.number().optional(),
  UserId: zod.z.string().optional()
});
pagination.extend({
  Items: zod.z.array(song$1)
});
zod.z.null();
zod.z.object({
  IncludeItemTypes: zod.z.string().optional(),
  ParentId: zod.z.string().optional(),
  UserId: zod.z.string().optional()
});
zod.z.object({
  Genres: zod.z.string().array().optional(),
  Tags: zod.z.string().array().optional(),
  Years: zod.z.number().array().optional()
});
const folder = zod.z.object({
  BackdropImageTags: zod.z.array(zod.z.string()),
  ChannelId: zod.z.null(),
  CollectionType: zod.z.string(),
  Id: zod.z.string(),
  ImageBlurHashes: imageBlurHashes,
  ImageTags: imageTags,
  IsFolder: zod.z.boolean(),
  LocationType: zod.z.string(),
  MediaType: zod.z.string(),
  Name: zod.z.string(),
  ParentId: zod.z.string().optional(),
  ServerId: zod.z.string(),
  Type: zod.z.string(),
  UserData: userData.optional()
});
pagination.extend({
  Items: zod.z.array(folder)
});
zod.z.object({
  Fields: zod.z.array(zod.z.string()).readonly().optional(),
  ParentId: zod.z.string().optional(),
  SortBy: zod.z.string().optional(),
  SortOrder: zod.z.enum(sortOrderValues$1).optional()
});
const queueItem = zod.z.object({
  Id: zod.z.string(),
  PlaylistItemId: zod.z.string().optional()
});
scrobbleParameters.merge(
  zod.z.object({
    NowPlayingQueue: zod.z.array(queueItem),
    PlaylistItemId: zod.z.string().optional()
  })
);
zod.z.object({});
zod.z.array(
  sessionInfo.merge(
    zod.z.object({
      PlaylistItemId: zod.z.string().optional()
    })
  )
);
paginationParameters$1.merge(
  baseParameters.extend({
    NameStartsWithOrGreater: zod.z.string().optional()
  })
);
zod.z.object({
  Items: zod.z.array(studio)
});
var NDAlbumArtistListSort = /* @__PURE__ */ ((NDAlbumArtistListSort2) => {
  NDAlbumArtistListSort2["ALBUM_COUNT"] = "albumCount";
  NDAlbumArtistListSort2["FAVORITED"] = "starred_at";
  NDAlbumArtistListSort2["NAME"] = "name";
  NDAlbumArtistListSort2["PLAY_COUNT"] = "playCount";
  NDAlbumArtistListSort2["RATING"] = "rating";
  NDAlbumArtistListSort2["SONG_COUNT"] = "songCount";
  return NDAlbumArtistListSort2;
})(NDAlbumArtistListSort || {});
var NDAlbumListSort = /* @__PURE__ */ ((NDAlbumListSort2) => {
  NDAlbumListSort2["ALBUM_ARTIST"] = "album_artist";
  NDAlbumListSort2["ARTIST"] = "artist";
  NDAlbumListSort2["DURATION"] = "duration";
  NDAlbumListSort2["EXPLICIT_STATUS"] = "explicitStatus";
  NDAlbumListSort2["NAME"] = "name";
  NDAlbumListSort2["PLAY_COUNT"] = "play_count";
  NDAlbumListSort2["PLAY_DATE"] = "play_date";
  NDAlbumListSort2["RANDOM"] = "random";
  NDAlbumListSort2["RATING"] = "rating";
  NDAlbumListSort2["RECENTLY_ADDED"] = "recently_added";
  NDAlbumListSort2["SONG_COUNT"] = "songCount";
  NDAlbumListSort2["STARRED"] = "starred_at";
  NDAlbumListSort2["YEAR"] = "max_year";
  return NDAlbumListSort2;
})(NDAlbumListSort || {});
var NDGenreListSort = /* @__PURE__ */ ((NDGenreListSort2) => {
  NDGenreListSort2["ALBUM_COUNT"] = "albumCount";
  NDGenreListSort2["NAME"] = "name";
  NDGenreListSort2["SONG_COUNT"] = "songCount";
  return NDGenreListSort2;
})(NDGenreListSort || {});
var NDPlaylistListSort = /* @__PURE__ */ ((NDPlaylistListSort2) => {
  NDPlaylistListSort2["DURATION"] = "duration";
  NDPlaylistListSort2["NAME"] = "name";
  NDPlaylistListSort2["OWNER"] = "owner_name";
  NDPlaylistListSort2["PUBLIC"] = "public";
  NDPlaylistListSort2["SONG_COUNT"] = "songCount";
  NDPlaylistListSort2["UPDATED_AT"] = "updatedAt";
  return NDPlaylistListSort2;
})(NDPlaylistListSort || {});
var NDSongListSort = /* @__PURE__ */ ((NDSongListSort2) => {
  NDSongListSort2["ALBUM"] = "album";
  NDSongListSort2["ALBUM_ARTIST"] = "order_album_artist_name";
  NDSongListSort2["ALBUM_SONGS"] = "album";
  NDSongListSort2["ARTIST"] = "artist";
  NDSongListSort2["BPM"] = "bpm";
  NDSongListSort2["CHANNELS"] = "channels";
  NDSongListSort2["COMMENT"] = "comment";
  NDSongListSort2["DURATION"] = "duration";
  NDSongListSort2["EXPLICIT_STATUS"] = "explicitStatus";
  NDSongListSort2["FAVORITED"] = "starred_at";
  NDSongListSort2["GENRE"] = "genre";
  NDSongListSort2["ID"] = "id";
  NDSongListSort2["PLAY_COUNT"] = "playCount";
  NDSongListSort2["PLAY_DATE"] = "playDate";
  NDSongListSort2["RANDOM"] = "random";
  NDSongListSort2["RATING"] = "rating";
  NDSongListSort2["RECENTLY_ADDED"] = "createdAt";
  NDSongListSort2["RELEASE_YEAR"] = "releaseYear";
  NDSongListSort2["TITLE"] = "title";
  NDSongListSort2["TRACK"] = "track";
  NDSongListSort2["YEAR"] = "year";
  return NDSongListSort2;
})(NDSongListSort || {});
var NDSortOrder = /* @__PURE__ */ ((NDSortOrder2) => {
  NDSortOrder2["ASC"] = "ASC";
  NDSortOrder2["DESC"] = "DESC";
  return NDSortOrder2;
})(NDSortOrder || {});
const NDSongQueryFields = [
  { label: "Album", type: "string", value: "album" },
  { label: "Album Artist", type: "string", value: "albumartist" },
  { label: "Album Artists", type: "string", value: "albumartists" },
  { label: "Album Comment", type: "string", value: "albumcomment" },
  { label: "Album Date Added", type: "date", value: "albumdateadded" },
  { label: "Album Date Modified", type: "date", value: "albumdatemodified" },
  { label: "Album Duration", type: "number", value: "albumduration" },
  { label: "Album Song Count", type: "number", value: "albumsongcount" },
  { label: "Album Size", type: "number", value: "albumsize" },
  { label: "Album Date Favorited", type: "date", value: "albumdateloved" },
  { label: "Album Date Last Played", type: "date", value: "albumlastplayed" },
  { label: "Album Date Rated", type: "date", value: "albumdaterated" },
  { label: "Album Is Favorite", type: "boolean", value: "albumloved" },
  { label: "Album Play Count", type: "number", value: "albumplaycount" },
  { label: "Album Rating", type: "number", value: "albumrating" },
  { label: "Album Type", type: "string", value: "albumtype" },
  { label: "Album Version", type: "string", value: "albumversion" },
  { label: "Arranger", type: "string", value: "arranger" },
  { label: "Artist", type: "string", value: "artist" },
  { label: "Artist Date Favorited", type: "date", value: "artistdateloved" },
  { label: "Artist Date Last Played", type: "date", value: "artistlastplayed" },
  { label: "Artist Date Rated", type: "date", value: "artistdaterated" },
  { label: "Artist Is Favorite", type: "boolean", value: "artistloved" },
  { label: "Artist Play Count", type: "number", value: "artistplaycount" },
  { label: "Artist Rating", type: "number", value: "artistrating" },
  { label: "Artists", type: "string", value: "artists" },
  { label: "ASIN", type: "string", value: "asin" },
  { label: "Average Rating", type: "number", value: "averagerating" },
  { label: "Barcode", type: "string", value: "barcode" },
  { label: "Bit Depth", type: "number", value: "bitdepth" },
  { label: "Bitrate", type: "number", value: "bitrate" },
  { label: "BPM", type: "number", value: "bpm" },
  { label: "Catalog Number", type: "string", value: "catalognumber" },
  { label: "Channels", type: "number", value: "channels" },
  { label: "Comment", type: "string", value: "comment" },
  { label: "Composer", type: "string", value: "composer" },
  { label: "Codec", type: "string", value: "codec" },
  { label: "Conductor", type: "string", value: "conductor" },
  { label: "Copyright", type: "string", value: "copyright" },
  { label: "Date Added", type: "date", value: "dateadded" },
  { label: "Date Favorited", type: "date", value: "dateloved" },
  { label: "Date Last Played", type: "date", value: "lastplayed" },
  { label: "Date Modified", type: "date", value: "datemodified" },
  { label: "DJ Mixer", type: "string", value: "djmixer" },
  { label: "Director", type: "string", value: "director" },
  { label: "Disc Number", type: "number", value: "discnumber" },
  { label: "Disc Subtitle", type: "string", value: "discsubtitle" },
  { label: "Disc Total", type: "number", value: "disctotal" },
  { label: "Duration", type: "number", value: "duration" },
  { label: "Encoded By", type: "string", value: "encodedby" },
  { label: "Encoder Settings", type: "string", value: "encodersettings" },
  { label: "Engineer", type: "string", value: "engineer" },
  { label: "Explicit Status", type: "string", value: "explicitstatus" },
  { label: "File Path", type: "string", value: "filepath" },
  { label: "File Type", type: "string", value: "filetype" },
  { label: "Genre", type: "string", value: "genre" },
  { label: "Grouping", type: "string", value: "grouping" },
  { label: "Has CoverArt", type: "boolean", value: "hascoverart" },
  { label: "Is Compilation", type: "boolean", value: "compilation" },
  { label: "Is Favorite", type: "boolean", value: "loved" },
  { label: "ISRC", type: "string", value: "isrc" },
  { label: "Key", type: "string", value: "key" },
  { label: "Language", type: "string", value: "language" },
  { label: "License", type: "string", value: "license" },
  { label: "Library Id", type: "string", value: "library_id" },
  { label: "Lyricist", type: "string", value: "lyricist" },
  { label: "Lyrics", type: "string", value: "lyrics" },
  { label: "Media", type: "string", value: "media" },
  { label: "Missing", type: "boolean", value: "missing" },
  { label: "Mixer", type: "string", value: "mixer" },
  { label: "Mood", type: "string", value: "mood" },
  { label: "Movement", type: "string", value: "movement" },
  { label: "Movement Name", type: "string", value: "movementname" },
  { label: "Movement Total", type: "number", value: "movementtotal" },
  { label: "MusicBrainz Album Artist Id", type: "string", value: "mbz_album_artist_id" },
  { label: "MusicBrainz Album Id", type: "string", value: "mbz_album_id" },
  { label: "MusicBrainz Artist Id", type: "string", value: "mbz_artist_id" },
  { label: "MusicBrainz Arranger Id", type: "string", value: "musicbrainz_arrangerid" },
  { label: "MusicBrainz Composer Id", type: "string", value: "musicbrainz_composerid" },
  { label: "MusicBrainz Conductor Id", type: "string", value: "musicbrainz_conductorid" },
  { label: "MusicBrainz Director Id", type: "string", value: "musicbrainz_directorid" },
  { label: "MusicBrainz Disc Id", type: "string", value: "musicbrainz_discid" },
  { label: "MusicBrainz DJ Mixer Id", type: "string", value: "musicbrainz_djmixerid" },
  { label: "MusicBrainz Engineer Id", type: "string", value: "musicbrainz_engineerid" },
  { label: "MusicBrainz Lyricist Id", type: "string", value: "musicbrainz_lyricistid" },
  { label: "MusicBrainz Mixer Id", type: "string", value: "musicbrainz_mixerid" },
  { label: "MusicBrainz Performer Id", type: "string", value: "musicbrainz_performerid" },
  { label: "MusicBrainz Producer Id", type: "string", value: "musicbrainz_producerid" },
  { label: "MusicBrainz Recording Id", type: "string", value: "mbz_recording_id" },
  { label: "MusicBrainz Release Group Id", type: "string", value: "mbz_release_group_id" },
  { label: "MusicBrainz Release Track Id", type: "string", value: "mbz_release_track_id" },
  { label: "MusicBrainz Remixer Id", type: "string", value: "musicbrainz_remixerid" },
  { label: "MusicBrainz Track Id", type: "string", value: "musicbrainz_trackid" },
  { label: "MusicBrainz Work Id", type: "string", value: "musicbrainz_workid" },
  { label: "Name", type: "string", value: "title" },
  { label: "Original Date", type: "date", value: "originaldate" },
  { label: "Original Year", type: "number", value: "originalyear" },
  { label: "Performer", type: "string", value: "performer" },
  { label: "Play Count", type: "number", value: "playcount" },
  { label: "Playlist", type: "playlist", value: "id" },
  { label: "Producer", type: "string", value: "producer" },
  { label: "R128 Album Gain", type: "number", value: "r128_album_gain" },
  { label: "R128 Track Gain", type: "number", value: "r128_track_gain" },
  { label: "Rating", type: "number", value: "rating" },
  { label: "Record Label", type: "string", value: "recordlabel" },
  { label: "Recording Date", type: "date", value: "recordingdate" },
  { label: "Release Country", type: "string", value: "releasecountry" },
  { label: "Release Date", type: "date", value: "releasedate" },
  { label: "Release Status", type: "string", value: "releasestatus" },
  { label: "Release Type", type: "string", value: "releasetype" },
  { label: "ReplayGain Album Gain", type: "number", value: "replaygain_album_gain" },
  { label: "ReplayGain Album Peak", type: "number", value: "replaygain_album_peak" },
  { label: "ReplayGain Track Gain", type: "number", value: "replaygain_track_gain" },
  { label: "ReplayGain Track Peak", type: "number", value: "replaygain_track_peak" },
  { label: "Remixer", type: "string", value: "remixer" },
  { label: "Script", type: "string", value: "script" },
  { label: "Sample Rate", type: "number", value: "samplerate" },
  { label: "Size", type: "number", value: "size" },
  { label: "Sort Album", type: "string", value: "sortalbum" },
  { label: "Sort Album Artist", type: "string", value: "sortalbumartist" },
  { label: "Sort Album Artists", type: "string", value: "albumartistssort" },
  { label: "Sort Artist", type: "string", value: "sortartist" },
  { label: "Sort Artists", type: "string", value: "artistssort" },
  { label: "Sort Composer", type: "string", value: "composersort" },
  { label: "Sort Lyricist", type: "string", value: "lyricistsort" },
  { label: "Sort Name", type: "string", value: "sorttitle" },
  { label: "Subtitle", type: "string", value: "subtitle" },
  { label: "Track Number", type: "number", value: "tracknumber" },
  { label: "Track Total", type: "number", value: "tracktotal" },
  { label: "Website", type: "string", value: "website" },
  { label: "Work", type: "string", value: "work" },
  { label: "Year", type: "number", value: "year" }
];
NDSongQueryFields.reduce(
  (acc, field) => {
    acc[field.value] = field.label;
    return acc;
  },
  {}
);
[
  {
    label: i18n.t("filterOperator.inPlaylist"),
    value: "inPlaylist"
  },
  {
    label: i18n.t("filterOperator.notInPlaylist"),
    value: "notInPlaylist"
  }
];
const NDPresenceOperators = [
  {
    label: i18n.t("filterOperator.isMissing"),
    value: "isMissing"
  },
  {
    label: i18n.t("filterOperator.isPresent"),
    value: "isPresent"
  }
];
[
  {
    label: i18n.t("filterOperator.is"),
    value: "is"
  },
  {
    label: i18n.t("filterOperator.isNot"),
    value: "isNot"
  },
  ...NDPresenceOperators,
  {
    label: i18n.t("filterOperator.before"),
    value: "before"
  },
  {
    label: i18n.t("filterOperator.after"),
    value: "after"
  },
  {
    label: i18n.t("filterOperator.inTheLast"),
    value: "inTheLast"
  },
  {
    label: i18n.t("filterOperator.notInTheLast"),
    value: "notInTheLast"
  },
  {
    label: i18n.t("filterOperator.inTheRange"),
    value: "inTheRange"
  },
  {
    label: i18n.t("filterOperator.beforeDate"),
    value: "beforeDate"
  },
  {
    label: i18n.t("filterOperator.afterDate"),
    value: "afterDate"
  },
  {
    label: i18n.t("filterOperator.inTheRangeDate"),
    value: "inTheRangeDate"
  }
];
[
  {
    label: i18n.t("filterOperator.is"),
    value: "is"
  },
  {
    label: i18n.t("filterOperator.isNot"),
    value: "isNot"
  },
  ...NDPresenceOperators,
  {
    label: i18n.t("filterOperator.contains"),
    value: "contains"
  },
  {
    label: i18n.t("filterOperator.notContains"),
    value: "notContains"
  },
  {
    label: i18n.t("filterOperator.startsWith"),
    value: "startsWith"
  },
  {
    label: i18n.t("filterOperator.endsWith"),
    value: "endsWith"
  }
];
[
  {
    label: i18n.t("filterOperator.is"),
    value: "is"
  },
  {
    label: i18n.t("filterOperator.isNot"),
    value: "isNot"
  },
  ...NDPresenceOperators
];
[
  {
    label: i18n.t("filterOperator.is"),
    value: "is"
  },
  {
    label: i18n.t("filterOperator.isNot"),
    value: "isNot"
  },
  ...NDPresenceOperators,
  {
    label: i18n.t("filterOperator.contains"),
    value: "contains"
  },
  {
    label: i18n.t("filterOperator.notContains"),
    value: "notContains"
  },
  {
    label: i18n.t("filterOperator.isGreaterThan"),
    value: "gt"
  },
  {
    label: i18n.t("filterOperator.isLessThan"),
    value: "lt"
  },
  {
    label: i18n.t("filterOperator.inTheRange"),
    value: "inTheRange"
  }
];
var NDUserListSort = /* @__PURE__ */ ((NDUserListSort2) => {
  NDUserListSort2["NAME"] = "name";
  return NDUserListSort2;
})(NDUserListSort || {});
const sortOrderValues = ["ASC", "DESC"];
zod.z.string();
const paginationParameters = zod.z.object({
  _end: zod.z.number().optional(),
  _order: zod.z.enum(sortOrderValues),
  _start: zod.z.number().optional()
});
const optionalPaginationParameters = paginationParameters.partial();
zod.z.object({
  id: zod.z.string(),
  isAdmin: zod.z.boolean(),
  name: zod.z.string(),
  subsonicSalt: zod.z.string(),
  subsonicToken: zod.z.string(),
  token: zod.z.string(),
  username: zod.z.string()
});
zod.z.object({
  password: zod.z.string(),
  username: zod.z.string()
});
const user = zod.z.object({
  createdAt: zod.z.string(),
  email: zod.z.string().optional(),
  id: zod.z.string(),
  isAdmin: zod.z.boolean(),
  lastAccessAt: zod.z.string(),
  lastLoginAt: zod.z.string(),
  name: zod.z.string(),
  updatedAt: zod.z.string(),
  userName: zod.z.string()
});
zod.z.array(user);
const ndUserListSort = {
  NAME: "name"
};
paginationParameters.extend({
  _sort: zod.z.nativeEnum(ndUserListSort).optional()
});
const genre = zod.z.object({
  id: zod.z.string(),
  name: zod.z.string()
});
const genreListSort = {
  NAME: "name",
  SONG_COUNT: "songCount"
};
paginationParameters.extend({
  _sort: zod.z.nativeEnum(genreListSort).optional(),
  library_id: zod.z.array(zod.z.string()).optional(),
  name: zod.z.string().optional()
});
zod.z.array(genre);
const stats = zod.z.object({
  albumCount: zod.z.number(),
  size: zod.z.number(),
  songCount: zod.z.number()
});
const albumArtist = zod.z.object({
  albumCount: zod.z.number(),
  biography: zod.z.string().optional(),
  createdAt: zod.z.string().optional(),
  dominantColor: zod.z.string().optional(),
  externalInfoUpdatedAt: zod.z.string().optional(),
  externalUrl: zod.z.string().optional(),
  fullText: zod.z.string().optional(),
  genres: zod.z.array(genre).optional(),
  id: zod.z.string(),
  imageAbsent: zod.z.boolean().optional(),
  imageHash: zod.z.string().optional(),
  imageHeight: zod.z.number().optional(),
  imageWidth: zod.z.number().optional(),
  largeImageUrl: zod.z.string().optional(),
  mbzArtistId: zod.z.string().optional(),
  mediumImageUrl: zod.z.string().optional(),
  missing: zod.z.boolean().optional(),
  name: zod.z.string(),
  orderArtistName: zod.z.string().optional(),
  playCount: zod.z.number().optional(),
  playDate: zod.z.string().optional(),
  ratedAt: zod.z.string().optional(),
  rating: zod.z.number().optional(),
  size: zod.z.number(),
  smallImageUrl: zod.z.string().optional(),
  songCount: zod.z.number(),
  sortArtistName: zod.z.string().optional(),
  starred: zod.z.boolean().optional(),
  starredAt: zod.z.string().optional(),
  stats: zod.z.record(zod.z.string(), stats).optional(),
  thumbHash: zod.z.string().optional(),
  updatedAt: zod.z.string().optional(),
  uploadedImage: zod.z.string().optional()
});
zod.z.array(albumArtist);
paginationParameters.extend({
  _sort: zod.z.nativeEnum(NDAlbumArtistListSort).optional(),
  genre_id: zod.z.string().optional(),
  library_id: zod.z.array(zod.z.string()).optional(),
  missing: zod.z.boolean().optional(),
  name: zod.z.string().optional(),
  role: zod.z.string().optional(),
  starred: zod.z.boolean().optional()
});
const participant = zod.z.object({
  id: zod.z.string(),
  missing: zod.z.boolean().optional(),
  name: zod.z.string(),
  subRole: zod.z.string().optional()
});
const participants = zod.z.record(zod.z.string(), zod.z.array(participant));
const disc = zod.z.record(zod.z.string(), zod.z.string());
const album = zod.z.object({
  albumArtist: zod.z.string(),
  albumArtistId: zod.z.string(),
  allArtistIds: zod.z.string().optional(),
  artist: zod.z.string().optional(),
  artistId: zod.z.string().optional(),
  catalogNum: zod.z.string().optional(),
  comment: zod.z.string().optional(),
  compilation: zod.z.boolean(),
  coverArtId: zod.z.string().optional(),
  // Removed after v0.48.0
  coverArtPath: zod.z.string().optional(),
  // Removed after v0.48.0
  createdAt: zod.z.string(),
  date: zod.z.string().optional(),
  discs: disc.optional(),
  dominantColor: zod.z.string().optional(),
  duration: zod.z.number().optional(),
  explicitStatus: zod.z.string().optional(),
  externalInfoUpdatedAt: zod.z.string().nullable(),
  externalUrl: zod.z.string().optional(),
  fullText: zod.z.string().optional(),
  genre: zod.z.string(),
  genres: zod.z.array(genre).nullable(),
  id: zod.z.string(),
  imageAbsent: zod.z.boolean().optional(),
  imageHash: zod.z.string().optional(),
  imageHeight: zod.z.number().optional(),
  imageWidth: zod.z.number().optional(),
  importedAt: zod.z.string().optional(),
  largeImageUrl: zod.z.string().optional(),
  libraryId: zod.z.number(),
  libraryName: zod.z.string(),
  libraryPath: zod.z.string(),
  maxOriginalYear: zod.z.number().optional(),
  maxYear: zod.z.number(),
  mbzAlbumArtistId: zod.z.string().optional(),
  mbzAlbumId: zod.z.string().optional(),
  mbzAlbumType: zod.z.string().optional(),
  mbzReleaseGroupId: zod.z.string().optional(),
  mediumImageUrl: zod.z.string().optional(),
  minOriginalYear: zod.z.number().optional(),
  minYear: zod.z.number(),
  missing: zod.z.boolean().optional(),
  name: zod.z.string(),
  orderAlbumArtistName: zod.z.string(),
  orderAlbumName: zod.z.string(),
  originalDate: zod.z.string().optional(),
  participants: zod.z.optional(participants),
  playCount: zod.z.number().optional(),
  playDate: zod.z.string().optional(),
  ratedAt: zod.z.string().optional(),
  rating: zod.z.number().optional(),
  releaseDate: zod.z.string().optional(),
  rgAlbumGain: zod.z.number().optional(),
  rgAlbumPeak: zod.z.number().optional(),
  size: zod.z.number(),
  smallImageUrl: zod.z.string().optional(),
  songCount: zod.z.number(),
  sortAlbumArtistName: zod.z.string().optional(),
  sortAlbumName: zod.z.string().optional(),
  sortArtistName: zod.z.string().optional(),
  starred: zod.z.boolean().optional(),
  starredAt: zod.z.string().optional(),
  tags: zod.z.record(zod.z.string(), zod.z.array(zod.z.string())).optional(),
  thumbHash: zod.z.string().optional(),
  updatedAt: zod.z.string()
});
zod.z.array(album);
paginationParameters.extend({
  _sort: zod.z.nativeEnum(NDAlbumListSort).optional(),
  album_id: zod.z.string().optional(),
  artist_id: zod.z.union([zod.z.string(), zod.z.string().array()]).optional(),
  compilation: zod.z.boolean().optional(),
  // in older versions, this was a single string. post BFR, you can repeat it multiple times
  genre_id: zod.z.union([zod.z.string(), zod.z.string().array()]).optional(),
  has_rating: zod.z.boolean().optional(),
  id: zod.z.string().optional(),
  library_id: zod.z.array(zod.z.string()).optional(),
  name: zod.z.string().optional(),
  recently_added: zod.z.boolean().optional(),
  recently_played: zod.z.boolean().optional(),
  starred: zod.z.boolean().optional(),
  year: zod.z.number().optional()
});
const song = zod.z.object({
  album: zod.z.string(),
  albumArtist: zod.z.string(),
  albumArtistId: zod.z.string(),
  albumId: zod.z.string(),
  artist: zod.z.string(),
  artistId: zod.z.string(),
  birthTime: zod.z.string().optional(),
  bitDepth: zod.z.number().optional(),
  bitRate: zod.z.number(),
  bookmarkPosition: zod.z.number(),
  bpm: zod.z.number().optional(),
  catalogNum: zod.z.string().optional(),
  channels: zod.z.number().optional(),
  codec: zod.z.string().optional(),
  comment: zod.z.string().optional(),
  compilation: zod.z.boolean(),
  createdAt: zod.z.string(),
  date: zod.z.string().optional(),
  discNumber: zod.z.number(),
  discSubtitle: zod.z.string().optional(),
  duration: zod.z.number(),
  embedArtPath: zod.z.string().optional(),
  explicitStatus: zod.z.string().optional(),
  externalInfoUpdatedAt: zod.z.string().optional(),
  externalUrl: zod.z.string().optional(),
  folderId: zod.z.string().optional(),
  fullText: zod.z.string().optional(),
  genre: zod.z.string(),
  genres: zod.z.array(genre).nullable(),
  hasCoverArt: zod.z.boolean(),
  id: zod.z.string(),
  imageFiles: zod.z.string().optional(),
  largeImageUrl: zod.z.string().optional(),
  libraryId: zod.z.number().optional(),
  libraryName: zod.z.string().optional(),
  libraryPath: zod.z.string().optional(),
  lyrics: zod.z.string().optional(),
  mbzAlbumArtistId: zod.z.string().optional(),
  mbzAlbumId: zod.z.string().optional(),
  mbzAlbumType: zod.z.string().optional(),
  mbzArtistId: zod.z.string().optional(),
  mbzRecordingID: zod.z.string().optional(),
  mbzReleaseGroupId: zod.z.string().optional(),
  mbzReleaseTrackId: zod.z.string().optional(),
  mediumImageUrl: zod.z.string().optional(),
  missing: zod.z.boolean().optional(),
  orderAlbumArtistName: zod.z.string(),
  orderAlbumName: zod.z.string(),
  orderArtistName: zod.z.string(),
  orderTitle: zod.z.string(),
  originalDate: zod.z.string().optional(),
  originalYear: zod.z.number().optional(),
  participants: zod.z.optional(participants),
  path: zod.z.string(),
  playCount: zod.z.number().optional(),
  playDate: zod.z.string().optional(),
  rating: zod.z.number().optional(),
  releaseDate: zod.z.string().optional(),
  releaseYear: zod.z.number().optional(),
  rgAlbumGain: zod.z.number().optional().nullable(),
  rgAlbumPeak: zod.z.number().optional().nullable(),
  rgTrackGain: zod.z.number().optional(),
  rgTrackPeak: zod.z.number().optional(),
  sampleRate: zod.z.number(),
  size: zod.z.number(),
  smallImageUrl: zod.z.string().optional(),
  sortAlbumArtistName: zod.z.string().optional(),
  sortAlbumName: zod.z.string().optional(),
  sortArtistName: zod.z.string().optional(),
  sortTitle: zod.z.string().optional(),
  starred: zod.z.boolean().optional(),
  starredAt: zod.z.string().optional(),
  suffix: zod.z.string(),
  tags: zod.z.record(zod.z.string(), zod.z.array(zod.z.string())).optional(),
  thumbHash: zod.z.string().optional(),
  title: zod.z.string(),
  trackNumber: zod.z.number(),
  updatedAt: zod.z.string(),
  year: zod.z.number()
});
zod.z.array(song);
paginationParameters.extend({
  _sort: zod.z.nativeEnum(NDSongListSort).optional(),
  album_artist_id: zod.z.array(zod.z.string()).optional(),
  album_id: zod.z.array(zod.z.string()).optional(),
  artist_id: zod.z.array(zod.z.string()).optional(),
  artists_id: zod.z.array(zod.z.string()).optional(),
  genre_id: zod.z.array(zod.z.string()).optional(),
  has_rating: zod.z.boolean().optional(),
  library_id: zod.z.array(zod.z.string()).optional(),
  path: zod.z.string().optional(),
  starred: zod.z.boolean().optional(),
  title: zod.z.string().optional(),
  year: zod.z.number().optional()
});
const playlistRules = zod.z.object({
  limit: zod.z.number().optional(),
  limitPercent: zod.z.number().optional(),
  refreshDelay: zod.z.string().optional(),
  sort: zod.z.string().optional()
}).catchall(zod.z.any());
const playlist = zod.z.object({
  comment: zod.z.string(),
  createdAt: zod.z.string(),
  dominantColor: zod.z.string().optional(),
  duration: zod.z.number(),
  evaluatedAt: zod.z.string().nullable(),
  id: zod.z.string(),
  imageAbsent: zod.z.boolean().optional(),
  imageHash: zod.z.string().optional(),
  imageHeight: zod.z.number().optional(),
  imageWidth: zod.z.number().optional(),
  name: zod.z.string(),
  ownerId: zod.z.string(),
  ownerName: zod.z.string(),
  path: zod.z.string(),
  public: zod.z.boolean(),
  rules: playlistRules.nullable(),
  size: zod.z.number(),
  songCount: zod.z.number(),
  sync: zod.z.boolean(),
  thumbHash: zod.z.string().optional(),
  updatedAt: zod.z.string(),
  uploadedImage: zod.z.string().optional()
});
zod.z.array(playlist);
paginationParameters.extend({
  _sort: zod.z.nativeEnum(NDPlaylistListSort).optional(),
  owner_id: zod.z.string().optional(),
  q: zod.z.string().optional(),
  smart: zod.z.boolean().optional()
});
const playlistSong = song.extend({
  mediaFileId: zod.z.string(),
  playlistId: zod.z.string()
});
zod.z.array(playlistSong);
playlist.pick({
  id: true
});
const createPlaylistParameters = zod.z.object({
  comment: zod.z.string().optional(),
  name: zod.z.string(),
  ownerId: zod.z.string().optional(),
  public: zod.z.boolean().optional(),
  rules: playlistRules.nullable(),
  sync: zod.z.boolean().optional()
});
createPlaylistParameters.partial();
zod.z.object({
  homePageUrl: zod.z.string().optional(),
  name: zod.z.string(),
  streamUrl: zod.z.string()
});
zod.z.object({
  status: zod.z.string()
});
zod.z.object({
  image: zod.z.instanceof(Uint8Array)
});
zod.z.object({
  status: zod.z.string()
});
zod.z.null();
zod.z.object({
  added: zod.z.number()
});
zod.z.object({
  ids: zod.z.array(zod.z.string())
});
zod.z.object({
  ids: zod.z.array(zod.z.string())
});
zod.z.object({
  id: zod.z.array(zod.z.string())
});
zod.z.object({
  id: zod.z.string()
});
zod.z.object({
  description: zod.z.string(),
  downloadable: zod.z.boolean(),
  expires: zod.z.number().optional(),
  resourceIds: zod.z.string(),
  resourceType: zod.z.string()
});
zod.z.object({
  insert_before: zod.z.string()
});
zod.z.null();
const tag = zod.z.object({
  albumCount: zod.z.number().optional(),
  id: zod.z.string(),
  songCount: zod.z.number().optional(),
  tagName: zod.z.string(),
  tagValue: zod.z.string()
});
zod.z.array(tag);
var NDTagListSort = /* @__PURE__ */ ((NDTagListSort2) => {
  NDTagListSort2["ALBUM_COUNT"] = "albumCount";
  NDTagListSort2["SONG_COUNT"] = "songCount";
  NDTagListSort2["TAG_VALUE"] = "tagValue";
  return NDTagListSort2;
})(NDTagListSort || {});
optionalPaginationParameters.extend({
  _sort: zod.z.nativeEnum(NDTagListSort).optional(),
  library_id: zod.z.array(zod.z.string()).optional(),
  tag_name: zod.z.string().optional(),
  tag_value: zod.z.string().optional()
  // Search
});
zod.z.object({
  current: zod.z.number().optional(),
  ids: zod.z.array(zod.z.string()).optional(),
  position: zod.z.number().optional()
});
zod.z.null();
zod.z.object({
  changedBy: zod.z.string(),
  createdAt: zod.z.string(),
  current: zod.z.number(),
  id: zod.z.string(),
  items: zod.z.array(song).optional(),
  position: zod.z.number(),
  updatedAt: zod.z.string(),
  userId: zod.z.string()
});
var NDRadioListSort = /* @__PURE__ */ ((NDRadioListSort2) => {
  NDRadioListSort2["NAME"] = "name";
  return NDRadioListSort2;
})(NDRadioListSort || {});
const radioStation = zod.z.object({
  createdAt: zod.z.string(),
  homePageUrl: zod.z.string().optional(),
  id: zod.z.string(),
  name: zod.z.string(),
  streamUrl: zod.z.string(),
  thumbHash: zod.z.string().optional(),
  updatedAt: zod.z.string(),
  uploadedImage: zod.z.string().optional()
});
zod.z.array(radioStation);
optionalPaginationParameters.extend({
  _sort: zod.z.nativeEnum(NDRadioListSort).optional()
});
var LibraryItem = /* @__PURE__ */ ((LibraryItem2) => {
  LibraryItem2["ALBUM"] = "album";
  LibraryItem2["ALBUM_ARTIST"] = "albumArtist";
  LibraryItem2["ARTIST"] = "artist";
  LibraryItem2["FOLDER"] = "folder";
  LibraryItem2["GENRE"] = "genre";
  LibraryItem2["PLAYLIST"] = "playlist";
  LibraryItem2["PLAYLIST_SONG"] = "playlistSong";
  LibraryItem2["QUEUE_SONG"] = "queueSong";
  LibraryItem2["RADIO_STATION"] = "radioStation";
  LibraryItem2["SONG"] = "song";
  return LibraryItem2;
})(LibraryItem || {});
({
  jellyfin: {
    ASC: JFSortOrder.ASC,
    DESC: JFSortOrder.DESC
  },
  navidrome: {
    ASC: NDSortOrder.ASC,
    DESC: NDSortOrder.DESC
  }
});
({
  jellyfin: {
    name: JFGenreListSort.NAME
  },
  navidrome: {
    albumCount: NDGenreListSort.NAME,
    name: NDGenreListSort.NAME,
    songCount: NDGenreListSort.NAME
  }
});
({
  navidrome: {
    albumCount: NDTagListSort.ALBUM_COUNT,
    name: NDTagListSort.TAG_VALUE,
    songCount: NDTagListSort.SONG_COUNT
  }
});
({
  jellyfin: {
    albumArtist: JFAlbumListSort.ALBUM_ARTIST,
    communityRating: JFAlbumListSort.COMMUNITY_RATING,
    criticRating: JFAlbumListSort.CRITIC_RATING,
    name: JFAlbumListSort.NAME,
    playCount: JFAlbumListSort.PLAY_COUNT,
    random: JFAlbumListSort.RANDOM,
    recentlyAdded: JFAlbumListSort.RECENTLY_ADDED,
    releaseDate: JFAlbumListSort.RELEASE_DATE,
    sortName: JFAlbumListSort.NAME
  },
  navidrome: {
    albumArtist: NDAlbumListSort.ALBUM_ARTIST,
    artist: NDAlbumListSort.ARTIST,
    duration: NDAlbumListSort.DURATION,
    explicitStatus: NDAlbumListSort.EXPLICIT_STATUS,
    favorited: NDAlbumListSort.STARRED,
    name: NDAlbumListSort.NAME,
    playCount: NDAlbumListSort.PLAY_COUNT,
    random: NDAlbumListSort.RANDOM,
    rating: NDAlbumListSort.RATING,
    recentlyAdded: NDAlbumListSort.RECENTLY_ADDED,
    recentlyPlayed: NDAlbumListSort.PLAY_DATE,
    // Recent versions of Navidrome support release date, but fallback to year for now
    releaseDate: NDAlbumListSort.YEAR,
    songCount: NDAlbumListSort.SONG_COUNT,
    sortName: NDAlbumListSort.NAME,
    year: NDAlbumListSort.YEAR
  }
});
({
  jellyfin: {
    album: JFSongListSort.ALBUM,
    albumArtist: JFSongListSort.ALBUM_ARTIST,
    artist: JFSongListSort.ARTIST,
    duration: JFSongListSort.DURATION,
    name: JFSongListSort.NAME,
    playCount: JFSongListSort.PLAY_COUNT,
    random: JFSongListSort.RANDOM,
    recentlyAdded: JFSongListSort.RECENTLY_ADDED,
    recentlyPlayed: JFSongListSort.RECENTLY_PLAYED,
    releaseDate: JFSongListSort.RELEASE_DATE,
    sortName: JFSongListSort.NAME
  },
  navidrome: {
    album: NDSongListSort.ALBUM_SONGS,
    albumArtist: NDSongListSort.ALBUM_ARTIST,
    artist: NDSongListSort.ARTIST,
    bpm: NDSongListSort.BPM,
    channels: NDSongListSort.CHANNELS,
    comment: NDSongListSort.COMMENT,
    duration: NDSongListSort.DURATION,
    explicitStatus: NDSongListSort.EXPLICIT_STATUS,
    favorited: NDSongListSort.FAVORITED,
    genre: NDSongListSort.GENRE,
    id: NDSongListSort.ID,
    name: NDSongListSort.TITLE,
    playCount: NDSongListSort.PLAY_COUNT,
    random: NDSongListSort.RANDOM,
    rating: NDSongListSort.RATING,
    recentlyAdded: NDSongListSort.RECENTLY_ADDED,
    recentlyPlayed: NDSongListSort.PLAY_DATE,
    releaseYear: NDSongListSort.RELEASE_YEAR,
    sortName: NDSongListSort.TITLE,
    year: NDSongListSort.YEAR
  }
});
({
  jellyfin: {
    album: JFAlbumArtistListSort.ALBUM,
    duration: JFAlbumArtistListSort.DURATION,
    name: JFAlbumArtistListSort.NAME,
    random: JFAlbumArtistListSort.RANDOM,
    recentlyAdded: JFAlbumArtistListSort.RECENTLY_ADDED
  },
  navidrome: {
    albumCount: NDAlbumArtistListSort.ALBUM_COUNT,
    favorited: NDAlbumArtistListSort.FAVORITED,
    name: NDAlbumArtistListSort.NAME,
    playCount: NDAlbumArtistListSort.PLAY_COUNT,
    rating: NDAlbumArtistListSort.RATING,
    songCount: NDAlbumArtistListSort.SONG_COUNT
  }
});
({
  jellyfin: {
    album: JFArtistListSort.ALBUM,
    duration: JFArtistListSort.DURATION,
    name: JFArtistListSort.NAME,
    random: JFArtistListSort.RANDOM,
    recentlyAdded: JFArtistListSort.RECENTLY_ADDED
  }
});
({
  jellyfin: {
    duration: JFPlaylistListSort.DURATION,
    name: JFPlaylistListSort.NAME,
    songCount: JFPlaylistListSort.SONG_COUNT
  },
  navidrome: {
    duration: NDPlaylistListSort.DURATION,
    name: NDPlaylistListSort.NAME,
    owner: NDPlaylistListSort.OWNER,
    public: NDPlaylistListSort.PUBLIC,
    songCount: NDPlaylistListSort.SONG_COUNT,
    updatedAt: NDPlaylistListSort.UPDATED_AT
  }
});
({
  navidrome: {
    name: NDUserListSort.NAME
  }
});
var ItemListKey = ((ItemListKey2) => {
  ItemListKey2[ItemListKey2["ALBUM"] = LibraryItem.ALBUM] = "ALBUM";
  ItemListKey2[ItemListKey2["ALBUM_ARTIST"] = LibraryItem.ALBUM_ARTIST] = "ALBUM_ARTIST";
  ItemListKey2["ALBUM_ARTIST_ALBUM"] = "albumArtistAlbum";
  ItemListKey2["ALBUM_ARTIST_SONG"] = "albumArtistSong";
  ItemListKey2["ALBUM_DETAIL"] = "albumDetail";
  ItemListKey2[ItemListKey2["ARTIST"] = LibraryItem.ARTIST] = "ARTIST";
  ItemListKey2[ItemListKey2["FOLDER"] = LibraryItem.FOLDER] = "FOLDER";
  ItemListKey2["FULL_SCREEN"] = "fullScreen";
  ItemListKey2[ItemListKey2["GENRE"] = LibraryItem.GENRE] = "GENRE";
  ItemListKey2["GENRE_ALBUM"] = "genreAlbum";
  ItemListKey2["GENRE_SONG"] = "genreSong";
  ItemListKey2[ItemListKey2["PLAYLIST"] = LibraryItem.PLAYLIST] = "PLAYLIST";
  ItemListKey2["PLAYLIST_ALBUM"] = "playlistAlbum";
  ItemListKey2[ItemListKey2["PLAYLIST_SONG"] = LibraryItem.PLAYLIST_SONG] = "PLAYLIST_SONG";
  ItemListKey2[ItemListKey2["QUEUE_SONG"] = LibraryItem.QUEUE_SONG] = "QUEUE_SONG";
  ItemListKey2["RADIO"] = "radio";
  ItemListKey2["SIDE_QUEUE"] = "sideQueue";
  ItemListKey2[ItemListKey2["SONG"] = LibraryItem.SONG] = "SONG";
  return ItemListKey2;
})(ItemListKey || {});
var Platform = /* @__PURE__ */ ((Platform2) => {
  Platform2["LINUX"] = "linux";
  Platform2["MACOS"] = "macos";
  Platform2["WEB"] = "web";
  Platform2["WINDOWS"] = "windows";
  return Platform2;
})(Platform || {});
var ServerType = /* @__PURE__ */ ((ServerType2) => {
  ServerType2["JELLYFIN"] = "jellyfin";
  ServerType2["NAVIDROME"] = "navidrome";
  ServerType2["SUBSONIC"] = "subsonic";
  return ServerType2;
})(ServerType || {});
var PlayerRepeat = /* @__PURE__ */ ((PlayerRepeat2) => {
  PlayerRepeat2["ALL"] = "all";
  PlayerRepeat2["NONE"] = "none";
  PlayerRepeat2["ONE"] = "one";
  return PlayerRepeat2;
})(PlayerRepeat || {});
var PlayerStatus = /* @__PURE__ */ ((PlayerStatus2) => {
  PlayerStatus2["PAUSED"] = "paused";
  PlayerStatus2["PLAYING"] = "playing";
  PlayerStatus2["STOPPED"] = "stopped";
  return PlayerStatus2;
})(PlayerStatus || {});
var PlayerType = /* @__PURE__ */ ((PlayerType2) => {
  PlayerType2["DLNA"] = "dlna";
  PlayerType2["JUKEBOX"] = "jukebox";
  PlayerType2["LOCAL"] = "local";
  PlayerType2["WEB"] = "web";
  return PlayerType2;
})(PlayerType || {});
const getFrame = () => {
  const isWindows2 = process.platform === "win32";
  const isMacOS2 = process.platform === "darwin";
  if (isWindows2) {
    return Platform.WINDOWS;
  }
  if (isMacOS2) {
    return Platform.MACOS;
  }
  return Platform.LINUX;
};
const isDevelopment$2 = process.env.NODE_ENV === "development";
const defaultUserDataPath$1 = require$$0.app.getPath("userData");
const storePath = isDevelopment$2 ? path$1.normalize(`${defaultUserDataPath$1}-dev`) : path$1.normalize(defaultUserDataPath$1);
const CUSTOM_CSS_FILENAME = "custom.css";
const customCssPath = path$1.join(storePath, CUSTOM_CSS_FILENAME);
let customCssWatcher = null;
let customCssDebounce = null;
const readCustomCss = async () => {
  try {
    const content = await require$$1.promises.readFile(customCssPath, "utf8");
    return { content, exists: true };
  } catch (error) {
    const fsError = error;
    if (fsError.code === "ENOENT") {
      return { content: "", exists: false };
    }
    log.error("Failed to read custom css file", error);
    return { content: "", exists: false };
  }
};
const notifyCustomCssUpdate = async () => {
  const { content, exists } = await readCustomCss();
  require$$0.BrowserWindow.getAllWindows().forEach((window) => {
    window.webContents.send("custom-css-updated", {
      content,
      exists,
      path: customCssPath
    });
  });
};
const scheduleCustomCssUpdate = () => {
  if (customCssDebounce) {
    clearTimeout(customCssDebounce);
  }
  customCssDebounce = setTimeout(() => {
    notifyCustomCssUpdate().catch((error) => {
      log.error("Failed to broadcast custom css update", error);
    });
  }, 100);
};
const startCustomCssWatcher = async () => {
  if (customCssWatcher) return;
  try {
    await require$$1.promises.mkdir(storePath, { recursive: true });
    customCssWatcher = require$$1.watch(storePath, (eventType, filename) => {
      if (!filename) return;
      if (filename.toString() !== CUSTOM_CSS_FILENAME) return;
      if (eventType === "change" || eventType === "rename") {
        scheduleCustomCssUpdate();
      }
    });
  } catch (error) {
    log.error("Failed to watch custom css file", error);
  }
};
const store = new Store({
  beforeEachMigration: (_store, context) => {
    log.info(`settings migrate from ${context.fromVersion} → ${context.toVersion}`);
  },
  cwd: storePath,
  defaults: {
    enableNeteaseTranslation: false,
    global_media_hotkeys: true,
    lyrics: ["NetEase", "lrclib.net"],
    mediaSession: false,
    playbackType: "web",
    should_prompt_accessibility: true,
    shown_accessibility_warning: false,
    visualizer_system_audio_consent_granted: false,
    window_enable_tray: true,
    window_exit_to_tray: false,
    window_minimize_to_tray: false,
    window_start_minimized: false,
    window_window_bar_style: getFrame()
  },
  migrations: {
    ">=0.21.2": (store2) => {
      store2.set("window_bar_style", "linux");
    },
    ">=1.0.0": (store2) => {
      store2.clear();
    }
  }
});
require$$0.ipcMain.handle("settings-get", (_event, data) => {
  return store.get(`${data.property}`);
});
require$$0.ipcMain.on("settings-set", (__event, data) => {
  if (data.value === void 0) {
    store.delete(data.property);
  } else {
    store.set(data.property, data.value);
  }
});
require$$0.ipcMain.handle("settings-set-sync", (__event, data) => {
  if (data.value === null) {
    store.delete(data.property);
  } else {
    store.set(data.property, data.value);
  }
});
require$$0.ipcMain.handle("password-get", (_event, server2) => {
  if (require$$0.safeStorage.isEncryptionAvailable()) {
    const servers = store.get("server");
    if (!servers) {
      return null;
    }
    const encrypted = servers[server2];
    if (!encrypted) return null;
    const decrypted = require$$0.safeStorage.decryptString(Buffer.from(encrypted, "hex"));
    return decrypted;
  }
  log.warn("Password encryption unavailable", { serverId: server2 });
  return null;
});
require$$0.ipcMain.on("password-remove", (_event, server2) => {
  const passwords = store.get("server", {});
  if (server2 in passwords) {
    delete passwords[server2];
  }
  store.set({ server: passwords });
  log.info("Password removed", { serverId: server2 });
});
require$$0.ipcMain.handle("password-set", (_event, password, server2) => {
  if (require$$0.safeStorage.isEncryptionAvailable()) {
    const encrypted = require$$0.safeStorage.encryptString(password);
    const passwords = store.get("server", {});
    passwords[server2] = encrypted.toString("hex");
    store.set({ server: passwords });
    log.info("Password saved", { serverId: server2 });
    return true;
  }
  log.warn("Password encryption unavailable", { serverId: server2 });
  return false;
});
require$$0.ipcMain.on("theme-set", (_event, theme) => {
  store.set("theme", theme);
  require$$0.nativeTheme.themeSource = theme;
});
require$$0.ipcMain.handle("open-file-selector", async (_event, options) => {
  const result = await require$$0.dialog.showOpenDialog({
    ...options,
    properties: ["openFile"]
  });
  return result.filePaths[0] || null;
});
require$$0.ipcMain.handle("custom-css-get", async () => {
  const { content, exists } = await readCustomCss();
  return {
    content,
    exists,
    path: customCssPath
  };
});
require$$0.ipcMain.handle("custom-css-save", async (_event, data) => {
  const content = typeof data?.content === "string" ? data.content : "";
  await require$$1.promises.mkdir(storePath, { recursive: true });
  await require$$1.promises.writeFile(customCssPath, content, "utf8");
  await notifyCustomCssUpdate();
  return true;
});
require$$0.ipcMain.handle("custom-css-open-folder", async () => {
  await require$$1.promises.mkdir(storePath, { recursive: true });
  await require$$0.shell.openPath(storePath);
  return true;
});
require$$0.app.whenReady().then(() => startCustomCssWatcher()).catch((error) => log.error("Failed to start custom css watcher", error));
require$$0.app.on("before-quit", () => {
  if (customCssWatcher) {
    customCssWatcher.close();
    customCssWatcher = null;
  }
  if (customCssDebounce) {
    clearTimeout(customCssDebounce);
    customCssDebounce = null;
  }
});
const index = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  store
}, Symbol.toStringTag, { value: "Module" }));
const INDEX_FILE = "index.json";
const PROGRESS_CHANNEL = "offline-download-progress";
const PROGRESS_INTERVAL_MS = 200;
const MAX_CONCURRENT_DOWNLOADS = 3;
const COVER_BACKFILL_CONCURRENCY = 4;
const WRITE_BUFFER_BYTES = 1024 * 1024;
const MIME_EXTENSIONS = {
  "audio/aac": ".aac",
  "audio/flac": ".flac",
  "audio/mp4": ".m4a",
  "audio/mpeg": ".mp3",
  "audio/ogg": ".ogg",
  "audio/opus": ".opus",
  "audio/wav": ".wav",
  "audio/x-flac": ".flac",
  "audio/x-m4a": ".m4a",
  "audio/x-wav": ".wav"
};
const EXTENSION_MIME = {
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".m4a": "audio/mp4",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".opus": "audio/opus",
  ".wav": "audio/wav"
};
const queue = [];
const running = /* @__PURE__ */ new Map();
let processing = false;
const getRoot = () => {
  const configured = store.get("offline_folder");
  if (typeof configured === "string" && configured.length > 0) {
    return configured;
  }
  return path$1.join(require$$0.app.getPath("userData"), "offline");
};
const getIndexPath = () => path$1.join(getRoot(), INDEX_FILE);
const toFileName = (key, extension) => `${key.replace(/[^\w.-]/g, "_")}${extension}`;
const normalizeMime = (contentType, container) => {
  const mime = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (mime.startsWith("audio/")) {
    return mime;
  }
  if (container) {
    const fromContainer = `audio/${container.toLowerCase()}`;
    if (EXTENSION_MIME[extensionFor(fromContainer)]) {
      return fromContainer;
    }
  }
  return "audio/mpeg";
};
const extensionFor = (mimeType) => MIME_EXTENSIONS[mimeType] ?? ".mp3";
const IMAGE_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};
const IMAGE_MIME = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};
const IMAGE_EXTENSION_LIST = [".jpg", ".png", ".webp"];
const coverFileName = (imageUrl, extension) => `cover-${crypto.createHash("sha1").update(imageUrl).digest("hex").slice(0, 16)}${extension}`;
const coverFileCache = /* @__PURE__ */ new Map();
const downloadCover = async (imageUrl, controller) => {
  if (!imageUrl) {
    return void 0;
  }
  const cached = coverFileCache.get(imageUrl);
  if (cached) {
    return cached;
  }
  const root = getRoot();
  for (const extension of IMAGE_EXTENSION_LIST) {
    const fileName = coverFileName(imageUrl, extension);
    const found = await require$$1.promises.access(path$1.join(root, fileName)).then(() => true).catch(() => false);
    if (found) {
      coverFileCache.set(imageUrl, fileName);
      return fileName;
    }
  }
  try {
    const response = await require$$0.net.fetch(imageUrl, { signal: controller?.signal });
    if (!response.ok) {
      return void 0;
    }
    const mime = (response.headers.get("content-type") ?? "").split(";")[0].trim();
    const extension = IMAGE_EXTENSIONS[mime];
    if (!extension) {
      return void 0;
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length === 0) {
      return void 0;
    }
    const fileName = coverFileName(imageUrl, extension);
    await require$$1.promises.writeFile(path$1.join(root, fileName), buffer);
    coverFileCache.set(imageUrl, fileName);
    return fileName;
  } catch {
    return void 0;
  }
};
let cachedIndex = null;
let writeChain$1 = Promise.resolve();
const readIndex = async () => {
  const indexPath = getIndexPath();
  if (cachedIndex?.indexPath === indexPath) {
    return cachedIndex.index;
  }
  let index2 = { items: {}, version: 1 };
  try {
    const raw = await require$$1.promises.readFile(indexPath, "utf8");
    const parsed = JSON.parse(raw);
    index2 = { items: parsed.items ?? {}, version: parsed.version ?? 1 };
  } catch {
  }
  cachedIndex = { index: index2, indexPath };
  return index2;
};
const writeIndex = (index2) => {
  const indexPath = getIndexPath();
  cachedIndex = { index: index2, indexPath };
  const write = async () => {
    await require$$1.promises.mkdir(path$1.dirname(indexPath), { recursive: true });
    const temp = `${indexPath}.tmp`;
    await require$$1.promises.writeFile(temp, JSON.stringify(index2), "utf8");
    await require$$1.promises.rename(temp, indexPath);
  };
  writeChain$1 = writeChain$1.then(write, write);
  return writeChain$1;
};
const progressSentAt = /* @__PURE__ */ new Map();
const sendProgress = (payload) => {
  require$$0.BrowserWindow.getAllWindows().forEach((window) => {
    window.webContents.send(PROGRESS_CHANNEL, payload);
  });
};
const emitProgress = (payload) => {
  if (payload.status === "cancelled" || payload.status === "done" || payload.status === "error") {
    progressSentAt.delete(payload.key);
  } else {
    progressSentAt.set(payload.key, Date.now());
  }
  sendProgress(payload);
};
const emitTransferProgress = (payload) => {
  const lastSentAt = progressSentAt.get(payload.key) ?? 0;
  if (Date.now() - lastSentAt < PROGRESS_INTERVAL_MS) {
    return;
  }
  emitProgress(payload);
};
const downloadOne = async (request) => {
  const controller = new AbortController();
  const extension = extensionFor(normalizeMime(null, request.song.container));
  const partPath = path$1.join(getRoot(), `${toFileName(request.key, extension)}.part`);
  running.set(request.key, controller);
  try {
    await require$$1.promises.mkdir(getRoot(), { recursive: true });
    emitProgress({
      key: request.key,
      name: request.song.name,
      percent: 0,
      received: 0,
      status: "downloading",
      total: 0
    });
    const response = await require$$0.net.fetch(request.url, {
      headers: request.headers,
      signal: controller.signal
    });
    if (!response.ok || !response.body) {
      throw new Error(`HTTP ${response.status}`);
    }
    const total = Number(response.headers.get("content-length") ?? 0);
    const mimeType = normalizeMime(
      response.headers.get("content-type"),
      request.song.container
    );
    const fileName = toFileName(request.key, extensionFor(mimeType));
    const targetPath = path$1.join(getRoot(), fileName);
    const handle = await require$$1.promises.open(partPath, "w");
    let buffered = [];
    let bufferedBytes = 0;
    let received = 0;
    const flush2 = async () => {
      if (bufferedBytes === 0) {
        return;
      }
      await handle.writev(buffered);
      buffered = [];
      bufferedBytes = 0;
    };
    try {
      for await (const chunk of require$$0$1.Readable.fromWeb(response.body)) {
        const buffer = chunk;
        buffered.push(buffer);
        bufferedBytes += buffer.length;
        received += buffer.length;
        if (bufferedBytes >= WRITE_BUFFER_BYTES) {
          await flush2();
        }
        emitTransferProgress({
          key: request.key,
          name: request.song.name,
          percent: total > 0 ? Math.round(received / total * 100) : 0,
          received,
          status: "downloading",
          total
        });
      }
    } finally {
      await flush2().catch(() => void 0);
      await handle.close();
    }
    if (received === 0) {
      throw new Error("Empty response");
    }
    await require$$1.promises.rename(partPath, targetPath);
    const imageFileName = await downloadCover(request.imageUrl, controller);
    const item = {
      downloadedAt: (/* @__PURE__ */ new Date()).toISOString(),
      fileName,
      imageFileName,
      key: request.key,
      mimeType,
      serverId: request.serverId,
      size: received,
      song: request.song,
      songId: request.songId
    };
    const index2 = await readIndex();
    index2.items[request.key] = item;
    await writeIndex(index2);
    emitProgress({
      key: request.key,
      name: request.song.name,
      percent: 100,
      received,
      status: "done",
      total: received
    });
  } catch (error) {
    await require$$1.promises.rm(partPath, { force: true }).catch(() => void 0);
    const aborted = controller.signal.aborted;
    emitProgress({
      error: error instanceof Error ? error.message : String(error),
      key: request.key,
      name: request.song.name,
      percent: 0,
      received: 0,
      status: aborted ? "cancelled" : "error",
      total: 0
    });
  } finally {
    running.delete(request.key);
  }
};
const processQueue = async () => {
  if (processing) {
    return;
  }
  processing = true;
  try {
    while (queue.length > 0) {
      const batch = queue.splice(0, MAX_CONCURRENT_DOWNLOADS);
      await Promise.all(batch.map((request) => downloadOne(request)));
    }
  } finally {
    processing = false;
  }
};
const serveOfflineFile = async (key, range) => {
  const index2 = await readIndex();
  const item = index2.items[key];
  if (!item) {
    return new Response(null, { status: 404, statusText: "Not Found" });
  }
  const filePath = path$1.join(getRoot(), item.fileName);
  const mimeType = EXTENSION_MIME[path$1.extname(item.fileName)] ?? item.mimeType ?? "audio/mpeg";
  try {
    const stat = await require$$1.promises.stat(filePath);
    const match = range ? /bytes=(\d*)-(\d*)/.exec(range) : null;
    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Number(match[2]) : stat.size - 1;
      const stream2 = require$$1.createReadStream(filePath, { end, start });
      return new Response(require$$0$1.Readable.toWeb(stream2), {
        headers: {
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          "Content-Range": `bytes ${start}-${end}/${stat.size}`,
          "Content-Type": mimeType
        },
        status: 206
      });
    }
    const stream = require$$1.createReadStream(filePath);
    return new Response(require$$0$1.Readable.toWeb(stream), {
      headers: {
        "Accept-Ranges": "bytes",
        "Content-Length": String(stat.size),
        "Content-Type": mimeType
      },
      status: 200
    });
  } catch {
    return new Response(null, { status: 404, statusText: "Not Found" });
  }
};
const serveOfflineCover = async (key) => {
  const index2 = await readIndex();
  const item = index2.items[key];
  if (!item?.imageFileName) {
    return new Response(null, { status: 404, statusText: "Not Found" });
  }
  const filePath = path$1.join(getRoot(), item.imageFileName);
  const mimeType = IMAGE_MIME[path$1.extname(item.imageFileName)] ?? "image/jpeg";
  try {
    const data = await require$$1.promises.readFile(filePath);
    return new Response(data, {
      headers: {
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Length": String(data.length),
        "Content-Type": mimeType
      },
      status: 200
    });
  } catch {
    return new Response(null, { status: 404, statusText: "Not Found" });
  }
};
const removeCoverIfUnused = async (index2, fileName) => {
  if (!fileName) {
    return;
  }
  const stillUsed = Object.values(index2.items).some((entry) => entry.imageFileName === fileName);
  if (stillUsed) {
    return;
  }
  await require$$1.promises.rm(path$1.join(getRoot(), fileName), { force: true }).catch(() => void 0);
};
require$$0.ipcMain.handle("offline-list", async () => {
  const index2 = await readIndex();
  return Object.values(index2.items);
});
require$$0.ipcMain.handle("offline-status", async () => {
  const index2 = await readIndex();
  const items = Object.values(index2.items);
  return {
    activeCount: running.size,
    count: items.length,
    folder: getRoot(),
    queued: queue.length,
    size: items.reduce((sum, item) => sum + item.size, 0)
  };
});
require$$0.ipcMain.handle("offline-download", async (_event, requests) => {
  const index2 = await readIndex();
  let queued = 0;
  for (const request of requests) {
    const known = Boolean(index2.items[request.key]);
    const pending = running.has(request.key) || queue.some((entry) => entry.key === request.key);
    if (known || pending) {
      continue;
    }
    queue.push(request);
    queued += 1;
    emitProgress({
      error: void 0,
      key: request.key,
      name: request.song.name,
      percent: 0,
      received: 0,
      status: "queued",
      total: 0
    });
  }
  void processQueue();
  return { queued };
});
require$$0.ipcMain.handle("offline-cancel", (_event, key) => {
  const controller = running.get(key);
  controller?.abort();
  const index2 = queue.findIndex((entry) => entry.key === key);
  if (index2 >= 0) {
    const [removed] = queue.splice(index2, 1);
    emitProgress({
      key: removed.key,
      name: removed.song.name,
      percent: 0,
      received: 0,
      status: "cancelled",
      total: 0
    });
  }
  return true;
});
require$$0.ipcMain.handle("offline-remove", async (_event, key) => {
  const index2 = await readIndex();
  const item = index2.items[key];
  if (!item) {
    return false;
  }
  await require$$1.promises.rm(path$1.join(getRoot(), item.fileName), { force: true }).catch(() => void 0);
  delete index2.items[key];
  await removeCoverIfUnused(index2, item.imageFileName);
  await writeIndex(index2);
  return true;
});
require$$0.ipcMain.handle("offline-fetch-covers", async (_event, requests) => {
  const index2 = await readIndex();
  const keysByUrl = /* @__PURE__ */ new Map();
  for (const request of requests) {
    const item = index2.items[request.key];
    if (!item || item.imageFileName) {
      continue;
    }
    keysByUrl.set(request.imageUrl, [...keysByUrl.get(request.imageUrl) ?? [], request.key]);
  }
  const urls = [...keysByUrl.keys()];
  const covers = [];
  for (let index22 = 0; index22 < urls.length; index22 += COVER_BACKFILL_CONCURRENCY) {
    const batch = urls.slice(index22, index22 + COVER_BACKFILL_CONCURRENCY);
    covers.push(...await Promise.all(batch.map((url) => downloadCover(url))));
  }
  let updated = 0;
  for (const [position, imageFileName] of covers.entries()) {
    if (!imageFileName) {
      continue;
    }
    for (const key of keysByUrl.get(urls[position]) ?? []) {
      const item = index2.items[key];
      if (!item) {
        continue;
      }
      index2.items[key] = { ...item, imageFileName };
      updated += 1;
    }
  }
  if (updated > 0) {
    await writeIndex(index2);
  }
  return updated;
});
require$$0.ipcMain.handle("offline-clear", async () => {
  const index2 = await readIndex();
  const root = getRoot();
  const files = /* @__PURE__ */ new Set();
  for (const item of Object.values(index2.items)) {
    files.add(item.fileName);
    if (item.imageFileName) {
      files.add(item.imageFileName);
    }
  }
  await Promise.all(
    [...files].map(
      (fileName) => require$$1.promises.rm(path$1.join(root, fileName), { force: true }).catch(() => void 0)
    )
  );
  coverFileCache.clear();
  index2.items = {};
  await writeIndex(index2);
  return true;
});
require$$0.ipcMain.handle("offline-set-folder", async (_event, folder2) => {
  store.set("offline_folder", folder2);
  coverFileCache.clear();
  return getRoot();
});
require$$0.ipcMain.handle("offline-pick-folder", async () => {
  const window = require$$0.BrowserWindow.getAllWindows()[0];
  const result = await require$$0.dialog.showOpenDialog(window, {
    defaultPath: getRoot(),
    properties: ["openDirectory", "createDirectory"],
    title: "Choose a download folder"
  });
  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }
  store.set("offline_folder", result.filePaths[0]);
  coverFileCache.clear();
  return result.filePaths[0];
});
require$$0.ipcMain.handle("offline-open-folder", async () => {
  await require$$1.promises.mkdir(getRoot(), { recursive: true });
  await require$$0.shell.openPath(getRoot());
  return true;
});
require$$0.ipcMain.handle("offline-path", async (_event, key) => {
  const index2 = await readIndex();
  const item = index2.items[key];
  return item ? path$1.join(getRoot(), item.fileName) : null;
});
const isMacOS = () => {
  return process.platform === "darwin";
};
const isWindows = () => {
  return process.platform === "win32";
};
const isLinux = () => {
  return process.platform === "linux";
};
const enableMediaKeys = (window) => {
  if (isMacOS()) {
    const shouldPrompt = store.get("should_prompt_accessibility", true);
    const shownWarning = store.get("shown_accessibility_warning", false);
    const trusted = require$$0.systemPreferences.isTrustedAccessibilityClient(shouldPrompt);
    if (shouldPrompt) {
      store.set("should_prompt_accessibility", false);
    }
    if (!trusted && !shownWarning) {
      window?.webContents.send("toast-from-main", {
        message: "Sleeping Cat is not a trusted accessibility client. Media keys will not work until this setting is changed",
        type: "warning"
      });
      store.set("shown_accessibility_warning", true);
    }
  }
  const enableMediaSession2 = store.get("mediaSession", false);
  const playbackType2 = store.get("playbackType", PlayerType.WEB);
  if (!enableMediaSession2 || isLinux() || playbackType2 !== PlayerType.WEB) {
    require$$0.globalShortcut.register("MediaStop", () => {
      window?.webContents.send("renderer-player-stop");
    });
    require$$0.globalShortcut.register("MediaPlayPause", () => {
      window?.webContents.send("renderer-player-play-pause");
    });
    require$$0.globalShortcut.register("MediaNextTrack", () => {
      window?.webContents.send("renderer-player-next");
    });
    require$$0.globalShortcut.register("MediaPreviousTrack", () => {
      window?.webContents.send("renderer-player-previous");
    });
  }
};
const disableMediaKeys = () => {
  require$$0.globalShortcut.unregister("MediaStop");
  require$$0.globalShortcut.unregister("MediaPlayPause");
  require$$0.globalShortcut.unregister("MediaNextTrack");
  require$$0.globalShortcut.unregister("MediaPreviousTrack");
};
const name = "Sleeping Cat Remote";
const short_name = "Sleeping Cat Remote";
const start_url = "/";
const background_color = "#000100";
const theme_color = "#E7E7E7";
const icons = [{ "src": "favicon.ico", "sizes": "32x32", "type": "image/png", "purpose": "maskable any" }];
const display = "standalone";
const orientation = "portrait";
const manifest = {
  name,
  short_name,
  start_url,
  background_color,
  theme_color,
  icons,
  display,
  orientation
};
let mprisPlayer;
async function initMpris() {
  if (isLinux()) {
    const mpris = await Promise.resolve().then(() => require("./mpris-D4oEZK2h.js"));
    mprisPlayer = mpris.mprisPlayer;
  }
}
initMpris();
let server;
let wsServer;
const settings = {
  enabled: false,
  password: "",
  port: 4333,
  username: ""
};
function broadcast(message) {
  if (!wsServer) return;
  const payload = JSON.stringify(message);
  for (const client2 of wsServer.clients) {
    if (client2.readyState === ws.WebSocket.OPEN && client2.alive && client2.auth) {
      client2.send(payload);
    }
  }
}
function send({ client: client2, data, event }) {
  if (client2.readyState === ws.WebSocket.OPEN) {
    if (client2.alive && client2.auth) {
      client2.send(JSON.stringify({ data, event }));
    }
  }
}
const shutdownServer = (closeCode = 4e3) => {
  if (wsServer || server) {
    log.info("Remote server shutting down");
  }
  if (wsServer) {
    wsServer.clients.forEach((client2) => client2.close(closeCode));
    wsServer.close();
    wsServer = void 0;
  }
  if (server) {
    server.close();
    server = void 0;
  }
};
const MIME_TYPES = {
  css: "text/css",
  html: "text/html; charset=UTF-8",
  ico: "image/x-icon",
  js: "application/javascript"
};
const PING_TIMEOUT_MS = 1e4;
const UP_TIMEOUT_MS = 5e3;
const GZIP_REGEX = /\bgzip\b/;
const ZLIB_REGEX = /bdeflate\b/;
const currentState = {};
let currentQueueState = {
  currentUniqueId: null,
  items: []
};
let currentRadioStatus = { isActive: false };
let confirmQueueChanges = true;
let currentAccentColor = null;
function sendInitialState(client2) {
  if (client2.readyState !== ws.WebSocket.OPEN) return;
  client2.send(JSON.stringify({ data: currentState, event: "state" }));
  client2.send(JSON.stringify({ data: currentQueueState, event: "queue-state" }));
  client2.send(JSON.stringify({ data: currentRadioStatus, event: "radio-status" }));
  client2.send(
    JSON.stringify({ data: confirmQueueChanges, event: "confirm-queue-changes-setting" })
  );
  if (currentAccentColor) {
    client2.send(JSON.stringify({ data: currentAccentColor, event: "accent-color" }));
  }
}
const REQUEST_TIMEOUT_MS$1 = 15e3;
const requestClientMap = /* @__PURE__ */ new Map();
function rememberRequestClient(requestId, client2) {
  requestClientMap.set(requestId, client2);
  setTimeout(() => {
    if (requestClientMap.delete(requestId)) {
      send({ client: client2, data: "Request timed out", event: "error" });
    }
  }, REQUEST_TIMEOUT_MS$1);
}
function resolveRequestClient(requestId) {
  const client2 = requestClientMap.get(requestId);
  requestClientMap.delete(requestId);
  return client2;
}
const getEncoding = (encoding) => {
  const encodingArray = Array.isArray(encoding) ? encoding : [encoding];
  for (const code of encodingArray) {
    if (code.match(GZIP_REGEX)) {
      return "gzip";
    }
    if (code.match(ZLIB_REGEX)) {
      return "deflate";
    }
  }
  return "none";
};
const cache$1 = /* @__PURE__ */ new Map();
function authorize(req) {
  if (settings.username || settings.password) {
    const authorization = req.headers.authorization?.split(" ")[1] || "";
    const [login, password] = Buffer.from(authorization, "base64").toString().split(":");
    return login === settings.username && password === settings.password;
  }
  return true;
}
async function serveFile(req, file, extension, res) {
  const fileName = `${file}.${extension}`;
  const path2 = require$$0.app.isPackaged ? path$1.join(__dirname, "../remote", fileName) : path$1.join(__dirname, "../../out/remote", fileName);
  let stats2;
  try {
    stats2 = await require$$1.promises.stat(path2);
  } catch (error) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "text/plain");
    res.end(error.message);
    return Promise.resolve();
  }
  const encodings = req.headers["accept-encoding"] ?? "";
  const selectedEncoding = getEncoding(encodings);
  const ifMatch = req.headers["if-none-match"];
  const fileInfo = cache$1.get(fileName);
  let cached = fileInfo?.get(selectedEncoding);
  if (cached && cached[0] !== stats2.mtimeMs) {
    cache$1.get(fileName).delete(selectedEncoding);
    cached = void 0;
  }
  if (ifMatch && cached) {
    const options = ifMatch.split(",");
    for (const option of options) {
      const mTime = Number(option.replaceAll('"', "").trim());
      if (cached[0] === mTime) {
        setOk(res, cached[0], extension, selectedEncoding);
        return Promise.resolve();
      }
    }
  }
  if (!cached || cached[0] !== stats2.mtimeMs) {
    const content = await promises.readFile(path2);
    switch (selectedEncoding) {
      case "gzip":
        return new Promise((resolve, reject) => {
          zlib.gzip(content, (error, result) => {
            if (error) {
              reject(error);
              return;
            }
            const newEntry = [stats2.mtimeMs, result];
            if (fileInfo) {
              fileInfo.set(selectedEncoding, newEntry);
            } else {
              cache$1.set(fileName, /* @__PURE__ */ new Map([[selectedEncoding, newEntry]]));
            }
            setOk(res, stats2.mtimeMs, extension, selectedEncoding, result);
            resolve();
          });
        });
      case "deflate":
        return new Promise((resolve, reject) => {
          zlib.deflate(content, (error, result) => {
            if (error) {
              reject(error);
              return;
            }
            const newEntry = [stats2.mtimeMs, result];
            if (fileInfo) {
              fileInfo.set(selectedEncoding, newEntry);
            } else {
              cache$1.set(fileName, /* @__PURE__ */ new Map([[selectedEncoding, newEntry]]));
            }
            setOk(res, stats2.mtimeMs, extension, selectedEncoding, result);
            resolve();
          });
        });
      default: {
        const newEntry = [stats2.mtimeMs, content];
        if (fileInfo) {
          fileInfo.set(selectedEncoding, newEntry);
        } else {
          cache$1.set(fileName, /* @__PURE__ */ new Map([[selectedEncoding, newEntry]]));
        }
        setOk(res, stats2.mtimeMs, extension, selectedEncoding, content);
        return Promise.resolve();
      }
    }
  }
  setOk(res, cached[0], extension, selectedEncoding, cached[1]);
  return Promise.resolve();
}
function setOk(res, mtimeMs, extension, encoding, data) {
  res.statusCode = data ? 200 : 304;
  res.setHeader("Content-Type", MIME_TYPES[extension]);
  res.setHeader("ETag", `"${mtimeMs}"`);
  res.setHeader("Cache-Control", "public");
  if (encoding !== "none") res.setHeader("Content-Encoding", encoding);
  res.end(data);
}
const enableServer = (config) => {
  return new Promise((resolve, reject) => {
    try {
      shutdownServer(4002);
      server = http.createServer({}, async (req, res) => {
        if (!authorize(req)) {
          res.statusCode = 401;
          res.setHeader("WWW-Authenticate", 'Basic realm="401"');
          res.end("Authorization required");
          return;
        }
        try {
          switch (req.url) {
            case "/": {
              await serveFile(req, "index", "html", res);
              break;
            }
            case "/credentials": {
              res.statusCode = 200;
              res.setHeader("Content-Type", "text/plain");
              res.end(req.headers.authorization);
              break;
            }
            case "/favicon.ico": {
              await serveFile(req, "favicon", "ico", res);
              break;
            }
            case "/manifest.json": {
              res.statusCode = 200;
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify(manifest));
              break;
            }
            case "/remote.css": {
              await serveFile(req, "remote", "css", res);
              break;
            }
            case "/remote.js": {
              await serveFile(req, "remote", "js", res);
              break;
            }
            default: {
              if (req.url?.startsWith("/worker.js")) {
                await serveFile(req, "worker", "js", res);
              } else if (req.method === "GET" || req.method === "HEAD") {
                await serveFile(req, "index", "html", res);
              } else {
                res.statusCode = 404;
                res.setHeader("Content-Type", "text/plain");
                res.end("Not Found");
              }
            }
          }
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "text/plain");
          res.end(error.message);
        }
      });
      let settled = false;
      const settle = (fn) => {
        if (settled) return;
        settled = true;
        fn();
      };
      server.listen(config.port, () => {
        log.info("Remote server listening", { port: config.port });
        settle(() => resolve());
      });
      server.on("error", (error) => {
        log.error("Remote server listen failed", { error, port: config.port });
        settle(() => reject(error));
      });
      wsServer = new ws.WebSocketServer({ server });
      wsServer.on("connection", (ws$1) => {
        let authFail;
        ws$1.alive = true;
        log.info("Remote client connected", { clients: wsServer?.clients.size });
        if (!settings.username && !settings.password) {
          ws$1.auth = true;
          sendInitialState(ws$1);
        } else {
          authFail = setTimeout(() => {
            if (!ws$1.auth) {
              log.warn("Remote client auth timeout");
              ws$1.close(4004, "Authentication timed out");
            }
          }, 1e4);
        }
        ws$1.on("error", log.error);
        ws$1.on("close", () => {
          log.info("Remote client disconnected", { clients: wsServer?.clients.size });
        });
        ws$1.on("message", (data) => {
          try {
            const json = JSON.parse(data.toString());
            const event = json.event;
            if (!ws$1.auth) {
              if (event === "authenticate") {
                const auth = json.header.split(" ")[1];
                const [login, password] = Buffer.from(auth, "base64").toString().split(":");
                if (login === settings.username && password === settings.password) {
                  ws$1.auth = true;
                  log.info("Remote client authenticated");
                  sendInitialState(ws$1);
                } else {
                  log.warn("Remote client auth failed");
                  ws$1.close(4004, "Invalid credentials");
                }
                clearTimeout(authFail);
              } else {
                return;
              }
            }
            switch (event) {
              case "add-to-playlist": {
                const { playlistId, requestId, songId } = json;
                if (requestId) rememberRequestClient(requestId, ws$1);
                getMainWindow()?.webContents.send("request-add-to-playlist", {
                  playlistId,
                  requestId,
                  songId
                });
                break;
              }
              case "albums-request": {
                const { limit, requestId, searchTerm, startIndex } = json;
                rememberRequestClient(requestId, ws$1);
                getMainWindow()?.webContents.send("request-albums", {
                  limit,
                  requestId,
                  searchTerm,
                  startIndex
                });
                break;
              }
              case "clear-queue": {
                const { requestId } = json;
                if (requestId) rememberRequestClient(requestId, ws$1);
                getMainWindow()?.webContents.send("request-clear-queue", {
                  requestId
                });
                break;
              }
              case "favorite": {
                const { favorite, id } = json;
                if (id && id === currentState.song?.id) {
                  getMainWindow()?.webContents.send("request-favorite", {
                    favorite,
                    id,
                    serverId: currentState.song._serverId
                  });
                }
                break;
              }
              case "next": {
                getMainWindow()?.webContents.send("renderer-player-next");
                break;
              }
              case "pause": {
                getMainWindow()?.webContents.send("renderer-player-pause");
                break;
              }
              case "play": {
                getMainWindow()?.webContents.send("renderer-player-play");
                break;
              }
              case "play-album": {
                if (json.requestId) rememberRequestClient(json.requestId, ws$1);
                getMainWindow()?.webContents.send("request-play-album", {
                  id: json.id,
                  playType: json.playType,
                  requestId: json.requestId
                });
                break;
              }
              case "play-playlist": {
                if (json.requestId) rememberRequestClient(json.requestId, ws$1);
                getMainWindow()?.webContents.send("request-play-playlist", {
                  id: json.id,
                  playType: json.playType,
                  requestId: json.requestId
                });
                break;
              }
              case "play-radio": {
                getMainWindow()?.webContents.send("request-play-radio", {
                  id: json.id
                });
                break;
              }
              case "play-track": {
                if (json.requestId) rememberRequestClient(json.requestId, ws$1);
                getMainWindow()?.webContents.send("request-play-track", {
                  id: json.id,
                  playType: json.playType,
                  requestId: json.requestId
                });
                break;
              }
              case "play-track-radio": {
                if (json.requestId) rememberRequestClient(json.requestId, ws$1);
                getMainWindow()?.webContents.send("request-play-track-radio", {
                  id: json.id,
                  playType: json.playType,
                  requestId: json.requestId
                });
                break;
              }
              case "playlists-request": {
                const { limit, requestId, searchTerm, startIndex } = json;
                rememberRequestClient(requestId, ws$1);
                getMainWindow()?.webContents.send("request-playlists", {
                  limit,
                  requestId,
                  searchTerm,
                  startIndex
                });
                break;
              }
              case "previous": {
                getMainWindow()?.webContents.send("renderer-player-previous");
                break;
              }
              case "proxy": {
                const toFetch = currentState.song?.imageUrl?.replaceAll(
                  /&(size|width|height)=\d+/g,
                  ""
                );
                if (!toFetch) return;
                axios.get(toFetch, { responseType: "arraybuffer" }).then((resp) => {
                  if (ws$1.readyState === ws.WebSocket.OPEN) {
                    send({
                      client: ws$1,
                      data: Buffer.from(resp.data, "binary").toString(
                        "base64"
                      ),
                      event: "proxy"
                    });
                  }
                  return null;
                }).catch((error) => {
                  if (ws$1.readyState === ws.WebSocket.OPEN) {
                    send({
                      client: ws$1,
                      data: error.message,
                      event: "error"
                    });
                  }
                });
                break;
              }
              case "queue-jump": {
                getMainWindow()?.webContents.send("request-queue-jump", {
                  uniqueId: json.uniqueId
                });
                break;
              }
              case "radio-request": {
                const { limit, requestId, searchTerm, startIndex } = json;
                rememberRequestClient(requestId, ws$1);
                getMainWindow()?.webContents.send("request-radio", {
                  limit,
                  requestId,
                  searchTerm,
                  startIndex
                });
                break;
              }
              case "rating": {
                const { id, rating } = json;
                if (id && id === currentState.song?.id) {
                  getMainWindow()?.webContents.send("request-rating", {
                    id,
                    rating,
                    serverId: currentState.song._serverId
                  });
                }
                break;
              }
              case "remove-from-queue": {
                const { uniqueId } = json;
                getMainWindow()?.webContents.send("request-remove-from-queue", {
                  uniqueId
                });
                break;
              }
              case "reorder-queue": {
                const { edge, targetUniqueId, uniqueId } = json;
                getMainWindow()?.webContents.send("request-reorder-queue", {
                  edge,
                  targetUniqueId,
                  uniqueId
                });
                break;
              }
              case "repeat": {
                getMainWindow()?.webContents.send("renderer-player-toggle-repeat");
                break;
              }
              case "shuffle": {
                getMainWindow()?.webContents.send("renderer-player-toggle-shuffle");
                break;
              }
              case "tracks-request": {
                const { limit, requestId, searchTerm, startIndex } = json;
                rememberRequestClient(requestId, ws$1);
                getMainWindow()?.webContents.send("request-tracks", {
                  limit,
                  requestId,
                  searchTerm,
                  startIndex
                });
                break;
              }
              case "volume": {
                let volume = Number(json.volume);
                if (volume > 100) {
                  volume = 100;
                } else if (volume < 0) {
                  volume = 0;
                }
                currentState.volume = volume;
                broadcast({ data: volume, event: "volume" });
                getMainWindow()?.webContents.send("request-volume", {
                  volume
                });
                if (mprisPlayer) {
                  mprisPlayer.volume = volume / 100;
                }
                break;
              }
              case "position": {
                const { position } = json;
                if (mprisPlayer) {
                  mprisPlayer.getPosition = () => position * 1e6;
                }
                getMainWindow()?.webContents.send("request-position", {
                  position
                });
              }
            }
          } catch (error) {
            log.error(error);
          }
        });
        ws$1.on("pong", () => {
          log.debug("Remote heartbeat pong received");
          ws$1.alive = true;
        });
      });
      const heartBeat = setInterval(() => {
        wsServer?.clients.forEach((ws2) => {
          if (!ws2.alive) {
            log.warn("Remote heartbeat missed - terminating client", {
              readyState: ws2.readyState
            });
            ws2.terminate();
            return;
          }
          ws2.alive = false;
          log.debug("Remote heartbeat ping sent");
          ws2.ping();
        });
      }, PING_TIMEOUT_MS);
      wsServer.on("close", () => {
        clearInterval(heartBeat);
      });
      setTimeout(() => {
        settle(() => reject(new Error("Server did not come up")));
      }, UP_TIMEOUT_MS);
    } catch (error) {
      reject(error);
      shutdownServer();
    }
  });
};
require$$0.ipcMain.handle("remote-enable", async (_event, enabled) => {
  settings.enabled = enabled;
  if (enabled) {
    try {
      await enableServer(settings);
    } catch (error) {
      return error.message;
    }
  } else {
    shutdownServer();
  }
  return null;
});
require$$0.ipcMain.handle("remote-port", async (_event, port) => {
  settings.port = port;
});
require$$0.ipcMain.on("remote-password", (_event, password) => {
  settings.password = password;
  wsServer?.clients.forEach((client2) => client2.close(4002));
});
require$$0.ipcMain.handle(
  "remote-settings",
  async (_event, enabled, port, username, password) => {
    settings.enabled = enabled;
    settings.password = password;
    settings.port = port;
    settings.username = username;
    if (enabled) {
      try {
        await enableServer(settings);
      } catch (error) {
        return error.message;
      }
    } else {
      shutdownServer();
    }
    return null;
  }
);
require$$0.ipcMain.on("remote-username", (_event, username) => {
  settings.username = username;
  wsServer?.clients.forEach((client2) => client2.close(4002));
});
require$$0.ipcMain.on("update-favorite", (_event, favorite, serverId, ids) => {
  if (currentState.song?._serverId !== serverId) return;
  const id = currentState.song.id;
  for (const songId of ids) {
    if (songId === id) {
      currentState.song.userFavorite = favorite;
      broadcast({ data: { favorite, id: songId }, event: "favorite" });
      return;
    }
  }
});
require$$0.ipcMain.on("update-rating", (_event, rating, serverId, ids) => {
  if (currentState.song?._serverId !== serverId) return;
  const id = currentState.song.id;
  for (const songId of ids) {
    if (songId === id) {
      currentState.song.userRating = rating;
      broadcast({ data: { id: songId, rating }, event: "rating" });
      return;
    }
  }
});
require$$0.ipcMain.on("update-repeat", (_event, repeat) => {
  currentState.repeat = repeat;
  broadcast({ data: repeat, event: "repeat" });
});
require$$0.ipcMain.on("update-shuffle", (_event, shuffle) => {
  currentState.shuffle = shuffle;
  broadcast({ data: shuffle, event: "shuffle" });
});
require$$0.ipcMain.on("update-playback", (_event, status) => {
  currentState.status = status;
  broadcast({ data: status, event: "playback" });
});
require$$0.ipcMain.on("update-song", (_event, song2, imageUrl) => {
  const songChanged = song2?.id !== currentState.song?.id;
  if (song2) {
    song2.imageUrl = imageUrl || null;
  }
  currentState.song = song2;
  if (songChanged) {
    broadcast({ data: song2 || null, event: "song" });
  }
});
require$$0.ipcMain.on("update-volume", (_event, volume) => {
  currentState.volume = volume;
  broadcast({ data: volume, event: "volume" });
});
require$$0.ipcMain.on(
  "respond-tracks",
  (_event, requestId, hasMore, items) => {
    const client2 = resolveRequestClient(requestId);
    if (client2) send({ client: client2, data: { hasMore, items, requestId }, event: "tracks-response" });
  }
);
require$$0.ipcMain.on(
  "respond-albums",
  (_event, requestId, hasMore, items) => {
    const client2 = resolveRequestClient(requestId);
    if (client2) send({ client: client2, data: { hasMore, items, requestId }, event: "albums-response" });
  }
);
require$$0.ipcMain.on(
  "respond-playlists",
  (_event, requestId, hasMore, items) => {
    const client2 = resolveRequestClient(requestId);
    if (client2) {
      send({ client: client2, data: { hasMore, items, requestId }, event: "playlists-response" });
    }
  }
);
require$$0.ipcMain.on(
  "respond-radio",
  (_event, requestId, hasMore, items) => {
    const client2 = resolveRequestClient(requestId);
    if (client2) send({ client: client2, data: { hasMore, items, requestId }, event: "radio-response" });
  }
);
require$$0.ipcMain.on("respond-operation", (_event, requestId, error) => {
  const client2 = resolveRequestClient(requestId);
  if (client2) send({ client: client2, data: { error, requestId }, event: "operation-ack" });
});
require$$0.ipcMain.on("update-queue", (_event, currentUniqueId, items) => {
  currentQueueState = { currentUniqueId, items };
  broadcast({ data: currentQueueState, event: "queue-state" });
});
require$$0.ipcMain.on("update-radio-status", (_event, status) => {
  currentRadioStatus = status;
  broadcast({ data: status, event: "radio-status" });
});
require$$0.ipcMain.on("update-confirm-queue-changes-setting", (_event, enabled) => {
  confirmQueueChanges = enabled;
  broadcast({ data: enabled, event: "confirm-queue-changes-setting" });
});
require$$0.ipcMain.on("update-accent-color", (_event, color) => {
  currentAccentColor = color;
  broadcast({ data: color, event: "accent-color" });
});
if (mprisPlayer) {
  mprisPlayer.on("loopStatus", (event) => {
    const repeat = event === "Playlist" ? "all" : event === "Track" ? "one" : "none";
    currentState.repeat = repeat;
    broadcast({ data: repeat, event: "repeat" });
  });
  mprisPlayer.on("shuffle", (shuffle) => {
    currentState.shuffle = shuffle;
    broadcast({ data: shuffle, event: "shuffle" });
  });
  mprisPlayer.on("volume", (vol) => {
    let volume = Math.round(vol * 100);
    if (volume > 100) {
      volume = 100;
    } else if (volume < 0) {
      volume = 0;
    }
    currentState.volume = volume;
    broadcast({ data: volume, event: "volume" });
    getMainWindow()?.webContents.send("request-volume", {
      volume
    });
  });
}
require$$0.ipcMain.on("update-position", (_event, position) => {
  currentState.position = position;
  broadcast({ data: position, event: "position" });
});
let isLocalVisualizerSurfaceVisible = false;
const setLocalVisualizerSurfaceVisible = (visible) => {
  isLocalVisualizerSurfaceVisible = visible;
};
const canHandleVisualizerDisplayMedia = () => {
  const playbackType2 = store.get("playbackType", PlayerType.WEB);
  if (playbackType2 !== PlayerType.LOCAL) {
    return false;
  }
  return isLocalVisualizerSurfaceVisible;
};
require$$0.ipcMain.on("visualizer-set-local-surface-visible", (_event, visible) => {
  setLocalVisualizerSurfaceVisible(Boolean(visible));
});
const MENU_ITEM_IDS = {
  next: "playback-next",
  pause: "playback-pause",
  play: "playback-play",
  previous: "playback-previous",
  privateMode: "app-private-mode",
  repeat: "playback-repeat",
  seekBackward: "playback-seek-backward",
  seekForward: "playback-seek-forward",
  shuffle: "playback-shuffle",
  sidebarCollapsed: "view-sidebar-collapsed",
  stop: "playback-stop",
  volumeDown: "playback-volume-down",
  volumeUp: "playback-volume-up"
};
const NON_TYPING_MODIFIERS = /* @__PURE__ */ new Set([
  "alt",
  "cmd",
  "command",
  "commandorcontrol",
  "control",
  "ctrl",
  "meta",
  "option",
  "super"
]);
const hasTypingSensitiveAccelerator = (accelerator) => {
  if (!accelerator) return false;
  const parts = accelerator.toLowerCase().split("+");
  const key = parts.at(-1) || "";
  if (/^f(?:[1-9]|1\d|2[0-4])$/.test(key) || /^(?:media|volume)/.test(key)) {
    return false;
  }
  return !parts.some((part) => NON_TYPING_MODIFIERS.has(part));
};
const isPlaybackItemEnabled = (inputFocused2, accelerator) => {
  return !inputFocused2 || !hasTypingSensitiveAccelerator(accelerator);
};
class MenuBuilder {
  applicationMenu = null;
  developmentEnvironmentSetup = false;
  mainWindow;
  showMainWindow;
  constructor(mainWindow2, showMainWindow2) {
    this.mainWindow = mainWindow2;
    this.showMainWindow = showMainWindow2;
  }
  buildDarwinTemplate({
    accelerators,
    inputFocused: inputFocused2 = false,
    playbackStatus = PlayerStatus.PAUSED,
    privateMode = false,
    repeatMode = PlayerRepeat.NONE,
    shuffleEnabled = false,
    sidebarCollapsed = false
  } = {}) {
    const isPlaying = playbackStatus === PlayerStatus.PLAYING;
    const isRepeatEnabled = repeatMode !== PlayerRepeat.NONE;
    const subMenuAbout = {
      label: "Electron",
      submenu: [
        { role: "about" },
        { type: "separator" },
        {
          accelerator: "Command+,",
          click: () => {
            this.mainWindow.webContents.send("renderer-open-settings");
          },
          label: "Settings..."
        },
        { type: "separator" },
        {
          click: () => {
            this.mainWindow.webContents.send("renderer-open-manage-servers");
          },
          label: "Manage Servers..."
        },
        {
          checked: privateMode,
          click: () => {
            this.mainWindow.webContents.send("renderer-toggle-private-mode");
          },
          id: MENU_ITEM_IDS.privateMode,
          label: "Private Session",
          type: "checkbox"
        },
        { type: "separator" },
        { role: "services" },
        { type: "separator" },
        { role: "hide" },
        { role: "hideOthers" },
        { role: "unhide" },
        { type: "separator" },
        { role: "quit" }
      ]
    };
    const subMenuFile = {
      label: "File",
      submenu: [
        {
          click: () => {
            this.mainWindow.webContents.send("renderer-open-create-playlist");
          },
          label: "Create Playlist..."
        },
        { type: "separator" },
        { role: "close" }
      ]
    };
    const subMenuEdit = { role: "editMenu" };
    const subMenuView = {
      label: "View",
      submenu: [
        {
          accelerator: accelerators?.globalSearch,
          click: () => {
            this.mainWindow.webContents.send("renderer-open-command-palette");
          },
          label: "Command Palette..."
        },
        {
          checked: sidebarCollapsed,
          click: () => {
            this.mainWindow.webContents.send("renderer-toggle-sidebar");
          },
          id: MENU_ITEM_IDS.sidebarCollapsed,
          label: "Collapse Sidebar",
          type: "checkbox"
        },
        { type: "separator" },
        { role: "togglefullscreen" },
        {
          label: "Developer",
          submenu: [{ role: "reload" }, { role: "toggleDevTools" }]
        }
      ]
    };
    const subMenuWindow = {
      role: "windowMenu",
      submenu: [
        {
          click: this.showMainWindow,
          label: "Show Sleeping Cat"
        }
      ]
    };
    const subMenuPlayback = {
      label: "Playback",
      submenu: [
        {
          accelerator: accelerators?.play || accelerators?.playPause,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-play");
          },
          enabled: isPlaybackItemEnabled(
            inputFocused2,
            accelerators?.play || accelerators?.playPause
          ),
          id: MENU_ITEM_IDS.play,
          label: "Play",
          visible: !isPlaying
        },
        {
          accelerator: accelerators?.pause || accelerators?.playPause,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-pause");
          },
          enabled: isPlaybackItemEnabled(
            inputFocused2,
            accelerators?.pause || accelerators?.playPause
          ),
          id: MENU_ITEM_IDS.pause,
          label: "Pause",
          visible: isPlaying
        },
        { type: "separator" },
        {
          accelerator: accelerators?.next,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-next");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.next),
          id: MENU_ITEM_IDS.next,
          label: "Next"
        },
        {
          accelerator: accelerators?.previous,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-previous");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.previous),
          id: MENU_ITEM_IDS.previous,
          label: "Previous"
        },
        {
          accelerator: accelerators?.seekForward,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-skip-forward");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.seekForward),
          id: MENU_ITEM_IDS.seekForward,
          label: "Seek Forward"
        },
        {
          accelerator: accelerators?.seekBackward,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-skip-backward");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.seekBackward),
          id: MENU_ITEM_IDS.seekBackward,
          label: "Seek Backforward"
        },
        { type: "separator" },
        {
          accelerator: accelerators?.shuffle,
          checked: shuffleEnabled,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-toggle-shuffle");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.shuffle),
          id: MENU_ITEM_IDS.shuffle,
          label: "Shuffle",
          type: "checkbox"
        },
        {
          accelerator: accelerators?.repeat,
          checked: isRepeatEnabled,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-toggle-repeat");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.repeat),
          id: MENU_ITEM_IDS.repeat,
          label: "Repeat",
          type: "checkbox"
        },
        { type: "separator" },
        {
          accelerator: accelerators?.stop,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-stop");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.stop),
          id: MENU_ITEM_IDS.stop,
          label: "Stop"
        },
        { type: "separator" },
        {
          accelerator: accelerators?.volumeUp,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-volume-up");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.volumeUp),
          id: MENU_ITEM_IDS.volumeUp,
          label: "Volume Up"
        },
        {
          accelerator: accelerators?.volumeDown,
          click: () => {
            this.mainWindow.webContents.send("renderer-player-volume-down");
          },
          enabled: isPlaybackItemEnabled(inputFocused2, accelerators?.volumeDown),
          id: MENU_ITEM_IDS.volumeDown,
          label: "Volume Down"
        }
      ]
    };
    const subMenuHelp = {
      role: "help",
      submenu: [
        {
          click() {
            require$$0.shell.openExternal("https://github.com/KingOfBansieon/Sleeping-Cat");
          },
          label: "Learn More"
        },
        {
          click() {
            require$$0.shell.openExternal(
              "https://github.com/KingOfBansieon/Sleeping-Cat?tab=readme-ov-file#getting-started"
            );
          },
          label: "Documentation"
        },
        {
          click() {
            require$$0.shell.openExternal(
              "https://github.com/KingOfBansieon/Sleeping-Cat/discussions"
            );
          },
          label: "Community Discussions"
        },
        {
          click() {
            require$$0.shell.openExternal("https://github.com/KingOfBansieon/Sleeping-Cat/issues");
          },
          label: "Search Issues"
        }
      ]
    };
    return [
      subMenuAbout,
      subMenuFile,
      subMenuEdit,
      subMenuView,
      subMenuPlayback,
      subMenuWindow,
      subMenuHelp
    ];
  }
  buildDefaultTemplate() {
    const templateDefault = [
      {
        label: "&File",
        submenu: [
          {
            accelerator: "Ctrl+O",
            label: "&Open"
          },
          {
            accelerator: "Ctrl+,",
            click: () => {
              this.mainWindow.webContents.send("renderer-open-settings");
            },
            label: "&Settings..."
          },
          { type: "separator" },
          {
            accelerator: "Ctrl+W",
            click: () => {
              this.mainWindow.close();
            },
            label: "&Close"
          }
        ]
      },
      {
        label: "&View",
        submenu: process.env.NODE_ENV === "development" || process.env.DEBUG_PROD === "true" ? [
          {
            accelerator: "Ctrl+R",
            click: () => {
              this.mainWindow.webContents.reload();
            },
            label: "&Reload"
          },
          {
            accelerator: "F11",
            click: () => {
              this.mainWindow.setFullScreen(
                !this.mainWindow.isFullScreen()
              );
            },
            label: "Toggle &Full Screen"
          },
          {
            accelerator: "Alt+Ctrl+I",
            click: () => {
              this.mainWindow.webContents.toggleDevTools();
            },
            label: "Toggle &Developer Tools"
          }
        ] : [
          {
            accelerator: "F11",
            click: () => {
              this.mainWindow.setFullScreen(
                !this.mainWindow.isFullScreen()
              );
            },
            label: "Toggle &Full Screen"
          }
        ]
      },
      {
        label: "Help",
        submenu: [
          {
            click() {
              require$$0.shell.openExternal("https://github.com/KingOfBansieon/Sleeping-Cat");
            },
            label: "Learn More"
          },
          {
            click() {
              require$$0.shell.openExternal(
                "https://github.com/KingOfBansieon/Sleeping-Cat?tab=readme-ov-file#getting-started"
              );
            },
            label: "Documentation"
          },
          {
            click() {
              require$$0.shell.openExternal(
                "https://github.com/KingOfBansieon/Sleeping-Cat/discussions"
              );
            },
            label: "Community Discussions"
          },
          {
            click() {
              require$$0.shell.openExternal(
                "https://github.com/KingOfBansieon/Sleeping-Cat/issues"
              );
            },
            label: "Search Issues"
          }
        ]
      }
    ];
    return templateDefault;
  }
  buildMenu(playbackState = {}) {
    if (process.env.NODE_ENV === "development" || process.env.DEBUG_PROD === "true") {
      this.setupDevelopmentEnvironment();
    }
    const template = process.platform === "darwin" ? this.buildDarwinTemplate(playbackState) : this.buildDefaultTemplate();
    const menu = require$$0.Menu.buildFromTemplate(template);
    this.applicationMenu = menu;
    require$$0.Menu.setApplicationMenu(menu);
    return menu;
  }
  setupDevelopmentEnvironment() {
    if (this.developmentEnvironmentSetup) {
      return;
    }
    this.developmentEnvironmentSetup = true;
    this.mainWindow.webContents.on("context-menu", (_, props) => {
      const { x, y } = props;
      require$$0.Menu.buildFromTemplate([
        {
          click: () => {
            this.mainWindow.webContents.inspectElement(x, y);
          },
          label: "Inspect element"
        }
      ]).popup({ window: this.mainWindow });
    });
  }
  updateMenu({
    accelerators,
    inputFocused: inputFocused2 = false,
    playbackStatus = PlayerStatus.PAUSED,
    privateMode = false,
    repeatMode = PlayerRepeat.NONE,
    shuffleEnabled = false,
    sidebarCollapsed = false
  } = {}) {
    if (process.platform !== "darwin" || !this.applicationMenu) {
      return;
    }
    const privateModeItem = this.applicationMenu.getMenuItemById(MENU_ITEM_IDS.privateMode);
    const sidebarItem = this.applicationMenu.getMenuItemById(MENU_ITEM_IDS.sidebarCollapsed);
    const pauseItem = this.applicationMenu.getMenuItemById(MENU_ITEM_IDS.pause);
    const playItem = this.applicationMenu.getMenuItemById(MENU_ITEM_IDS.play);
    const repeatItem = this.applicationMenu.getMenuItemById(MENU_ITEM_IDS.repeat);
    const shuffleItem = this.applicationMenu.getMenuItemById(MENU_ITEM_IDS.shuffle);
    if (privateModeItem) privateModeItem.checked = privateMode;
    if (sidebarItem) sidebarItem.checked = sidebarCollapsed;
    if (pauseItem) pauseItem.visible = playbackStatus === PlayerStatus.PLAYING;
    if (playItem) playItem.visible = playbackStatus !== PlayerStatus.PLAYING;
    if (repeatItem) repeatItem.checked = repeatMode !== PlayerRepeat.NONE;
    if (shuffleItem) shuffleItem.checked = shuffleEnabled;
    const playbackAccelerators = [
      [MENU_ITEM_IDS.play, accelerators?.play || accelerators?.playPause],
      [MENU_ITEM_IDS.pause, accelerators?.pause || accelerators?.playPause],
      [MENU_ITEM_IDS.next, accelerators?.next],
      [MENU_ITEM_IDS.previous, accelerators?.previous],
      [MENU_ITEM_IDS.seekForward, accelerators?.seekForward],
      [MENU_ITEM_IDS.seekBackward, accelerators?.seekBackward],
      [MENU_ITEM_IDS.shuffle, accelerators?.shuffle],
      [MENU_ITEM_IDS.repeat, accelerators?.repeat],
      [MENU_ITEM_IDS.stop, accelerators?.stop],
      [MENU_ITEM_IDS.volumeUp, accelerators?.volumeUp],
      [MENU_ITEM_IDS.volumeDown, accelerators?.volumeDown]
    ];
    for (const [id, accelerator] of playbackAccelerators) {
      const item = this.applicationMenu.getMenuItemById(id);
      if (item) item.enabled = isPlaybackItemEnabled(inputFocused2, accelerator);
    }
  }
}
function discoverAll(reply) {
  return Promise.all([discoverJellyfin(reply)]);
}
function discoverJellyfin(reply) {
  const sock = dgram.createSocket("udp4");
  sock.on("message", (msg) => {
    try {
      const response = JSON.parse(msg.toString("utf-8"));
      reply({
        name: response.Name,
        type: ServerType.JELLYFIN,
        url: response.Address
      });
    } catch (e) {
      log.error(e);
    }
  });
  sock.bind(() => {
    sock.setBroadcast(true);
    sock.send("who is JellyfinServer?", 7359, "127.255.255.255");
    sock.send("who is JellyfinServer?", 7359, "255.255.255.255");
  });
  return new Promise((resolve) => {
    setTimeout(() => {
      sock.close();
      resolve();
    }, 3e3);
  });
}
require$$0.ipcMain.on("autodiscover-ping", (ev) => {
  if (ev.ports.length === 0) throw new Error("Expected a port to stream autodiscovery results");
  const port = ev.ports[0];
  discoverAll((result) => port.postMessage(result)).then(() => port.close()).catch((err) => log.error(err));
});
const playerLog = (action, err) => {
  const message = `[Player] ${action}`;
  log.info(message, err);
};
function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds % 3600 / 60);
  const s = Math.floor(seconds % 60);
  return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}
const RC = "urn:schemas-upnp-org:service:RenderingControl:1";
const AVT = "urn:schemas-upnp-org:service:AVTransport:1";
const DP = "urn:schemas-upnp-org:service:DeviceProperties:1";
async function becomeCoordinatorOfStandaloneGroup(device) {
  playerLog(`BecomeCoordinatorOfStandaloneGroup: ${device.name}`);
  await soapRequest(
    device.controlUrl,
    AVT,
    "BecomeCoordinatorOfStandaloneGroup",
    `<InstanceID>0</InstanceID>`
  );
}
async function clearNextAVTransportURI(device) {
  playerLog(`ClearNextAVTransportURI: ${device.name}`);
  await soapRequest(
    device.controlUrl,
    AVT,
    "SetNextAVTransportURI",
    `<InstanceID>0</InstanceID><NextURI></NextURI><NextURIMetaData></NextURIMetaData>`
  );
}
async function getBass(device) {
  const xml = await soapRequest(
    device.renderingControlUrl,
    RC,
    "GetBass",
    "<InstanceID>0</InstanceID>"
  );
  return parseInt2(xml, "CurrentBass");
}
async function getButtonLockState(device) {
  const dpUrl = getDevicePropertiesUrl(device);
  const xml = await soapRequest(dpUrl, DP, "GetButtonLockState", "");
  const m = xml.match(/<CurrentButtonLockState>(.*?)<\/CurrentButtonLockState>/);
  return m ? m[1].trim().toLowerCase() === "off" : true;
}
async function getCrossfadeMode(device) {
  const xml = await soapRequest(
    device.controlUrl,
    AVT,
    "GetCrossfadeMode",
    "<InstanceID>0</InstanceID>"
  );
  return parseBool(xml, "CrossfadeMode");
}
function getDevicePropertiesUrl(device) {
  try {
    const base = new URL(device.location);
    return `${base.protocol}//${base.hostname}:1400/DeviceProperties/Control`;
  } catch {
    return device.controlUrl.replace(
      "/MediaRenderer/AVTransport/Control",
      "/DeviceProperties/Control"
    );
  }
}
async function getLEDState(device) {
  const dpUrl = getDevicePropertiesUrl(device);
  const xml = await soapRequest(dpUrl, DP, "GetLEDState", "");
  const m = xml.match(/<CurrentLEDState>(.*?)<\/CurrentLEDState>/);
  return m ? m[1].trim().toLowerCase() === "on" : false;
}
async function getLoudness(device) {
  const xml = await soapRequest(
    device.renderingControlUrl,
    RC,
    "GetLoudness",
    "<InstanceID>0</InstanceID><Channel>Master</Channel>"
  );
  return parseBool(xml, "CurrentLoudness");
}
async function getMediaInfo(device) {
  const xml = await soapRequest(
    device.controlUrl,
    AVT,
    "GetMediaInfo",
    "<InstanceID>0</InstanceID>"
  );
  const unescapeXml = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&apos;/g, "'").replace(/&quot;/g, '"');
  const currentMatch = xml.match(/<CurrentURI>([\s\S]*?)<\/CurrentURI>/);
  const nextMatch = xml.match(/<NextURI>([\s\S]*?)<\/NextURI>/);
  return {
    currentUri: currentMatch ? unescapeXml(currentMatch[1].trim()) : "",
    nextUri: nextMatch ? unescapeXml(nextMatch[1].trim()) : ""
  };
}
async function getPositionInfo(device) {
  const xml = await soapRequest(
    device.controlUrl,
    AVT,
    "GetPositionInfo",
    "<InstanceID>0</InstanceID>",
    POLL_TIMEOUT_MS
  );
  const parseTime = (timeStr) => {
    if (!timeStr || timeStr === "NOT_IMPLEMENTED" || timeStr === "0") return 0;
    const parts = timeStr.split(":").map(parseFloat);
    if (parts.length !== 3) return 0;
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  };
  const relTimeMatch = xml.match(/<RelTime>(.*?)<\/RelTime>/);
  const durationMatch = xml.match(/<TrackDuration>(.*?)<\/TrackDuration>/);
  const trackUriMatch = xml.match(/<TrackURI>(.*?)<\/TrackURI>/);
  const rawUri = trackUriMatch?.[1] ?? "";
  const trackUri = rawUri.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&apos;/g, "'").replace(/&quot;/g, '"');
  return {
    duration: durationMatch ? parseTime(durationMatch[1]) : 0,
    position: relTimeMatch ? parseTime(relTimeMatch[1]) : 0,
    trackUri
  };
}
function getRinconId(device) {
  return device.id.replace(/^uuid:/i, "");
}
function getTopologyEventUrl(device) {
  const base = new URL(device.location);
  return `${base.protocol}//${base.hostname}:1400/ZoneGroupTopology/Event`;
}
async function getTransportInfo(device) {
  const xml = await soapRequest(
    device.controlUrl,
    AVT,
    "GetTransportInfo",
    "<InstanceID>0</InstanceID>",
    POLL_TIMEOUT_MS
  );
  const match = xml.match(/<CurrentTransportState>(.*?)<\/CurrentTransportState>/);
  return match ? match[1] : "STOPPED";
}
async function getTreble(device) {
  const xml = await soapRequest(
    device.renderingControlUrl,
    RC,
    "GetTreble",
    "<InstanceID>0</InstanceID>"
  );
  return parseInt2(xml, "CurrentTreble");
}
async function getVolume(device) {
  const xml = await soapRequest(
    device.renderingControlUrl,
    RC,
    "GetVolume",
    `<InstanceID>0</InstanceID><Channel>Master</Channel>`
  );
  const match = xml.match(/<CurrentVolume>(.*?)<\/CurrentVolume>/);
  return match ? parseInt(match[1], 10) : 0;
}
async function joinGroup(member, coordinator) {
  const rinconId = getRinconId(coordinator);
  playerLog(`Join group: ${member.name} -> ${coordinator.name} (${rinconId})`);
  await soapRequest(
    member.controlUrl,
    AVT,
    "SetAVTransportURI",
    `<InstanceID>0</InstanceID>
         <CurrentURI>x-rincon:${rinconId}</CurrentURI>
         <CurrentURIMetaData></CurrentURIMetaData>`
  );
}
async function pause(device) {
  playerLog("Pause");
  await soapRequest(device.controlUrl, AVT, "Pause", `<InstanceID>0</InstanceID>`);
}
async function play(device) {
  playerLog("Play");
  await soapRequest(device.controlUrl, AVT, "Play", `<InstanceID>0</InstanceID><Speed>1</Speed>`);
}
async function seek(device, seconds) {
  const targetTime = formatDuration(seconds);
  playerLog(`Seek to ${targetTime}`);
  await soapRequest(
    device.controlUrl,
    AVT,
    "Seek",
    `<InstanceID>0</InstanceID><Unit>REL_TIME</Unit><Target>${targetTime}</Target>`
  );
}
async function setAVTransportURI(device, url, metadata) {
  const mimeType = metadata.mimeType || "audio/mpeg";
  playerLog(`SetAVTransportURI - URL: ${url}, MimeType: ${mimeType}`);
  const didl = buildDIDL(metadata, url, mimeType);
  await soapRequest(
    device.controlUrl,
    AVT,
    "SetAVTransportURI",
    `<InstanceID>0</InstanceID>
         <CurrentURI>${escapeXml(url)}</CurrentURI>
         <CurrentURIMetaData>${escapeXml(didl)}</CurrentURIMetaData>`
  );
}
async function setBass(device, value) {
  await soapRequest(
    device.renderingControlUrl,
    RC,
    "SetBass",
    `<InstanceID>0</InstanceID><DesiredBass>${value}</DesiredBass>`
  );
}
async function setButtonLockState(device, touchEnabled) {
  const dpUrl = getDevicePropertiesUrl(device);
  await soapRequest(
    dpUrl,
    DP,
    "SetButtonLockState",
    `<DesiredButtonLockState>${touchEnabled ? "Off" : "On"}</DesiredButtonLockState>`
  );
}
async function setCrossfadeMode(device, value) {
  await soapRequest(
    device.controlUrl,
    AVT,
    "SetCrossfadeMode",
    `<InstanceID>0</InstanceID><CrossfadeMode>${value ? "1" : "0"}</CrossfadeMode>`
  );
}
async function setLEDState(device, on) {
  const dpUrl = getDevicePropertiesUrl(device);
  await soapRequest(
    dpUrl,
    DP,
    "SetLEDState",
    `<DesiredLEDState>${on ? "On" : "Off"}</DesiredLEDState>`
  );
}
async function setLoudness(device, value) {
  await soapRequest(
    device.renderingControlUrl,
    RC,
    "SetLoudness",
    `<InstanceID>0</InstanceID><Channel>Master</Channel><DesiredLoudness>${value ? "1" : "0"}</DesiredLoudness>`
  );
}
async function setMute(device, mute) {
  playerLog(`Set Mute to ${mute}`);
  await soapRequest(
    device.renderingControlUrl,
    RC,
    "SetMute",
    `<InstanceID>0</InstanceID><Channel>Master</Channel><DesiredMute>${mute ? "1" : "0"}</DesiredMute>`
  );
}
async function setNextAVTransportURI(device, url, metadata) {
  const mimeType = metadata.mimeType || "audio/mpeg";
  const didl = buildDIDL(metadata, url, mimeType);
  await soapRequest(
    device.controlUrl,
    AVT,
    "SetNextAVTransportURI",
    `<InstanceID>0</InstanceID>
         <NextURI>${escapeXml(url)}</NextURI>
         <NextURIMetaData>${escapeXml(didl)}</NextURIMetaData>`
  );
}
async function setTreble(device, value) {
  await soapRequest(
    device.renderingControlUrl,
    RC,
    "SetTreble",
    `<InstanceID>0</InstanceID><DesiredTreble>${value}</DesiredTreble>`
  );
}
async function setVolume(device, volume) {
  playerLog(`Set Volume to ${volume}`);
  await soapRequest(
    device.renderingControlUrl,
    RC,
    "SetVolume",
    `<InstanceID>0</InstanceID><Channel>Master</Channel><DesiredVolume>${volume}</DesiredVolume>`
  );
}
async function stop(device) {
  playerLog("Stop");
  await soapRequest(device.controlUrl, AVT, "Stop", `<InstanceID>0</InstanceID>`);
}
function buildDIDL(metadata, url, mimeType) {
  const title = escapeXml(metadata.title || "Unknown Title");
  const artist = escapeXml(metadata.artistName || "Unknown Artist");
  const album2 = escapeXml(metadata.albumName || "Unknown Album");
  const art = escapeXml(metadata.albumArtUrl || "");
  const protocolInfo = `http-get:*:${mimeType}:*`;
  return `
        <DIDL-Lite xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/"
                   xmlns:dc="http://purl.org/dc/elements/1.1/"
                   xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/">
            <item id="1" parentID="0" restricted="1">
                <dc:title>${title}</dc:title>
                <dc:creator>${artist}</dc:creator>
                <upnp:album>${album2}</upnp:album>
                <upnp:class>object.item.audioItem.musicTrack</upnp:class>
                <upnp:albumArtURI>${art}</upnp:albumArtURI>
                <res protocolInfo="${protocolInfo}">${escapeXml(url)}</res>
            </item>
        </DIDL-Lite>
    `.replace(/\s+/g, " ").trim();
}
function escapeXml(unsafe) {
  if (!unsafe) return "";
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '"':
        return "&quot;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      default:
        return c;
    }
  });
}
function parseBool(xml, tag2) {
  const m = xml.match(new RegExp(`<${tag2}>(.*?)</${tag2}>`));
  if (!m) return false;
  const v = m[1].trim().toLowerCase();
  return v === "1" || v === "true";
}
function parseInt2(xml, tag2) {
  const m = xml.match(new RegExp(`<${tag2}>(.*?)</${tag2}>`));
  return m ? parseInt(m[1], 10) : 0;
}
const COMMAND_TIMEOUT_MS = 15e3;
const POLL_TIMEOUT_MS = 4e3;
async function soapRequest(url, service, action, body, timeoutMs = COMMAND_TIMEOUT_MS) {
  const soapBody = `<?xml version="1.0" encoding="utf-8"?>
<s:Envelope s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/" xmlns:s="http://schemas.xmlsoap.org/soap/envelope/">
    <s:Body>
        <u:${action} xmlns:u="${service}">
            ${body}
        </u:${action}>
    </s:Body>
</s:Envelope>`;
  return new Promise((resolve, reject) => {
    const request = require$$0.net.request({
      method: "POST",
      url
    });
    const timer = setTimeout(() => {
      request.abort();
      reject(new Error(`SOAP ${action} timed out after ${timeoutMs} ms`));
    }, timeoutMs);
    request.setHeader("Content-Type", 'text/xml; charset="utf-8"');
    request.setHeader("SOAPAction", `"${service}#${action}"`);
    request.on("response", (response) => {
      let data = "";
      response.on("data", (chunk) => {
        data += chunk.toString();
      });
      response.on("end", () => {
        clearTimeout(timer);
        if (response.statusCode === 200) {
          resolve(data);
        } else {
          reject(
            new Error(
              `SOAP Request failed with status ${response.statusCode}: ${data}`
            )
          );
        }
      });
    });
    request.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    request.write(soapBody);
    request.end();
  });
}
const MEDIA_RENDERER_URN = "urn:schemas-upnp-org:device:MediaRenderer:1";
const AV_TRANSPORT_URN = "urn:schemas-upnp-org:service:AVTransport:1";
const RENDERING_CONTROL_URN = "urn:schemas-upnp-org:service:RenderingControl:1";
const SSDP_ADDRESS = "239.255.255.250";
const SSDP_PORT = 1900;
async function discoverDevices(timeout = 5e3) {
  const locations = /* @__PURE__ */ new Set();
  const localAddresses = getLocalIpv4Addresses();
  const sockets = await Promise.all(
    localAddresses.map((addr) => createSocketForInterface(addr, locations))
  );
  await new Promise((r) => setTimeout(r, timeout - 500));
  for (const socket of sockets) {
    try {
      socket.close();
    } catch (error) {
      log.error("[DLNA] Failed to close SSDP discovery socket", error);
    }
  }
  const devices = [];
  for (const loc of locations) {
    try {
      const xml = await fetchXml$1(loc);
      const device = parseDevice(xml, loc);
      if (device) devices.push(device);
    } catch (error) {
      log.error(`[DLNA] Failed to load device description from ${loc}`, error);
    }
  }
  return devices;
}
function createSocketForInterface(localAddress, locations) {
  return new Promise((resolve) => {
    const socket = dgram.createSocket({ reuseAddr: true, type: "udp4" });
    const message = Buffer.from(
      `M-SEARCH * HTTP/1.1\r
HOST: ${SSDP_ADDRESS}:${SSDP_PORT}\r
MAN: "ssdp:discover"\r
MX: 3\r
ST: ${MEDIA_RENDERER_URN}\r
\r
`
    );
    const send2 = () => {
      socket.send(message, 0, message.length, SSDP_PORT, SSDP_ADDRESS, () => {
      });
    };
    socket.once("error", (error) => {
      log.error(`[DLNA] SSDP discovery socket failed on ${localAddress}`, error);
      try {
        socket.close();
      } catch (closeError) {
        log.error("[DLNA] Failed to close errored SSDP discovery socket", closeError);
      }
      resolve(socket);
    });
    socket.on("message", (msg) => {
      const loc = msg.toString().match(/LOCATION:\s*(.+)\r?\n/i);
      if (loc) locations.add(loc[1].trim());
    });
    socket.bind(0, localAddress, () => {
      try {
        socket.setMulticastInterface(localAddress);
        socket.setMulticastTTL(4);
      } catch (error) {
        log.error(
          `[DLNA] Failed to configure SSDP discovery socket on ${localAddress}`,
          error
        );
      }
      send2();
      setTimeout(send2, 500);
      setTimeout(send2, 1500);
      resolve(socket);
    });
  });
}
function decodeXml(str) {
  if (!str) return str;
  return str.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function fetchXml$1(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => resolve(data));
    });
    req.on("error", reject);
    req.setTimeout(3e3, () => req.destroy(new Error("timeout")));
  });
}
function getLocalIpv4Addresses() {
  const addresses = [];
  for (const ifaces of Object.values(os$1.networkInterfaces())) {
    for (const iface of ifaces ?? []) {
      if (iface.family === "IPv4" && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses.length > 0 ? addresses : ["0.0.0.0"];
}
function parseDevice(xml, location) {
  const udn = xml.match(/<UDN>([^<]+)<\/UDN>/);
  const baseUrl = new URL(location);
  const base = `${baseUrl.protocol}//${baseUrl.host}`;
  const roomName = decodeXml(xml.match(/<roomName>([^<]+)<\/roomName>/)?.[1]?.trim());
  const modelName = decodeXml(xml.match(/<modelName>([^<]+)<\/modelName>/)?.[1]?.trim());
  const friendlyName = decodeXml(xml.match(/<friendlyName>([^<]+)<\/friendlyName>/)?.[1]?.trim());
  let name2;
  if (roomName && modelName) {
    name2 = `${roomName} (${modelName})`;
  } else if (roomName) {
    name2 = roomName;
  } else if (friendlyName && !friendlyName.startsWith("RINCON_")) {
    name2 = friendlyName;
  } else if (modelName) {
    name2 = modelName;
  } else {
    name2 = "Unknown DLNA Device";
  }
  let controlUrl = "";
  let renderingControlUrl = "";
  const serviceRegex = /<service>(.*?)<\/service>/gs;
  let match;
  while ((match = serviceRegex.exec(xml)) !== null) {
    const block = match[1];
    const typeMatch = block.match(/<serviceType>([^<]+)<\/serviceType>/);
    const urlMatch = block.match(/<controlURL>([^<]+)<\/controlURL>/);
    if (typeMatch && urlMatch) {
      const svcType = typeMatch[1].trim();
      const svcUrl = urlMatch[1].trim();
      const fullUrl = svcUrl.startsWith("http") ? svcUrl : base + (svcUrl.startsWith("/") ? "" : "/") + svcUrl;
      if (svcType === AV_TRANSPORT_URN) controlUrl = fullUrl;
      if (svcType === RENDERING_CONTROL_URN) renderingControlUrl = fullUrl;
    }
  }
  if (!controlUrl) return null;
  return {
    controlUrl,
    id: udn?.[1] ?? location,
    location,
    name: name2,
    renderingControlUrl: renderingControlUrl || controlUrl
  };
}
let connectedDevice = null;
let currentCoordinatorId = "";
let positionPollingInterval = null;
let lastKnownPosition = 0;
let hasStartedPlaying = false;
let trackLoadedAt = 0;
let lastKnownTransportState = "";
let lastKnownDeviceVolume = -1;
let lastAppVolume = -1;
let lastAppVolumeAt = 0;
let deviceVolumeMismatches = 0;
let deviceVolumeUntrusted = false;
let pendingDeviceVolume = -1;
let pendingDeviceVolumePolls = 0;
const DEVICE_VOLUME_SETTLE_MS = 5e3;
const DEVICE_VOLUME_MISMATCH_LIMIT = 6;
const DEVICE_VOLUME_STABLE_POLLS = 3;
const DEVICE_VOLUME_ZERO_STABLE_POLLS = 10;
let lastCommandedUri = "";
let positionOffsetSeconds = 0;
let playInFlight = false;
let nextUriInFlight = false;
const NEXT_URI_SETTLE_MS = 1e3;
async function settleBeforeNextUriChange() {
  while (playInFlight) await new Promise((r) => setTimeout(r, 100));
  const wait = NEXT_URI_SETTLE_MS - (Date.now() - Math.max(lastPlayCommandAt, lastAutoAdvancedAt));
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}
async function waitForNextUriIdle() {
  while (nextUriInFlight) await new Promise((r) => setTimeout(r, 50));
}
async function withNextUriInFlight(fn) {
  nextUriInFlight = true;
  try {
    return await fn();
  } finally {
    nextUriInFlight = false;
  }
}
const isChunkedTranscodeUri = (uri) => /[?&]static=false(?:&|$)/.test(uri) || /\/universal\?/.test(uri);
let lastQueuedNextUri = "";
let lastFinishedUri = "";
let lastAppSeekAt = 0;
let lastStopCommandAt = 0;
let pollInFlight = false;
let lastPlayCommandAt = 0;
let lastPauseCommandAt = 0;
let lastClearNextAt = 0;
let lastLoadedFromUri = "";
let pendingPrevTrack = false;
let isRadioMode = false;
let groupMembers = [];
let groupMemberVolumes = {};
let topologySubscriptionSid = null;
let topologyRenewalTimeout = null;
let eventServer = null;
let eventServerPort = 0;
let subscriptionSid = null;
let subscriptionRenewalTimeout = null;
let topologyPollingInterval = null;
let isPausedIntentionally = false;
let currentFfmpegProcess = null;
let currentTranscodeFile = "";
const servedTempFiles = /* @__PURE__ */ new Set();
let lastKnownDuration = 0;
let nearEndStallCount = 0;
let resumeKickCount = 0;
let lastPlayUrlSentAt = 0;
let lastAutoAdvancedAt = 0;
let lastAutoAdvancedUri = "";
let expectedGroupMemberCount = -1;
let topologyRefreshAttempt = 0;
let pendingTopologyRefreshTimeout = null;
cleanupTempFiles();
function cleanupTempFiles() {
  servedTempFiles.clear();
  try {
    const tmpDir = os$1.tmpdir();
    const files = require$$1.readdirSync(tmpDir);
    for (const file of files) {
      if (file.startsWith("dlna-speed-") && file.endsWith(".mp3")) {
        require$$1.unlinkSync(path$1.join(tmpDir, file));
      }
    }
  } catch (err) {
    dlnaLog("Failed to cleanup temp files", err);
  }
}
function getLanIp() {
  const interfaces = os$1.networkInterfaces();
  for (const name2 of Object.keys(interfaces)) {
    for (const iface of interfaces[name2] || []) {
      if (iface.family === "IPv4" && !iface.internal) return iface.address;
    }
  }
  return null;
}
function getLanIpForDevice(deviceIp) {
  try {
    const devOctets = deviceIp.split(".");
    const interfaces = os$1.networkInterfaces();
    for (const name2 of Object.keys(interfaces)) {
      for (const iface of interfaces[name2] || []) {
        if (iface.family !== "IPv4" || iface.internal) continue;
        const ifOctets = iface.address.split(".");
        if (ifOctets[0] === devOctets[0] && ifOctets[1] === devOctets[1] && ifOctets[2] === devOctets[2]) {
          return iface.address;
        }
      }
    }
  } catch {
  }
  return getLanIp();
}
function rewriteUrlForLan(url) {
  const lanIp = getLanIp();
  if (!lanIp) return url;
  return url.replace(/http:\/\/localhost(:\d+)/, `http://${lanIp}$1`).replace(/http:\/\/127\.0\.0\.1(:\d+)/, `http://${lanIp}$1`).replace(/http:\/\/\[::1\](:\d+)/, `http://${lanIp}$1`).replace(/http:\/\/\[::\](:\d+)/, `http://${lanIp}$1`);
}
function stopCurrentTranscode() {
  const transcodeWasRunning = currentFfmpegProcess !== null;
  if (currentFfmpegProcess) {
    dlnaLog("Stopping active transcode process");
    try {
      currentFfmpegProcess.kill("SIGKILL");
    } catch (err) {
      dlnaLog("Failed to kill ffmpeg", err);
    }
    currentFfmpegProcess = null;
  }
  if (currentTranscodeFile && transcodeWasRunning) {
    servedTempFiles.delete(path$1.resolve(currentTranscodeFile));
    try {
      if (require$$1.existsSync(currentTranscodeFile)) {
        require$$1.unlinkSync(currentTranscodeFile);
        dlnaLog("Deleted transcode temp file");
      }
    } catch {
    }
    currentTranscodeFile = "";
  }
}
const dlnaLog = (action, err) => {
  const message = `[DLNA] ${action}`;
  log.info(message, err);
};
function consolidateDiscoveredDevices(devices, decodedTopology) {
  const zoneGroupRegex = /<ZoneGroup\b[^>]*>[\s\S]*?<\/ZoneGroup>/g;
  const zoneGroups = decodedTopology.match(zoneGroupRegex);
  dlnaLog(`[Consolidate] Total ZoneGroup blocks matched: ${zoneGroups?.length ?? 0}`);
  if (!zoneGroups) return devices;
  const deviceById = new Map(devices.map((d) => [d.id, d]));
  const groupedIds = /* @__PURE__ */ new Set();
  const groupEntries = [];
  for (let gi = 0; gi < zoneGroups.length; gi++) {
    const group = zoneGroups[gi];
    const groupTagMatch = group.match(/^<ZoneGroup\b([^>]*)>/);
    if (!groupTagMatch) {
      dlnaLog(`[Consolidate] Group[${gi}]: no opening tag match, skipping`);
      continue;
    }
    const coordinatorUuid = getAttr(groupTagMatch[1], "Coordinator");
    dlnaLog(`[Consolidate] Group[${gi}]: Coordinator UUID="${coordinatorUuid}"`);
    if (!coordinatorUuid) continue;
    const coordinatorId = `uuid:${coordinatorUuid}`;
    const memberDevices = [];
    const memberTagRegex = /<ZoneGroupMember\b([^>]*)\/?>/g;
    let tagMatch;
    while ((tagMatch = memberTagRegex.exec(group)) !== null) {
      const attrs = tagMatch[1];
      const uuid = getAttr(attrs, "UUID");
      const location = getAttr(attrs, "Location");
      const zoneName = getAttr(attrs, "ZoneName");
      dlnaLog(
        `[Consolidate] Group[${gi}] member: UUID="${uuid}" ZoneName="${zoneName}" Location="${location}"`
      );
      if (!uuid || !location) {
        dlnaLog(`[Consolidate] Group[${gi}] member skipped: missing UUID or Location`);
        continue;
      }
      const fullId = `uuid:${uuid}`;
      const existing = deviceById.get(fullId);
      if (existing) {
        dlnaLog(
          `[Consolidate] Group[${gi}] member "${zoneName}": matched discovered device "${existing.name}"`
        );
        memberDevices.push(existing);
      } else {
        dlnaLog(
          `[Consolidate] Group[${gi}] member "${zoneName}" (${fullId}): NOT in discovered list, building from topology`
        );
        try {
          const base = new URL(location);
          const baseUrl = `${base.protocol}//${base.hostname}:1400`;
          memberDevices.push({
            controlUrl: `${baseUrl}/MediaRenderer/AVTransport/Control`,
            id: fullId,
            location,
            name: zoneName || uuid,
            renderingControlUrl: `${baseUrl}/MediaRenderer/RenderingControl/Control`
          });
        } catch (e) {
          dlnaLog(`[Consolidate] Group[${gi}] member URL parse failed: ${e?.message}`);
          continue;
        }
      }
    }
    dlnaLog(`[Consolidate] Group[${gi}]: ${memberDevices.length} members total`);
    if (memberDevices.length === 1) {
      continue;
    }
    if (memberDevices.length < 2) {
      dlnaLog(`[Consolidate] Group[${gi}]: fewer than 2 members, skipping`);
      continue;
    }
    for (const m of memberDevices) {
      groupedIds.add(m.id);
    }
    const coordinator = deviceById.get(coordinatorId) ?? memberDevices.find((m) => m.id === coordinatorId);
    if (!coordinator) {
      dlnaLog(
        `[Consolidate] Group[${gi}]: coordinator ${coordinatorId} not resolvable, skipping`
      );
      continue;
    }
    const isStereoGroup = group.includes("ChannelMapSet=") && !group.includes("HTSatChanMapSet=");
    if (isStereoGroup) {
      const firstMemberMatch = group.match(/<ZoneGroupMember\b([^>]*)\/?>/);
      const pairName = firstMemberMatch ? getAttr(firstMemberMatch[1], "ZoneName") || coordinator.name : coordinator.name;
      dlnaLog(`[Consolidate] Group[${gi}]: stereo pair detected, name="${pairName}"`);
      for (const m of memberDevices) groupedIds.add(m.id);
      groupEntries.push({
        ...coordinator,
        isPair: true,
        name: `${pairName} (Stereo Pair)`
      });
      continue;
    }
    const sortedMembers = [coordinator, ...memberDevices.filter((m) => m.id !== coordinatorId)];
    dlnaLog(
      `[Consolidate] Group[${gi}]: creating group entry "${coordinator.name}" with ${sortedMembers.length} members`
    );
    groupEntries.push({
      ...coordinator,
      groupCoordinatorId: coordinatorId,
      groupMembers: sortedMembers,
      name: `Group (${sortedMembers.length})`
    });
  }
  dlnaLog(`[Consolidate] groupedIds: ${JSON.stringify([...groupedIds])}`);
  dlnaLog(`[Consolidate] groupEntries count: ${groupEntries.length}`);
  const remaining = devices.filter((d) => !groupedIds.has(d.id));
  dlnaLog(`[Consolidate] remaining solo devices: ${remaining.map((d) => d.name).join(", ")}`);
  return [...remaining, ...groupEntries];
}
async function enrichDevicesWithTopology(devices) {
  const sonosDevices = devices.filter((d) => d.id.toUpperCase().includes("RINCON"));
  if (sonosDevices.length === 0) return devices;
  dlnaLog(
    `[Discovery/Topology] Starting parallel topology scan for ${sonosDevices.length} Sonos device(s)`
  );
  const attemptDelays = [1e3, 2e3, 4e3, 6e3];
  for (let attempt = 0; attempt < attemptDelays.length; attempt++) {
    await new Promise((r) => setTimeout(r, attemptDelays[attempt]));
    dlnaLog(`[Discovery/Topology] Attempt ${attempt + 1}/${attemptDelays.length} (parallel)`);
    const allResults = await Promise.all(
      sonosDevices.map(
        (sonosDevice) => fetchTopologyForDevice(sonosDevice).then((raw) => {
          if (!raw) return null;
          const stateMatch = raw.match(
            /<ZoneGroupState>([\s\S]*?)<\/ZoneGroupState>/
          );
          if (!stateMatch) return null;
          return stateMatch[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
        }).catch(() => null)
      )
    );
    let bestResult = null;
    let bestScore = 0;
    let anyResponded = false;
    for (const rawSoap of allResults) {
      if (!rawSoap) continue;
      anyResponded = true;
      const consolidated = consolidateDiscoveredDevices(devices, rawSoap);
      const score = consolidated.filter((d) => d.groupMembers || d.isPair).length;
      if (score > bestScore) {
        bestScore = score;
        bestResult = consolidated;
      }
    }
    if (bestResult && bestScore > 0) {
      dlnaLog(
        `[Discovery/Topology] Result: ${bestResult.length} entries (groups/pairs found)`
      );
      return bestResult;
    }
    if (anyResponded) {
      dlnaLog(
        "[Discovery/Topology] Topology received but no groups/pairs found, returning flat list"
      );
      return devices;
    }
    dlnaLog(`[Discovery/Topology] Attempt ${attempt + 1}: no topology from any device`);
  }
  dlnaLog("[Discovery/Topology] All attempts exhausted, returning flat device list");
  return devices;
}
async function ensureEventServer() {
  if (eventServer) return;
  eventServer = http.createServer((req, res) => {
    const isFileServe = req.url?.startsWith("/serve-temp");
    if (isFileServe && (req.method === "GET" || req.method === "HEAD") && req.url != void 0) {
      try {
        const qs = new URLSearchParams(req.url.split("?")[1] ?? "");
        const filePath = qs.get("path");
        const resolvedPath = filePath ? path$1.resolve(filePath) : "";
        if (!resolvedPath || !servedTempFiles.has(resolvedPath)) {
          res.writeHead(403);
          return res.end();
        }
        const stat = require$$1.statSync(resolvedPath);
        const fileSize = stat.size;
        const range = req.headers.range;
        const isGrowing = resolvedPath === path$1.resolve(currentTranscodeFile) && currentFfmpegProcess !== null;
        if (req.method === "HEAD") {
          res.writeHead(200, {
            "Accept-Ranges": isGrowing ? "none" : "bytes",
            ...isGrowing ? {} : { "Content-Length": fileSize },
            "Content-Type": "audio/mpeg"
          });
          return res.end();
        }
        if (isGrowing) {
          res.writeHead(200, {
            "Accept-Ranges": "none",
            "Content-Type": "audio/mpeg"
          });
          void streamGrowingFile(resolvedPath, res);
        } else if (range) {
          const parts = range.replace(/bytes=/, "").split("-");
          const start = parseInt(parts[0], 10);
          const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
          const chunksize = end - start + 1;
          const file = require$$1.createReadStream(resolvedPath, { end, start });
          res.writeHead(206, {
            "Accept-Ranges": "bytes",
            "Content-Length": chunksize,
            "Content-Range": `bytes ${start}-${end}/${fileSize}`,
            "Content-Type": "audio/mpeg"
          });
          file.pipe(res);
        } else {
          res.writeHead(200, {
            "Accept-Ranges": "bytes",
            "Content-Length": fileSize,
            "Content-Type": "audio/mpeg"
          });
          require$$1.createReadStream(resolvedPath).pipe(res);
        }
      } catch (err) {
        dlnaLog("Static file serve error", err);
        if (!res.writableEnded) {
          res.writeHead(404);
          res.end();
        }
      }
      return;
    }
    if (req.method !== "NOTIFY") {
      res.writeHead(405);
      res.end();
      return;
    }
    let body = "";
    req.on("data", (chunk) => body += chunk.toString());
    req.on("end", () => {
      res.writeHead(200);
      res.end();
      if (req.url === "/topology") handleTopologyNotify(body);
      else handleEventNotify(body);
    });
    return;
  });
  await new Promise((resolve) => {
    eventServer.listen(0, "0.0.0.0", () => {
      const addr = eventServer.address();
      eventServerPort = typeof addr === "object" && addr ? addr.port : 0;
      dlnaLog(`Event callback server started on port ${eventServerPort}`);
      resolve();
    });
  });
}
function fetchTopologyForDevice(device) {
  return new Promise((resolve) => {
    try {
      const parsedUrl = new URL(device.controlUrl);
      const controlUrl = `http://${parsedUrl.hostname}:1400/ZoneGroupTopology/Control`;
      dlnaLog(`[Discovery/Topology] Requesting from ${device.name} at ${controlUrl}`);
      const body = `<?xml version="1.0" encoding="utf-8"?>
            <s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
                <s:Body>
                    <u:GetZoneGroupState xmlns:u="urn:schemas-upnp-org:service:ZoneGroupTopology:1"></u:GetZoneGroupState>
                </s:Body>
            </s:Envelope>`;
      const req = http.request(
        controlUrl,
        {
          headers: {
            Connection: "close",
            "Content-Length": Buffer.byteLength(body, "utf8"),
            "Content-Type": 'text/xml; charset="utf-8"',
            SOAPAction: '"urn:schemas-upnp-org:service:ZoneGroupTopology:1#GetZoneGroupState"'
          },
          method: "POST"
        },
        (res) => {
          dlnaLog(`[Discovery/Topology] HTTP ${res.statusCode} from ${device.name}`);
          let data = "";
          res.on("data", (chunk) => data += chunk);
          res.on("end", () => {
            dlnaLog(
              `[Discovery/Topology] Response ${data.length} bytes from ${device.name}`
            );
            if (data.includes("GetZoneGroupStateResponse")) {
              resolve(data);
            } else {
              dlnaLog(
                `[Discovery/Topology] Guard failed for ${device.name}: ${data.substring(0, 200).replace(/\s+/g, " ")}`
              );
              resolve("");
            }
          });
        }
      );
      req.on("error", (err) => {
        dlnaLog(`[Discovery/Topology] Error from ${device.name}: ${err.message}`);
        resolve("");
      });
      req.setTimeout(5e3, () => {
        dlnaLog(`[Discovery/Topology] Timeout for ${device.name}`);
        req.destroy();
        resolve("");
      });
      req.write(body);
      req.end();
    } catch (err) {
      dlnaLog(`[Discovery/Topology] Exception for ${device.name}: ${err?.message}`);
      resolve("");
    }
  });
}
function fetchXml(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => resolve(data));
    });
    req.on("error", () => resolve(""));
    req.setTimeout(3e3, () => {
      req.destroy();
      resolve("");
    });
  });
}
async function fullDisconnect() {
  stopPositionPolling();
  hasStartedPlaying = false;
  lastCommandedUri = "";
  lastQueuedNextUri = "";
  lastAutoAdvancedAt = 0;
  lastAutoAdvancedUri = "";
  lastKnownDuration = 0;
  nearEndStallCount = 0;
  isRadioMode = false;
  if (connectedDevice) {
    try {
      await stop(connectedDevice);
    } catch {
    }
    await stopEventSubscription(connectedDevice);
    await stopTopologySubscription(connectedDevice);
    dlnaLog(`Disconnected from ${connectedDevice.name}`);
  }
  connectedDevice = null;
  currentCoordinatorId = "";
  groupMembers = [];
  groupMemberVolumes = {};
  expectedGroupMemberCount = -1;
  topologyRefreshAttempt = 0;
  if (pendingTopologyRefreshTimeout) {
    clearTimeout(pendingTopologyRefreshTimeout);
    pendingTopologyRefreshTimeout = null;
  }
  if (topologyPollingInterval) {
    clearInterval(topologyPollingInterval);
    topologyPollingInterval = null;
  }
  sendGroupStateToRenderer();
  if (eventServer) {
    eventServer.close();
    eventServer = null;
    eventServerPort = 0;
  }
  cleanupTempFiles();
}
function getActiveProxyState(uri) {
  if (!uri) return null;
  if (uri.includes("/audio-proxy")) {
    try {
      const urlObj = new URL(uri);
      return {
        offset: parseFloat(urlObj.searchParams.get("offset") || "0"),
        speed: parseFloat(urlObj.searchParams.get("speed") || "1")
      };
    } catch {
      return null;
    }
  }
  const match = uri.match(/dlna-speed-[^-]+-s([0-9.]+)-p[01]\.mp3/);
  if (match) {
    return { offset: 0, speed: parseFloat(match[1]) };
  }
  return null;
}
function getAttr(attrString, name2) {
  const m = attrString.match(new RegExp(`\\b${name2}=["']([^"']*)["']`, "i"));
  return m ? m[1] : "";
}
function getEventUrl(device) {
  return device.controlUrl.replace(/\/Control$/, "/Event");
}
function handleEventNotify(body) {
  if (isRadioMode) return;
  const lastChangeMatch = body.match(/<LastChange>([\s\S]*?)<\/LastChange>/);
  if (!lastChangeMatch) return;
  const innerXml = lastChangeMatch[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&apos;/g, "'").replace(/&quot;/g, '"');
  const uriMatch = innerXml.match(/<AVTransportURI[^>]+\bval="([^"]*)"/);
  if (!uriMatch) return;
  const newUri = uriMatch[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&apos;/g, "'").replace(/&quot;/g, '"');
  if (!newUri || newUri === lastCommandedUri) {
    if (lastQueuedNextUri && newUri === lastQueuedNextUri && lastQueuedNextUri !== lastCommandedUri) {
      dlnaLog("Gapless transition detected (event)");
      lastCommandedUri = newUri;
      lastAutoAdvancedAt = Date.now();
      lastAutoAdvancedUri = newUri;
      positionOffsetSeconds = 0;
      lastQueuedNextUri = "";
      hasStartedPlaying = true;
      trackLoadedAt = Date.now();
      lastKnownPosition = 0;
      getMainWindow()?.webContents.send("renderer-dlna-track-ended", { gapless: true });
    }
    return;
  }
  if (!lastCommandedUri) return;
  if (lastQueuedNextUri && newUri === lastQueuedNextUri) {
    dlnaLog("Event: advanced to next track");
    lastCommandedUri = newUri;
    lastAutoAdvancedAt = Date.now();
    lastAutoAdvancedUri = newUri;
    positionOffsetSeconds = 0;
    lastQueuedNextUri = "";
    hasStartedPlaying = true;
    trackLoadedAt = Date.now();
    lastKnownPosition = 0;
    getMainWindow()?.webContents.send("renderer-dlna-track-ended", { gapless: true });
  } else {
    dlnaLog("Event: URI is now unknown");
  }
}
function handleTopologyNotify(xml) {
  try {
    const match = xml.match(/<ZoneGroupState>([\s\S]*?)<\/ZoneGroupState>/);
    if (!match) return;
    const decodedXml = match[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    if (!connectedDevice) return;
    if (connectedDevice.isPair) return;
    const myRinconId = getRinconId(connectedDevice);
    const zoneGroupRegex = /<ZoneGroup\b[^>]*>[\s\S]*?<\/ZoneGroup>/g;
    const zoneGroups = decodedXml.match(zoneGroupRegex);
    if (!zoneGroups) return;
    const newMembers = [];
    let newCoordinatorRincon = "";
    for (const group of zoneGroups) {
      if (!group.includes(myRinconId)) continue;
      const groupTagMatch = group.match(/^<ZoneGroup\b([^>]*)>/);
      if (groupTagMatch) {
        newCoordinatorRincon = getAttr(groupTagMatch[1], "Coordinator");
      }
      const memberTagRegex = /<ZoneGroupMember\b([^>]*)\/?>/g;
      let tagMatch;
      while ((tagMatch = memberTagRegex.exec(group)) !== null) {
        const attrs = tagMatch[1];
        const uuid = getAttr(attrs, "UUID");
        const location = getAttr(attrs, "Location");
        const zoneName = getAttr(attrs, "ZoneName");
        if (!uuid || !location) continue;
        const existingMember = groupMembers.find((m) => m.id === `uuid:${uuid}`);
        const finalName = existingMember ? existingMember.name : zoneName || uuid;
        try {
          const base = new URL(location);
          const baseUrl = `${base.protocol}//${base.hostname}:1400`;
          newMembers.push({
            controlUrl: `${baseUrl}/MediaRenderer/AVTransport/Control`,
            id: `uuid:${uuid}`,
            location,
            name: finalName,
            renderingControlUrl: `${baseUrl}/MediaRenderer/RenderingControl/Control`
          });
          if (!existingMember) {
            fetchXml(location).then((descXml) => {
              const modelMatch = descXml.match(/<modelName>(.*?)<\/modelName>/);
              if (modelMatch && modelMatch[1]) {
                const formattedName = `${zoneName} (${modelMatch[1]})`;
                const idx = groupMembers.findIndex(
                  (m) => m.id === `uuid:${uuid}`
                );
                if (idx !== -1 && groupMembers[idx].name !== formattedName) {
                  groupMembers[idx].name = formattedName;
                  sendGroupStateToRenderer();
                }
              }
            }).catch(() => {
            });
          }
        } catch {
        }
      }
      break;
    }
    const incomingSize = Math.max(newMembers.length, 1);
    if (expectedGroupMemberCount >= 0 && incomingSize !== expectedGroupMemberCount) {
      if (topologyRefreshAttempt < 10) {
        scheduleTopologyVerification();
      } else {
        expectedGroupMemberCount = -1;
        topologyRefreshAttempt = 0;
      }
      return;
    }
    if (expectedGroupMemberCount >= 0 && incomingSize === expectedGroupMemberCount) {
      expectedGroupMemberCount = -1;
      topologyRefreshAttempt = 0;
      if (pendingTopologyRefreshTimeout) {
        clearTimeout(pendingTopologyRefreshTimeout);
        pendingTopologyRefreshTimeout = null;
      }
    }
    let newCoordinatorId = newCoordinatorRincon ? `uuid:${newCoordinatorRincon}` : "";
    if (newMembers.length <= 1 && connectedDevice) {
      const solo = newMembers.length === 1 ? newMembers[0] : connectedDevice;
      newCoordinatorId = connectedDevice.id;
      const hasTopologyChanged2 = groupMembers.length !== 1 || groupMembers[0]?.id !== solo.id || currentCoordinatorId !== newCoordinatorId;
      if (hasTopologyChanged2) {
        groupMembers = [solo];
        currentCoordinatorId = newCoordinatorId;
        dlnaLog(`Topology Change Detected: Group size is now 1 (solo)`);
        sendGroupStateToRenderer();
      }
      return;
    }
    const hasTopologyChanged = newMembers.length !== groupMembers.length || newCoordinatorId !== currentCoordinatorId || newMembers.some((m, i) => m.id !== groupMembers[i]?.id);
    if (hasTopologyChanged) {
      groupMembers = newMembers;
      currentCoordinatorId = newCoordinatorId;
      dlnaLog(`Topology Change Detected: Group size is now ${groupMembers.length}`);
      sendGroupStateToRenderer();
    }
  } catch (error) {
    dlnaLog("Topology parse error", error);
  }
}
async function passiveDisconnect() {
  stopPositionPolling();
  hasStartedPlaying = false;
  lastCommandedUri = "";
  lastQueuedNextUri = "";
  lastAutoAdvancedAt = 0;
  lastAutoAdvancedUri = "";
  lastKnownDuration = 0;
  nearEndStallCount = 0;
  isRadioMode = false;
  if (connectedDevice) {
    await stopEventSubscription(connectedDevice);
    await stopTopologySubscription(connectedDevice);
    dlnaLog(`Passive disconnect from ${connectedDevice.name} (speaker keeps playing)`);
  }
  connectedDevice = null;
  currentCoordinatorId = "";
  groupMembers = [];
  groupMemberVolumes = {};
  expectedGroupMemberCount = -1;
  topologyRefreshAttempt = 0;
  if (pendingTopologyRefreshTimeout) {
    clearTimeout(pendingTopologyRefreshTimeout);
    pendingTopologyRefreshTimeout = null;
  }
  if (topologyPollingInterval) {
    clearInterval(topologyPollingInterval);
    topologyPollingInterval = null;
  }
  sendGroupStateToRenderer();
  if (eventServer) {
    eventServer.close();
    eventServer = null;
    eventServerPort = 0;
  }
  cleanupTempFiles();
}
function refreshTopology() {
  if (!connectedDevice) return;
  try {
    const parsedUrl = new URL(connectedDevice.controlUrl);
    const controlUrl = `http://${parsedUrl.hostname}:1400/ZoneGroupTopology/Control`;
    const body = `<?xml version="1.0" encoding="utf-8"?>
            <s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
                <s:Body>
                    <u:GetZoneGroupState xmlns:u="urn:schemas-upnp-org:service:ZoneGroupTopology:1"></u:GetZoneGroupState>
                </s:Body>
            </s:Envelope>`;
    const req = http.request(
      controlUrl,
      {
        headers: {
          Connection: "close",
          "Content-Length": Buffer.byteLength(body, "utf8"),
          "Content-Type": 'text/xml; charset="utf-8"',
          SOAPAction: '"urn:schemas-upnp-org:service:ZoneGroupTopology:1#GetZoneGroupState"'
        },
        method: "POST"
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => data += chunk);
        res.on("end", () => {
          if (data.includes("GetZoneGroupStateResponse")) {
            handleTopologyNotify(data);
          }
        });
      }
    );
    req.on("error", () => {
    });
    req.write(body);
    req.end();
  } catch {
  }
}
async function renewEventSubscription(device) {
  if (!subscriptionSid) return;
  try {
    const parsedUrl = new URL(getEventUrl(device));
    await new Promise((resolve, reject) => {
      const req = http.request(
        {
          headers: { SID: subscriptionSid, TIMEOUT: "Second-1800" },
          hostname: parsedUrl.hostname,
          method: "SUBSCRIBE",
          path: parsedUrl.pathname,
          port: parsedUrl.port || "1400"
        },
        (res) => {
          res.resume();
          resolve();
        }
      );
      req.on("error", reject);
      req.setTimeout(5e3, () => req.destroy(new Error("Renewal timed out")));
      req.end();
    });
    dlnaLog("Renewed AVTransport event subscription");
    subscriptionRenewalTimeout = setTimeout(
      () => renewEventSubscription(device),
      25 * 60 * 1e3
    );
  } catch (err) {
    dlnaLog("Failed to renew event subscription", err);
  }
}
async function renewTopologySubscription(device) {
  if (!topologySubscriptionSid) return;
  try {
    const parsedUrl = new URL(getTopologyEventUrl(device));
    await new Promise((resolve, reject) => {
      const req = http.request(
        {
          headers: { SID: topologySubscriptionSid, TIMEOUT: "Second-1800" },
          hostname: parsedUrl.hostname,
          method: "SUBSCRIBE",
          path: parsedUrl.pathname,
          port: parsedUrl.port || "1400"
        },
        (res) => {
          res.resume();
          resolve();
        }
      );
      req.on("error", reject);
      req.setTimeout(5e3, () => req.destroy(new Error("Topology renewal timed out")));
      req.end();
    });
    dlnaLog("Renewed ZoneGroupTopology subscription");
    topologyRenewalTimeout = setTimeout(
      () => renewTopologySubscription(device),
      25 * 60 * 1e3
    );
  } catch (err) {
    dlnaLog("Failed to renew topology subscription", err);
  }
}
function scheduleTopologyVerification() {
  if (pendingTopologyRefreshTimeout) clearTimeout(pendingTopologyRefreshTimeout);
  const delay = Math.min(5e3 * Math.pow(1.5, topologyRefreshAttempt), 3e4);
  pendingTopologyRefreshTimeout = setTimeout(() => {
    pendingTopologyRefreshTimeout = null;
    topologyRefreshAttempt++;
    refreshTopology();
  }, delay);
}
function sendGroupStateToRenderer() {
  const state = groupMembers.map((m) => ({
    device: m,
    isCoordinator: m.id === currentCoordinatorId || !currentCoordinatorId && m.id === connectedDevice?.id,
    volume: groupMemberVolumes[m.id] ?? 50
  }));
  getMainWindow()?.webContents.send("renderer-dlna-group-state", state);
}
async function startEventSubscription(device) {
  const lanIp = getLanIp();
  if (!lanIp) {
    dlnaLog("Cannot subscribe to events: no LAN IP found");
    return;
  }
  await ensureEventServer();
  const callbackUrl = `http://${lanIp}:${eventServerPort}/notify`;
  try {
    const parsedUrl = new URL(getEventUrl(device));
    const sid = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          headers: {
            CALLBACK: `<${callbackUrl}>`,
            NT: "upnp:event",
            TIMEOUT: "Second-1800"
          },
          hostname: parsedUrl.hostname,
          method: "SUBSCRIBE",
          path: parsedUrl.pathname,
          port: parsedUrl.port || "1400"
        },
        (res) => {
          const sid2 = res.headers["sid"];
          res.resume();
          if (sid2) resolve(sid2);
          else reject(new Error("No SID"));
        }
      );
      req.on("error", reject);
      req.setTimeout(5e3, () => req.destroy(new Error("SUBSCRIBE timed out")));
      req.end();
    });
    subscriptionSid = sid;
    dlnaLog(`Subscribed to AVTransport events (SID: ${sid})`);
    subscriptionRenewalTimeout = setTimeout(
      () => renewEventSubscription(device),
      25 * 60 * 1e3
    );
  } catch (err) {
    dlnaLog("Failed to subscribe to AVTransport events", err);
  }
}
function startPositionPolling() {
  stopPositionPolling();
  positionPollingInterval = setInterval(async () => {
    if (!connectedDevice) return;
    if (Date.now() - trackLoadedAt < 50) return;
    if (pollInFlight) return;
    pollInFlight = true;
    const issuedAt = Date.now();
    try {
      const [posInfo, rawTransportState] = await Promise.all([
        getPositionInfo(connectedDevice),
        getTransportInfo(connectedDevice)
      ]);
      const transportState = rawTransportState === "NO_MEDIA_PRESENT" ? "STOPPED" : rawTransportState;
      if (positionOffsetSeconds > 0 && posInfo.position >= 0) {
        posInfo.position += positionOffsetSeconds;
      }
      if (lastAppSeekAt > issuedAt || lastStopCommandAt > issuedAt || lastPlayCommandAt > issuedAt || lastPauseCommandAt > issuedAt || trackLoadedAt > issuedAt) {
        return;
      }
      let realPosition = posInfo.position;
      const proxyState = getActiveProxyState(lastCommandedUri);
      if (proxyState) {
        realPosition = posInfo.position * proxyState.speed;
      }
      getMainWindow()?.webContents.send("renderer-dlna-current-time", realPosition);
      if (posInfo.duration > 0) {
        getMainWindow()?.webContents.send("renderer-dlna-duration", posInfo.duration);
      }
      if (transportState === "PLAYING" || transportState === "TRANSITIONING")
        hasStartedPlaying = true;
      const previousPosition = lastKnownPosition;
      lastKnownPosition = posInfo.position;
      const uriReportedByDevice = !!posInfo.trackUri && posInfo.trackUri !== "NOT_IMPLEMENTED";
      const recentAppSeek = Date.now() - lastAppSeekAt < 3e3;
      if (!isRadioMode) {
        const isSameUriLoop = lastQueuedNextUri === lastCommandedUri && lastQueuedNextUri !== "";
        if (posInfo.trackUri === lastCommandedUri) {
          lastLoadedFromUri = "";
        }
        if (hasStartedPlaying && uriReportedByDevice && posInfo.trackUri !== lastCommandedUri && posInfo.trackUri !== lastLoadedFromUri && lastQueuedNextUri && posInfo.trackUri === lastQueuedNextUri) {
          dlnaLog(`Polling: advanced to next track`);
          lastCommandedUri = posInfo.trackUri;
          lastAutoAdvancedAt = Date.now();
          lastAutoAdvancedUri = posInfo.trackUri;
          positionOffsetSeconds = 0;
          lastQueuedNextUri = "";
          trackLoadedAt = Date.now();
          lastKnownPosition = 0;
          getMainWindow()?.webContents.send("renderer-dlna-track-ended", {
            gapless: true
          });
        } else if (hasStartedPlaying && isSameUriLoop && uriReportedByDevice && posInfo.trackUri === lastCommandedUri && previousPosition > 1 && posInfo.position < 2 && posInfo.position < previousPosition - 2 && !recentAppSeek) {
          dlnaLog(`Polling: looped same track (gapless 1-loop)`);
          lastAutoAdvancedAt = Date.now();
          lastAutoAdvancedUri = posInfo.trackUri;
          trackLoadedAt = Date.now();
          lastKnownPosition = 0;
          pendingPrevTrack = false;
          getMainWindow()?.webContents.send("renderer-dlna-track-ended", {
            gapless: true
          });
        }
        const isGracePeriod = Date.now() - trackLoadedAt < 4e3;
        if (pendingPrevTrack) {
          pendingPrevTrack = false;
          if (!isGracePeriod && transportState !== "STOPPED") {
            dlnaLog(`Position-based prev confirmed`);
            trackLoadedAt = Date.now();
            lastKnownPosition = 0;
            getMainWindow()?.webContents.send("renderer-dlna-prev-track");
          }
        }
        if (!isGracePeriod && !pendingPrevTrack && hasStartedPlaying && transportState !== "STOPPED" && uriReportedByDevice && posInfo.trackUri === lastCommandedUri && previousPosition > 1 && posInfo.position < 2 && posInfo.position < previousPosition - 2 && !recentAppSeek) {
          dlnaLog(
            `Position-based prev pending: ${previousPosition}s -> ${posInfo.position}s`
          );
          pendingPrevTrack = true;
        }
        const recentClearNext = Date.now() - lastClearNextAt < 3e3;
        let justFiredTrackEnded = false;
        if (posInfo.duration > 0) lastKnownDuration = posInfo.duration;
        if (hasStartedPlaying && lastKnownDuration > 0 && posInfo.position > 0 && posInfo.position >= lastKnownDuration - 2 && Math.abs(posInfo.position - previousPosition) < 0.5 && !recentAppSeek) {
          nearEndStallCount += 1;
          if (nearEndStallCount >= 3) {
            dlnaLog(
              `Stuck-at-end detected (${posInfo.position}/${lastKnownDuration}s), advancing`
            );
            nearEndStallCount = 0;
            hasStartedPlaying = false;
            lastKnownDuration = 0;
            trackLoadedAt = Date.now();
            getMainWindow()?.webContents.send("renderer-dlna-track-ended", {
              gapless: false
            });
          }
        } else {
          nearEndStallCount = 0;
        }
        if (hasStartedPlaying && transportState === "STOPPED" && !isPausedIntentionally && !recentClearNext) {
          const isResumeFailure = previousPosition < 15 || Date.now() - trackLoadedAt < 12e3 && previousPosition < 30;
          if (isResumeFailure) {
            resumeKickCount++;
            if (resumeKickCount <= 4) {
              dlnaLog(
                `Stream dropped unexpectedly (resume failure). Kicking device... (${resumeKickCount}/4)`
              );
              trackLoadedAt = Date.now();
              lastPlayCommandAt = Date.now();
              play(connectedDevice).catch(() => {
              });
            } else {
              dlnaLog("Stream failed to resume after 4 attempts, giving up");
              hasStartedPlaying = false;
              isPausedIntentionally = true;
              getMainWindow()?.webContents.send("renderer-dlna-toast", {
                message: "DLNA stream failed to resume. Please try playing again.",
                type: "error"
              });
            }
          } else {
            pendingPrevTrack = false;
            dlnaLog("Track ended (stopped), advancing queue");
            hasStartedPlaying = false;
            lastKnownPosition = 0;
            justFiredTrackEnded = true;
            lastFinishedUri = lastCommandedUri;
            lastCommandedUri = "";
            getMainWindow()?.webContents.send("renderer-dlna-track-ended", {
              gapless: false
            });
          }
        }
        if (!hasStartedPlaying && !justFiredTrackEnded && transportState === "STOPPED" && !isPausedIntentionally && lastCommandedUri) {
          const isStuck = !hasStartedPlaying && trackLoadedAt > 0 && Date.now() - trackLoadedAt > 5e3;
          if (isStuck && lastCommandedUri && lastCommandedUri !== lastFinishedUri) {
            if (lastKnownTransportState !== "TRANSITIONING") {
              dlnaLog("Stream startup slow/stuck in STOPPED. Kicking device...");
              play(connectedDevice).catch(() => {
              });
              trackLoadedAt = Date.now();
            }
          }
        }
      } else if (hasStartedPlaying && transportState === "STOPPED") {
        hasStartedPlaying = false;
        dlnaLog("Radio stream stopped on device");
      }
      if (transportState !== lastKnownTransportState && transportState !== "TRANSITIONING") {
        lastKnownTransportState = transportState;
        const recentPauseOrPlay = Date.now() - lastPauseCommandAt < 2e3 || Date.now() - lastPlayCommandAt < 2e3;
        const newTrackSentSincePause = lastPlayUrlSentAt > lastPauseCommandAt;
        if (!recentPauseOrPlay || transportState === "PLAYING" && newTrackSentSincePause) {
          getMainWindow()?.webContents.send(
            "renderer-dlna-transport-state",
            transportState
          );
        }
      }
      try {
        const deviceVolume = await getVolume(connectedDevice);
        if (deviceVolume === lastKnownDeviceVolume) {
          pendingDeviceVolume = -1;
          pendingDeviceVolumePolls = 0;
          throw new Error("volume unchanged");
        }
        if (deviceVolume !== pendingDeviceVolume) {
          pendingDeviceVolume = deviceVolume;
          pendingDeviceVolumePolls = 1;
          throw new Error("volume unstable");
        }
        pendingDeviceVolumePolls += 1;
        const stablePollsNeeded = deviceVolume === 0 ? DEVICE_VOLUME_ZERO_STABLE_POLLS : DEVICE_VOLUME_STABLE_POLLS;
        if (pendingDeviceVolumePolls < stablePollsNeeded) {
          throw new Error("volume unstable");
        }
        if (lastAppVolume >= 0 && deviceVolume !== lastAppVolume) {
          if (Date.now() - lastAppVolumeAt < DEVICE_VOLUME_SETTLE_MS) {
            throw new Error("volume not settled");
          }
          deviceVolumeMismatches += 1;
          if (deviceVolumeMismatches >= DEVICE_VOLUME_MISMATCH_LIMIT) {
            if (!deviceVolumeUntrusted) {
              dlnaLog(
                `Device reports volume ${deviceVolume} after app set ${lastAppVolume}; ignoring its volume reports`
              );
            }
            deviceVolumeUntrusted = true;
            throw new Error("volume untrusted");
          }
          if (deviceVolume === 0 && lastAppVolume > 0) {
            throw new Error("volume zero contradicts app");
          }
        } else if (lastAppVolume >= 0) {
          deviceVolumeMismatches = 0;
          deviceVolumeUntrusted = false;
        }
        if (deviceVolumeUntrusted) {
          throw new Error("volume untrusted");
        }
        if (deviceVolume !== lastKnownDeviceVolume) {
          lastKnownDeviceVolume = deviceVolume;
          if (groupMembers.length > 0) {
            groupMemberVolumes[connectedDevice.id] = deviceVolume;
            getMainWindow()?.webContents.send("renderer-dlna-group-member-volume", {
              deviceId: connectedDevice.id,
              volume: deviceVolume
            });
          }
          getMainWindow()?.webContents.send("renderer-dlna-volume", deviceVolume);
        }
      } catch {
      }
      if (groupMembers.length > 1) {
        for (const member of groupMembers) {
          if (member.id === connectedDevice.id) continue;
          try {
            const vol = await getVolume(member);
            if (vol !== groupMemberVolumes[member.id]) {
              groupMemberVolumes[member.id] = vol;
              getMainWindow()?.webContents.send("renderer-dlna-group-member-volume", {
                deviceId: member.id,
                volume: vol
              });
            }
          } catch {
          }
        }
      }
    } catch {
    } finally {
      pollInFlight = false;
    }
  }, 500);
}
function startTopologyPolling() {
  if (topologyPollingInterval) clearInterval(topologyPollingInterval);
  topologyPollingInterval = setInterval(refreshTopology, 4e3);
}
async function startTopologySubscription(device) {
  const lanIp = getLanIp();
  if (!lanIp) return;
  await ensureEventServer();
  const callbackUrl = `http://${lanIp}:${eventServerPort}/topology`;
  try {
    const parsedUrl = new URL(getTopologyEventUrl(device));
    const sid = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          headers: {
            CALLBACK: `<${callbackUrl}>`,
            NT: "upnp:event",
            TIMEOUT: "Second-1800"
          },
          hostname: parsedUrl.hostname,
          method: "SUBSCRIBE",
          path: parsedUrl.pathname,
          port: parsedUrl.port || "1400"
        },
        (res) => {
          const sid2 = res.headers["sid"];
          res.resume();
          if (sid2) resolve(sid2);
          else reject(new Error("No SID"));
        }
      );
      req.on("error", reject);
      req.setTimeout(5e3, () => req.destroy(new Error("Topology SUBSCRIBE timed out")));
      req.end();
    });
    topologySubscriptionSid = sid;
    dlnaLog(`Subscribed to ZoneGroupTopology events (SID: ${sid})`);
    topologyRenewalTimeout = setTimeout(
      () => renewTopologySubscription(device),
      25 * 60 * 1e3
    );
  } catch (err) {
    dlnaLog("Failed to subscribe to ZoneGroupTopology events", err);
  }
}
async function stopEventSubscription(device) {
  if (subscriptionRenewalTimeout) {
    clearTimeout(subscriptionRenewalTimeout);
    subscriptionRenewalTimeout = null;
  }
  if (!subscriptionSid) return;
  try {
    const parsedUrl = new URL(getEventUrl(device));
    await new Promise((resolve) => {
      const req = http.request(
        {
          headers: { SID: subscriptionSid },
          hostname: parsedUrl.hostname,
          method: "UNSUBSCRIBE",
          path: parsedUrl.pathname,
          port: parsedUrl.port || "1400"
        },
        (res) => {
          res.resume();
          resolve();
        }
      );
      req.on("error", () => resolve());
      req.setTimeout(3e3, () => {
        req.destroy();
        resolve();
      });
      req.end();
    });
    dlnaLog("Unsubscribed from AVTransport events");
  } catch {
  }
  subscriptionSid = null;
}
function stopPositionPolling() {
  if (positionPollingInterval) {
    clearInterval(positionPollingInterval);
    positionPollingInterval = null;
  }
}
async function stopTopologySubscription(device) {
  if (topologyRenewalTimeout) {
    clearTimeout(topologyRenewalTimeout);
    topologyRenewalTimeout = null;
  }
  if (!topologySubscriptionSid) return;
  try {
    const parsedUrl = new URL(getTopologyEventUrl(device));
    await new Promise((resolve) => {
      const req = http.request(
        {
          headers: { SID: topologySubscriptionSid },
          hostname: parsedUrl.hostname,
          method: "UNSUBSCRIBE",
          path: parsedUrl.pathname,
          port: parsedUrl.port || "1400"
        },
        (res) => {
          res.resume();
          resolve();
        }
      );
      req.on("error", () => resolve());
      req.setTimeout(3e3, () => {
        req.destroy();
        resolve();
      });
      req.end();
    });
    dlnaLog("Unsubscribed from ZoneGroupTopology events");
  } catch (error) {
    log.error("[DLNA] Failed to unsubscribe from ZoneGroupTopology events", error);
  }
  topologySubscriptionSid = null;
}
async function streamGrowingFile(filePath, res) {
  let offset = 0;
  while (!res.destroyed) {
    try {
      const size = require$$1.statSync(filePath).size;
      if (size > offset) {
        await new Promise((resolve) => {
          const stream = require$$1.createReadStream(filePath, { end: size - 1, start: offset });
          stream.on("end", resolve);
          stream.on("error", () => resolve());
          stream.pipe(res, { end: false });
        });
        offset = size;
        continue;
      }
    } catch {
      break;
    }
    const isGrowing = path$1.resolve(currentTranscodeFile) === filePath && currentFfmpegProcess !== null;
    if (!isGrowing) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!res.destroyed) res.end();
}
async function waitForTransportState(device, states, maxWaitMs) {
  const interval = 150;
  const attempts = Math.ceil(maxWaitMs / interval);
  for (let i = 0; i < attempts; i++) {
    await new Promise((r) => setTimeout(r, interval));
    try {
      const state = await getTransportInfo(device);
      if (states.includes(state)) return;
    } catch (error) {
      log.error("[DLNA] Failed to get transport state while waiting", error);
    }
  }
}
require$$0.ipcMain.handle("dlna-discover", async () => {
  try {
    dlnaLog("Discovering devices...");
    const result = await discoverDevices(5e3);
    if (result === null) {
      dlnaLog("Discovery aborted, Node not found");
      getMainWindow()?.webContents.send("renderer-dlna-toast", {
        message: "DLNA discovery on macOS requires Node to be installed and added to PATH.",
        type: "error"
      });
      return [];
    }
    dlnaLog(`Found ${result.length} device(s)`);
    const finalDevices = await enrichDevicesWithTopology(result);
    return finalDevices;
  } catch (err) {
    dlnaLog("Discovery failed", err);
    return [];
  }
});
require$$0.ipcMain.handle("dlna-connect", async (_event, device) => {
  try {
    if (connectedDevice) await fullDisconnect();
    const actualDevice = device.groupMembers?.find((m) => m.id === device.id) || device;
    connectedDevice = actualDevice;
    currentCoordinatorId = actualDevice.id;
    groupMembers = device.groupMembers ? [...device.groupMembers] : [actualDevice];
    groupMemberVolumes = {};
    lastKnownPosition = 0;
    hasStartedPlaying = false;
    trackLoadedAt = Date.now();
    lastKnownTransportState = "";
    positionOffsetSeconds = 0;
    lastKnownDeviceVolume = -1;
    lastAppVolume = -1;
    lastAppVolumeAt = 0;
    deviceVolumeMismatches = 0;
    deviceVolumeUntrusted = false;
    pendingDeviceVolume = -1;
    pendingDeviceVolumePolls = 0;
    lastCommandedUri = "";
    lastQueuedNextUri = "";
    startPositionPolling();
    startTopologyPolling();
    refreshTopology();
    if (process.platform !== "darwin") {
      await startEventSubscription(device);
      await startTopologySubscription(device);
    }
    dlnaLog(`Connected to ${device.name}`);
    let deviceVolume = 50;
    try {
      deviceVolume = await getVolume(device);
      lastKnownDeviceVolume = deviceVolume;
      groupMemberVolumes[device.id] = deviceVolume;
      dlnaLog(`Device volume: ${deviceVolume}`);
    } catch {
    }
    let currentUri = "";
    let nextUri = "";
    let currentPosition = 0;
    let currentDuration = 0;
    let currentTransportState = "STOPPED";
    try {
      const [posInfo, tState, mediaInfo] = await Promise.all([
        getPositionInfo(device),
        getTransportInfo(device),
        getMediaInfo(device).catch(() => ({ currentUri: "", nextUri: "" }))
      ]);
      currentTransportState = tState;
      lastKnownTransportState = currentTransportState || "STOPPED";
      const isActive = tState === "PLAYING" || tState === "PAUSED_PLAYBACK" || tState === "TRANSITIONING";
      if (isActive && posInfo.trackUri && posInfo.trackUri !== "NOT_IMPLEMENTED") {
        currentUri = posInfo.trackUri;
        currentPosition = posInfo.position;
        currentDuration = posInfo.duration;
        lastCommandedUri = currentUri;
        positionOffsetSeconds = 0;
        nextUri = mediaInfo.nextUri || "";
        if (nextUri) lastQueuedNextUri = nextUri;
        dlnaLog(`Device already playing: ${currentUri} at ${currentPosition}s (${tState})`);
      }
    } catch {
    }
    sendGroupStateToRenderer();
    if (currentUri && currentTransportState !== "STOPPED") {
      getMainWindow()?.webContents.send("renderer-dlna-connect-playback", {
        duration: currentDuration,
        nextUri,
        position: currentPosition,
        transportState: currentTransportState,
        uri: currentUri
      });
    }
    return {
      currentDuration,
      currentPosition,
      currentTransportState,
      currentUri,
      nextUri,
      success: true,
      volume: deviceVolume
    };
  } catch (err) {
    dlnaLog(`Failed to connect to ${device.name}`, err);
    return { success: false, volume: 50 };
  }
});
require$$0.ipcMain.handle("dlna-disconnect", async () => {
  try {
    await fullDisconnect();
    return true;
  } catch (err) {
    dlnaLog("Failed to disconnect", err);
    connectedDevice = null;
    groupMembers = [];
    groupMemberVolumes = {};
    isRadioMode = false;
    stopPositionPolling();
    return false;
  }
});
require$$0.ipcMain.handle("dlna-disconnect-passive", async () => {
  try {
    await passiveDisconnect();
    return true;
  } catch (err) {
    dlnaLog("Failed to passive-disconnect", err);
    connectedDevice = null;
    groupMembers = [];
    groupMemberVolumes = {};
    isRadioMode = false;
    stopPositionPolling();
    return false;
  }
});
require$$0.ipcMain.handle("dlna-group-add-member", async (_event, device) => {
  if (!connectedDevice) return { success: false };
  if (groupMembers.some((m) => m.id === device.id)) {
    dlnaLog(`${device.name} is already in the group`);
    return { success: true };
  }
  try {
    await joinGroup(device, connectedDevice);
    groupMembers.push(device);
    expectedGroupMemberCount = groupMembers.length;
    topologyRefreshAttempt = 0;
    scheduleTopologyVerification();
    try {
      groupMemberVolumes[device.id] = await getVolume(device);
    } catch {
      groupMemberVolumes[device.id] = 50;
    }
    dlnaLog(`Added ${device.name} to group`);
    sendGroupStateToRenderer();
    return { success: true };
  } catch (err) {
    dlnaLog(`Failed to add ${device.name} to group`, err);
    return { success: false };
  }
});
require$$0.ipcMain.handle("dlna-group-remove-member", async (_event, deviceId) => {
  if (!connectedDevice || deviceId === connectedDevice.id) return { success: false };
  const device = groupMembers.find((m) => m.id === deviceId);
  if (!device) return { success: false };
  try {
    try {
      await stop(device);
    } catch {
    }
    await becomeCoordinatorOfStandaloneGroup(device);
    groupMembers = groupMembers.filter((m) => m.id !== deviceId);
    expectedGroupMemberCount = groupMembers.length;
    topologyRefreshAttempt = 0;
    scheduleTopologyVerification();
    if (groupMembers.length === 1 && connectedDevice) {
      currentCoordinatorId = connectedDevice.id;
    }
    delete groupMemberVolumes[deviceId];
    dlnaLog(`Removed ${device.name} from group`);
    sendGroupStateToRenderer();
    return { success: true };
  } catch (err) {
    dlnaLog(`Failed to remove ${device.name} from group`, err);
    return { success: false };
  }
});
require$$0.ipcMain.on(
  "dlna-group-member-volume",
  async (_event, payload) => {
    const device = groupMembers.find((m) => m.id === payload.deviceId);
    if (!device) return;
    try {
      await setVolume(device, payload.volume);
      groupMemberVolumes[payload.deviceId] = payload.volume;
    } catch (err) {
      dlnaLog(`Failed to set volume on ${device.name}`, err);
    }
  }
);
require$$0.ipcMain.on(
  "dlna-group-member-mute",
  async (_event, payload) => {
    const device = groupMembers.find((m) => m.id === payload.deviceId);
    if (!device) return;
    try {
      await setMute(device, payload.muted);
    } catch (err) {
      dlnaLog(`Failed to set mute on ${device.name}`, err);
    }
  }
);
require$$0.ipcMain.handle("dlna-group-get-state", async () => {
  if (!connectedDevice || groupMembers.length === 0) return [];
  return groupMembers.map((m) => ({
    device: m,
    isCoordinator: m.id === currentCoordinatorId || !currentCoordinatorId && m.id === connectedDevice?.id,
    volume: groupMemberVolumes[m.id] ?? 50
  }));
});
require$$0.ipcMain.on("dlna-set-radio-mode", (_event, enabled) => {
  isRadioMode = enabled;
  dlnaLog(`Radio mode ${enabled ? "enabled" : "disabled"}`);
  if (enabled) {
    pendingPrevTrack = false;
    hasStartedPlaying = false;
    lastKnownPosition = 0;
    lastCommandedUri = "";
    lastQueuedNextUri = "";
  }
});
require$$0.ipcMain.on(
  "dlna-play-url",
  async (_event, data) => {
    if (!connectedDevice) return;
    const device = connectedDevice;
    playInFlight = true;
    try {
      hasStartedPlaying = false;
      lastKnownPosition = 0;
      resumeKickCount = 0;
      isPausedIntentionally = data.metadata.autoPlay === false;
      lastAppSeekAt = Date.now();
      lastKnownDuration = 0;
      nearEndStallCount = 0;
      const lanUrl = rewriteUrlForLan(data.url);
      lastPlayCommandAt = Date.now();
      if (lanUrl === lastCommandedUri && !data.seekTo && !isChunkedTranscodeUri(lanUrl)) {
        if (lanUrl === lastAutoAdvancedUri && Date.now() - lastAutoAdvancedAt < 2e3) {
          return;
        }
        dlnaLog(
          `dlna-play-url: URI already loaded (${data.metadata.title}), seeking to 0 and playing`
        );
        lastQueuedNextUri = "";
        if (data.metadata.autoPlay !== false) {
          try {
            await seek(device, 0);
          } catch {
          }
          await play(device).catch((err) => dlnaLog("Play (skip-reload) failed", err));
        }
        return;
      }
      trackLoadedAt = Date.now();
      lastPlayUrlSentAt = Date.now();
      lastLoadedFromUri = lastCommandedUri;
      lastCommandedUri = lanUrl;
      positionOffsetSeconds = data.positionOffset ?? 0;
      lastQueuedNextUri = "";
      const lanArtUrl = data.metadata.albumArtUrl ? rewriteUrlForLan(data.metadata.albumArtUrl) : void 0;
      const metadata = { ...data.metadata, albumArtUrl: lanArtUrl };
      const shouldMuteTrick = data.seekTo !== void 0 && data.seekTo > 0;
      if (shouldMuteTrick) {
        try {
          await setMute(device, true);
          await Promise.all(groupMembers.map((m) => setMute(m, true).catch(() => {
          })));
        } catch {
        }
        if (lastLoadedFromUri) {
          lastStopCommandAt = Date.now();
          await stop(device).catch(() => {
          });
        }
      }
      await setAVTransportURI(device, lanUrl, metadata);
      await new Promise((r) => setTimeout(r, 1e3));
      if (data.metadata.autoPlay !== false) {
        await waitForNextUriIdle();
        lastPlayCommandAt = Date.now();
        await play(device).catch((err) => dlnaLog("Initial play failed", err));
        dlnaLog(`Playing: ${data.metadata.title}`);
        if (shouldMuteTrick) {
          await waitForTransportState(device, ["PLAYING"], 4e3);
          await new Promise((r) => setTimeout(r, 1200));
          let targetSeek = data.seekTo;
          const proxyState = getActiveProxyState(lanUrl);
          if (proxyState) {
            targetSeek = targetSeek / proxyState.speed;
          }
          for (let i = 0; i < 3; i++) {
            try {
              await seek(device, targetSeek);
              break;
            } catch (err) {
              if (err?.message?.includes("701") || err?.message?.includes("500")) {
                dlnaLog(`Seek failed (701), retrying... (${i + 1}/3)`);
                await new Promise((r) => setTimeout(r, 1e3));
              } else {
                break;
              }
            }
          }
          await setMute(device, !!data.isMuted).catch(() => {
          });
          await Promise.all(
            groupMembers.map((m) => setMute(m, !!data.isMuted).catch(() => {
            }))
          );
        }
      } else {
        dlnaLog(`Queued (Paused): ${data.metadata.title}`);
        if (shouldMuteTrick) {
          await waitForNextUriIdle();
          lastPlayCommandAt = Date.now();
          await play(device).catch(() => {
          });
          await waitForTransportState(device, ["PLAYING"], 4e3);
          await new Promise((r) => setTimeout(r, 1200));
          let targetSeek = data.seekTo;
          const proxyState = getActiveProxyState(lanUrl);
          if (proxyState) targetSeek = targetSeek / proxyState.speed;
          for (let i = 0; i < 3; i++) {
            try {
              await seek(device, targetSeek);
              break;
            } catch (err) {
              if (err?.message?.includes("701") || err?.message?.includes("500")) {
                dlnaLog(`Seek failed (701), retrying... (${i + 1}/3)`);
                await new Promise((r) => setTimeout(r, 1e3));
              } else {
                break;
              }
            }
          }
          await pause(device).catch(() => {
          });
          await setMute(device, !!data.isMuted).catch(() => {
          });
          await Promise.all(
            groupMembers.map((m) => setMute(m, !!data.isMuted).catch(() => {
            }))
          );
        }
      }
    } catch (err) {
      dlnaLog(`Failed to load ${data.metadata.title}`, err);
      if (data.seekTo !== void 0) {
        await setMute(device, !!data.isMuted).catch(() => {
        });
        await Promise.all(
          groupMembers.map((m) => setMute(m, !!data.isMuted).catch(() => {
          }))
        );
      }
    } finally {
      playInFlight = false;
    }
  }
);
require$$0.ipcMain.on("dlna-set-next-url", async (_event, data) => {
  if (!connectedDevice) return;
  await settleBeforeNextUriChange();
  if (!connectedDevice) return;
  const device = connectedDevice;
  try {
    if (!data.url) {
      lastQueuedNextUri = "";
      try {
        await withNextUriInFlight(() => clearNextAVTransportURI(device));
      } catch {
      }
      dlnaLog("Cleared next track");
      return;
    }
    const lanUrl = rewriteUrlForLan(data.url);
    lastQueuedNextUri = lanUrl;
    const lanArtUrl = data.metadata?.albumArtUrl ? rewriteUrlForLan(data.metadata.albumArtUrl) : void 0;
    await withNextUriInFlight(
      () => setNextAVTransportURI(device, lanUrl, {
        ...data.metadata,
        albumArtUrl: lanArtUrl
      })
    );
    dlnaLog(`Set next track: ${data.metadata.title}`);
  } catch (err) {
    dlnaLog(`Failed to set next track ${data?.metadata?.title || ""}`, err);
  }
});
require$$0.ipcMain.on("dlna-play", async () => {
  if (!connectedDevice) return;
  try {
    isPausedIntentionally = false;
    trackLoadedAt = Date.now();
    lastPlayCommandAt = Date.now();
    lastPauseCommandAt = 0;
    lastKnownTransportState = "PLAYING";
    await waitForNextUriIdle();
    playInFlight = true;
    try {
      await play(connectedDevice);
    } finally {
      playInFlight = false;
    }
  } catch (err) {
    dlnaLog("Failed to resume playback", err);
  }
});
require$$0.ipcMain.on("dlna-pause", async () => {
  if (!connectedDevice) return;
  try {
    isPausedIntentionally = true;
    lastPauseCommandAt = Date.now();
    lastKnownTransportState = "PAUSED_PLAYBACK";
    if (isRadioMode) {
      lastCommandedUri = "";
      lastQueuedNextUri = "";
      await stop(connectedDevice);
      return;
    }
    await pause(connectedDevice);
  } catch (err) {
    dlnaLog("Failed to pause", err);
    if (err?.message?.includes("701") || err?.message?.includes("500")) {
      setTimeout(() => {
        if (isPausedIntentionally) pause(connectedDevice).catch(() => {
        });
      }, 1500);
    }
  }
});
require$$0.ipcMain.on("dlna-clear-next", async () => {
  if (!connectedDevice) return;
  await settleBeforeNextUriChange();
  if (!connectedDevice) return;
  const device = connectedDevice;
  lastQueuedNextUri = "";
  lastClearNextAt = Date.now();
  try {
    await withNextUriInFlight(() => clearNextAVTransportURI(device));
    dlnaLog("Cleared next track");
  } catch (err) {
    dlnaLog("Failed to clear next track", err);
  }
});
require$$0.ipcMain.on("dlna-stop", async () => {
  if (!connectedDevice) return;
  try {
    isPausedIntentionally = true;
    lastStopCommandAt = Date.now();
    lastCommandedUri = "";
    lastQueuedNextUri = "";
    await stop(connectedDevice);
  } catch (err) {
    dlnaLog("Failed to stop", err);
  }
});
require$$0.ipcMain.on("dlna-seek", async (_event, seconds) => {
  if (!connectedDevice) return;
  if (isChunkedTranscodeUri(lastCommandedUri)) {
    dlnaLog(`Ignoring Seek to ${seconds} on a chunked transcode`);
    return;
  }
  try {
    lastAppSeekAt = Date.now();
    let targetSeconds = seconds;
    const proxyState = getActiveProxyState(lastCommandedUri);
    if (proxyState) {
      targetSeconds = seconds / proxyState.speed;
    }
    await seek(connectedDevice, targetSeconds);
  } catch (err) {
    dlnaLog(`Failed to seek to ${seconds}`, err);
  }
});
require$$0.ipcMain.on("dlna-volume", async (_event, value) => {
  if (!connectedDevice) return;
  try {
    lastAppVolume = value;
    lastAppVolumeAt = Date.now();
    await setVolume(connectedDevice, value);
    lastKnownDeviceVolume = value;
    if (groupMembers.length > 0) groupMemberVolumes[connectedDevice.id] = value;
  } catch (err) {
    dlnaLog(`Failed to set volume to ${value}`, err);
  }
});
require$$0.ipcMain.on("dlna-mute", async (_event, muted) => {
  if (!connectedDevice) return;
  try {
    await setMute(connectedDevice, muted);
  } catch (err) {
    dlnaLog(`Failed to set mute to ${muted}`, err);
  }
});
require$$0.ipcMain.handle("dlna-get-position", async () => {
  if (!connectedDevice) return 0;
  try {
    const info = await getPositionInfo(connectedDevice);
    const proxyState = getActiveProxyState(lastCommandedUri);
    const position = proxyState ? info.position * proxyState.speed : info.position;
    return position + positionOffsetSeconds;
  } catch {
    return lastKnownPosition;
  }
});
require$$0.ipcMain.handle("dlna-get-speaker-properties", async (_event, deviceId) => {
  const device = groupMembers.find((m) => m.id === deviceId);
  if (!device) return null;
  try {
    const [bass, treble, loudness, crossfade, ledState, touchControls] = await Promise.all([
      getBass(device).catch(() => 0),
      getTreble(device).catch(() => 0),
      getLoudness(device).catch(() => false),
      getCrossfadeMode(device).catch(() => false),
      getLEDState(device).catch(() => true),
      getButtonLockState(device).catch(() => true)
    ]);
    dlnaLog(`Got properties for ${device.name}`);
    return { bass, crossfade, ledState, loudness, touchControls, treble };
  } catch (err) {
    dlnaLog(`Failed to get properties for ${device.name}`, err);
    return null;
  }
});
require$$0.ipcMain.on(
  "dlna-set-speaker-property",
  async (_event, payload) => {
    const device = groupMembers.find((m) => m.id === payload.deviceId);
    if (!device) return;
    try {
      switch (payload.property) {
        case "bass":
          await setBass(device, payload.value);
          break;
        case "crossfade":
          await setCrossfadeMode(device, payload.value);
          break;
        case "ledState":
          await setLEDState(device, payload.value);
          break;
        case "loudness":
          await setLoudness(device, payload.value);
          break;
        case "touchControls":
          await setButtonLockState(device, payload.value);
          break;
        case "treble":
          await setTreble(device, payload.value);
          break;
      }
      dlnaLog(`Set ${payload.property}=${payload.value} on ${device.name}`);
    } catch (err) {
      dlnaLog(`Failed to set ${payload.property} on ${device.name}`, err);
    }
  }
);
require$$0.ipcMain.handle(
  "dlna-prepare-speed-file",
  async (_event, data) => {
    stopCurrentTranscode();
    try {
      child_process.execSync("ffmpeg -version", { stdio: "ignore" });
    } catch {
      dlnaLog("FFmpeg not found on PATH");
      getMainWindow()?.webContents.send("renderer-dlna-toast", {
        message: "DLNA playback speed changes require FFMpeg to be installed and added to PATH.",
        type: "error"
      });
      return null;
    }
    let lanIp = null;
    if (connectedDevice) {
      try {
        const deviceIp = new URL(connectedDevice.controlUrl).hostname;
        lanIp = getLanIpForDevice(deviceIp);
      } catch {
      }
    }
    if (!lanIp) lanIp = getLanIp();
    if (!lanIp) return null;
    await ensureEventServer();
    const safeUrlId = crypto.createHash("md5").update(data.url).digest("hex").substring(0, 16);
    const pp = data.preservePitch ? "1" : "0";
    const fileName = `dlna-speed-${safeUrlId}-s${data.speed}-p${pp}.mp3`;
    const filePath = path$1.join(os$1.tmpdir(), fileName);
    if (servedTempFiles.has(path$1.resolve(filePath)) && require$$1.existsSync(filePath)) {
      return true;
    }
    currentTranscodeFile = filePath;
    try {
      let audioFilter = "";
      if (data.speed !== 1) {
        if (!data.preservePitch) {
          const targetRate = Math.round(44100 * data.speed);
          audioFilter = `aresample=44100,asetrate=${targetRate},aresample=44100`;
        } else {
          const parts = [];
          let remaining = data.speed;
          while (remaining > 2) {
            parts.push("atempo=2.0");
            remaining /= 2;
          }
          while (remaining < 0.5) {
            parts.push("atempo=0.5");
            remaining /= 0.5;
          }
          parts.push(`atempo=${remaining.toFixed(6)}`);
          audioFilter = parts.join(",");
        }
      }
      dlnaLog(`Transcode started for speed: ${data.speed}`);
      const ffmpeg = child_process.spawn("ffmpeg", [
        "-loglevel",
        "error",
        "-i",
        data.url,
        "-vn",
        "-af",
        audioFilter || "anull",
        "-map_metadata",
        "0",
        "-f",
        "mp3",
        filePath
      ]);
      currentFfmpegProcess = ffmpeg;
      ffmpeg.on("error", (err) => {
        dlnaLog("FFmpeg spawn error", err);
        if (currentFfmpegProcess === ffmpeg) currentFfmpegProcess = null;
      });
      ffmpeg.on("close", (code) => {
        if (currentFfmpegProcess === ffmpeg) currentFfmpegProcess = null;
        if (code === 0) {
          servedTempFiles.add(path$1.resolve(filePath));
          dlnaLog("Transcode finished successfully");
        } else {
          servedTempFiles.delete(path$1.resolve(filePath));
          dlnaLog(`FFmpeg exited with code ${code}`);
        }
      });
      return true;
    } catch (err) {
      dlnaLog("Transcode setup failed", err);
      return null;
    }
  }
);
require$$0.ipcMain.handle(
  "dlna-check-speed-file",
  async (_event, data) => {
    let lanIp = getLanIp();
    if (connectedDevice) {
      try {
        lanIp = getLanIpForDevice(new URL(connectedDevice.controlUrl).hostname) || lanIp;
      } catch {
      }
    }
    const safeUrlId = crypto.createHash("md5").update(data.url).digest("hex").substring(0, 16);
    const pp = data.preservePitch ? "1" : "0";
    const fileName = `dlna-speed-${safeUrlId}-s${data.speed}-p${pp}.mp3`;
    const filePath = path$1.join(os$1.tmpdir(), fileName);
    try {
      await require$$1.promises.access(filePath);
      if (!servedTempFiles.has(path$1.resolve(filePath))) return null;
      return `http://${lanIp}:${eventServerPort}/serve-temp?path=${encodeURIComponent(filePath)}`;
    } catch {
      return null;
    }
  }
);
require$$0.ipcMain.on("dlna-cancel-speed-file", () => {
  stopCurrentTranscode();
});
require$$0.ipcMain.on("dlna-destroy-speed-proxy", () => {
  stopCurrentTranscode();
});
const isDevelopment$1 = process.env.NODE_ENV === "development";
const defaultUserDataPath = require$$0.app.getPath("userData");
const userDataPath$1 = isDevelopment$1 ? path$1.normalize(`${defaultUserDataPath}-dev`) : path$1.normalize(defaultUserDataPath);
const THEMES_DIRNAME = "Themes";
const themesPath = path$1.join(userDataPath$1, THEMES_DIRNAME);
const JSON_EXTENSION = ".json";
const RELOAD_DEBOUNCE_MS = 150;
const MAX_EXTENDS_DEPTH = 10;
const isValidCssColor = (value) => {
  if (typeof value !== "string" || !value.trim()) return false;
  return validateColor.validateHTMLColor(value);
};
const sanitizeColors = (colors, themeId) => {
  if (!colors) return { invalidKeys: [], sanitized: void 0 };
  const sanitized = {};
  const invalidKeys = [];
  for (const [key, value] of Object.entries(colors)) {
    if (isValidCssColor(value)) {
      sanitized[key] = value;
    } else {
      invalidKeys.push(key);
      log.warn(`Custom theme "${themeId}" has an invalid color for "${key}": ${value}`);
    }
  }
  return { invalidKeys, sanitized };
};
let watcher = null;
let debounceTimer = null;
let cache = [];
const idFromFilename = (filename) => path$1.basename(filename, JSON_EXTENSION);
const labelFromId = (id) => id.replace(/[-_]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()).trim() || id;
const readJsonFile = async (filePath) => {
  const content = await require$$1.promises.readFile(filePath, "utf8");
  const parsed = JSON.parse(content);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Theme file must contain a JSON object");
  }
  return parsed;
};
const resolveStylesheetPaths = (themeDir, stylesheets) => {
  if (!stylesheets || !Array.isArray(stylesheets)) return [];
  const resolved = [];
  for (const relativePath of stylesheets) {
    if (typeof relativePath !== "string" || !relativePath.trim()) continue;
    const absolutePath = path$1.resolve(themeDir, relativePath);
    const relativeToThemes = path$1.relative(themesPath, absolutePath);
    const escapesThemesDir = relativeToThemes.startsWith("..") || path$1.isAbsolute(relativeToThemes);
    if (escapesThemesDir) {
      log.warn(
        `Skipping linked file outside themes folder: ${relativePath} (from ${themeDir})`
      );
      continue;
    }
    resolved.push(absolutePath);
  }
  return resolved;
};
const readStylesheetContents = async (stylesheetPaths) => {
  const contents = await Promise.all(
    stylesheetPaths.map(async (stylesheetPath) => {
      try {
        return await require$$1.promises.readFile(stylesheetPath, "utf8");
      } catch (error) {
        log.warn(`Failed to read linked stylesheet ${stylesheetPath}`, error);
        return "";
      }
    })
  );
  return contents.filter(Boolean);
};
const mergeThemeFields = (base, override) => {
  return {
    app: { ...base.app, ...override.app },
    colors: { ...base.colors, ...override.colors },
    mantineOverride: { ...base.mantineOverride, ...override.mantineOverride },
    mode: override.mode ?? base.mode,
    stylesheetContents: [
      ...base.stylesheetContents ?? [],
      ...override.stylesheetContents ?? []
    ],
    stylesheetPaths: [...base.stylesheetPaths ?? [], ...override.stylesheetPaths ?? []]
  };
};
const resolveExtends = (id, byId, visited = /* @__PURE__ */ new Set(), depth = 0) => {
  const raw = byId.get(id);
  if (!raw) {
    return { fields: { mode: "dark" }, invalidColorKeys: [] };
  }
  if (visited.has(id) || depth > MAX_EXTENDS_DEPTH) {
    log.warn(`Custom theme "${id}" has a circular or too-deep "extends" chain, ignoring it`);
    return { fields: { mode: "dark" }, invalidColorKeys: [] };
  }
  visited.add(id);
  const ownStylesheetPaths = resolveStylesheetPaths(raw.themeDir, raw.stylesheets);
  const { invalidKeys, sanitized: sanitizedColors } = sanitizeColors(raw.colors, id);
  const ownFields = {
    app: raw.app,
    colors: sanitizedColors,
    mantineOverride: raw.mantineOverride,
    mode: raw.mode ?? "dark",
    stylesheetPaths: ownStylesheetPaths
  };
  if (!raw.extends) {
    return { fields: ownFields, invalidColorKeys: invalidKeys };
  }
  if (byId.has(raw.extends)) {
    const { fields: parentFields, invalidColorKeys: parentInvalidKeys } = resolveExtends(
      raw.extends,
      byId,
      visited,
      depth + 1
    );
    return {
      fields: mergeThemeFields(parentFields, ownFields),
      invalidColorKeys: [...parentInvalidKeys, ...invalidKeys]
    };
  }
  return { extendsBuiltIn: raw.extends, fields: ownFields, invalidColorKeys: invalidKeys };
};
const loadThemesFromDisk = async () => {
  await require$$1.promises.mkdir(themesPath, { recursive: true });
  const entries2 = await require$$1.promises.readdir(themesPath, { withFileTypes: true });
  const jsonFiles = [];
  for (const entry of entries2) {
    if (!entry.name.toLowerCase().endsWith(JSON_EXTENSION)) continue;
    const fullPath = path$1.join(themesPath, entry.name);
    try {
      const stat = await require$$1.promises.stat(fullPath);
      if (stat.isFile()) {
        jsonFiles.push(entry);
      }
    } catch {
    }
  }
  const byId = /* @__PURE__ */ new Map();
  const parseErrors = /* @__PURE__ */ new Map();
  await Promise.all(
    jsonFiles.map(async (entry) => {
      const id = idFromFilename(entry.name);
      const filePath = path$1.join(themesPath, entry.name);
      try {
        const raw = await readJsonFile(filePath);
        byId.set(id, { ...raw, themeDir: themesPath });
      } catch (error) {
        parseErrors.set(id, error instanceof Error ? error.message : String(error));
      }
    })
  );
  const themes = [];
  for (const entry of jsonFiles) {
    const id = idFromFilename(entry.name);
    if (parseErrors.has(id)) {
      themes.push({
        error: parseErrors.get(id),
        filename: entry.name,
        id,
        label: labelFromId(id),
        mode: "dark"
      });
      continue;
    }
    const { extendsBuiltIn, fields, invalidColorKeys } = resolveExtends(id, byId);
    const stylesheetContents = await readStylesheetContents(fields.stylesheetPaths ?? []);
    themes.push({
      ...fields,
      extends: extendsBuiltIn,
      filename: entry.name,
      id,
      label: labelFromId(id),
      stylesheetContents,
      stylesheetPaths: void 0,
      warnings: invalidColorKeys.length > 0 ? [`Ignored invalid color value(s) for: ${invalidColorKeys.join(", ")}`] : void 0
    });
  }
  return themes.sort((a, b) => a.label.localeCompare(b.label));
};
const broadcastThemes = (themes) => {
  require$$0.BrowserWindow.getAllWindows().forEach((window) => {
    window.webContents.send("custom-themes-updated", themes);
  });
};
const reloadThemes = async () => {
  try {
    cache = await loadThemesFromDisk();
    broadcastThemes(cache);
  } catch (error) {
    log.error("Failed to load custom themes", error);
  }
};
const scheduleReload = () => {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    reloadThemes().catch((error) => log.error("Failed to reload custom themes", error));
  }, RELOAD_DEBOUNCE_MS);
};
const startWatcher = async () => {
  if (watcher) return;
  await require$$1.promises.mkdir(themesPath, { recursive: true });
  try {
    watcher = require$$1.watch(themesPath, (_eventType, filename) => {
      if (!filename) {
        scheduleReload();
        return;
      }
      if (filename.toLowerCase().endsWith(JSON_EXTENSION)) {
        scheduleReload();
      }
    });
  } catch (error) {
    log.error("Failed to watch themes folder", error);
  }
};
require$$0.ipcMain.handle("custom-themes-get", async () => {
  if (cache.length === 0) {
    await reloadThemes();
  }
  return cache;
});
require$$0.ipcMain.handle("custom-themes-open-folder", async () => {
  await require$$1.promises.mkdir(themesPath, { recursive: true });
  await require$$0.shell.openPath(themesPath);
  return true;
});
require$$0.ipcMain.handle("custom-themes-reload", async () => {
  await reloadThemes();
  return cache;
});
require$$0.app.whenReady().then(async () => {
  await startWatcher();
  await reloadThemes();
}).catch((error) => log.error("Failed to initialize custom themes", error));
require$$0.app.on("before-quit", () => {
  if (watcher) {
    watcher.close();
    watcher = null;
  }
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
});
const DEFAULT_INSTANCE = "https://api.listenbrainz.org";
const QUEUE_FILE = "listenbrainz-queue.json";
const REQUEST_TIMEOUT_MS = 15e3;
const RETRY_INTERVAL_MS = 60 * 1e3;
let entries = null;
let flushing = false;
let retryTimer = null;
let writeChain = Promise.resolve();
let lastError = null;
let lastSubmittedAt = null;
let submitted = 0;
const queuePath = () => path$1.join(require$$0.app.getPath("userData"), QUEUE_FILE);
const normalizeInstance = (instanceUrl) => {
  const trimmed = (instanceUrl ?? "").trim();
  return (trimmed || DEFAULT_INSTANCE).replace(/\/+$/, "");
};
const load = async () => {
  if (entries) {
    return entries;
  }
  try {
    const raw = await require$$1.promises.readFile(queuePath(), "utf8");
    const parsed = JSON.parse(raw);
    entries = Array.isArray(parsed.entries) ? parsed.entries : [];
  } catch {
    entries = [];
  }
  return entries;
};
const save = async () => {
  const queue2 = await load();
  const payload = JSON.stringify({ entries: queue2 });
  const write = async () => {
    await require$$1.promises.mkdir(path$1.dirname(queuePath()), { recursive: true });
    const temp = `${queuePath()}.tmp`;
    await require$$1.promises.writeFile(temp, payload, "utf8");
    await require$$1.promises.rename(temp, queuePath());
  };
  writeChain = writeChain.then(write, write);
  return writeChain;
};
class ListenBrainzRequestError extends Error {
  status;
  constructor(status, body) {
    super(`HTTP ${status}${body ? `: ${body.slice(0, 200)}` : ""}`);
    this.name = "ListenBrainzRequestError";
    this.status = status;
  }
}
const isRetryable = (error) => {
  if (!(error instanceof ListenBrainzRequestError)) {
    return true;
  }
  return error.status === 429 || error.status >= 500;
};
const post = async (entry, listenType) => {
  const response = await require$$0.net.fetch(`${entry.instanceUrl}/1/submit-listens`, {
    body: JSON.stringify({ listen_type: listenType, payload: [entry.listen] }),
    headers: {
      Authorization: `Token ${entry.token}`,
      "Content-Type": "application/json"
    },
    method: "POST",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new ListenBrainzRequestError(response.status, body);
  }
  return response;
};
const scheduleRetry = () => {
  if (retryTimer) {
    return;
  }
  retryTimer = setInterval(() => {
    void flush();
  }, RETRY_INTERVAL_MS);
};
const flush = async () => {
  const queue2 = await load();
  if (flushing || queue2.length === 0) {
    return;
  }
  flushing = true;
  try {
    while (queue2.length > 0) {
      const entry = queue2[0];
      try {
        await post(entry, "single");
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        if (isRetryable(error)) {
          return;
        }
        queue2.shift();
        await save();
        continue;
      }
      queue2.shift();
      submitted += 1;
      lastError = null;
      lastSubmittedAt = (/* @__PURE__ */ new Date()).toISOString();
      await save();
    }
  } finally {
    flushing = false;
  }
};
const submit = async (args) => {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    instanceUrl: normalizeInstance(args.instanceUrl),
    listen: args.listen,
    token: args.token
  };
  if (!entry.token) {
    return { queued: false, reason: "missing-token" };
  }
  try {
    await post(entry, args.listenType);
    if (args.listenType === "single") {
      submitted += 1;
      lastError = null;
      lastSubmittedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    return { queued: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    lastError = message;
    if (args.listenType === "playing_now") {
      return { queued: false, reason: message };
    }
    if (!isRetryable(error)) {
      return { queued: false, reason: message };
    }
    const queue2 = await load();
    queue2.push(entry);
    await save();
    scheduleRetry();
    return { queued: true, reason: message };
  }
};
const validateToken = async (args) => {
  const baseUrl = normalizeInstance(args.instanceUrl);
  try {
    const response = await require$$0.net.fetch(`${baseUrl}/1/validate-token`, {
      headers: { Authorization: `Token ${args.token}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
    if (!response.ok) {
      return { userName: null, valid: false };
    }
    const body = await response.json();
    return { userName: body.user_name ?? null, valid: Boolean(body.valid) };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : String(error),
      userName: null,
      valid: false
    };
  }
};
const startListenBrainzQueue = async () => {
  const queue2 = await load();
  if (queue2.length > 0) {
    scheduleRetry();
    void flush();
  }
};
require$$0.ipcMain.handle("listenbrainz-submit", async (_event, args) => submit(args));
require$$0.ipcMain.handle("listenbrainz-status", async () => {
  const queue2 = await load();
  return {
    lastError,
    lastSubmittedAt,
    pending: queue2.length,
    submitted
  };
});
require$$0.ipcMain.handle(
  "listenbrainz-validate-token",
  async (_event, args) => validateToken(args)
);
void startListenBrainzQueue();
let kuroshiroInstance = null;
let initPromise = null;
const getDictionaryPath = () => {
  if (typeof document === "undefined") {
    return void 0;
  }
  return new URL("./assets/kuromoji/", document.baseURI).href;
};
const getKuroshiro = async () => {
  if (initPromise) {
    await initPromise;
    return kuroshiroInstance;
  }
  if (kuroshiroInstance) return kuroshiroInstance;
  const KuroshiroClass = Kuroshiro.default || Kuroshiro;
  const dictionaryPath = getDictionaryPath();
  const analyzer = dictionaryPath ? new KuromojiAnalyzer({ dictPath: dictionaryPath }) : new KuromojiAnalyzer();
  kuroshiroInstance = new KuroshiroClass();
  initPromise = kuroshiroInstance.init(analyzer);
  await initPromise;
  initPromise = null;
  return kuroshiroInstance;
};
const convertFurigana = async (text) => {
  if (typeof text !== "string" || !text) {
    return text;
  }
  const KuroshiroClass = Kuroshiro.default || Kuroshiro;
  if (!KuroshiroClass.Util.hasKana(text)) return text;
  try {
    const kuroshiro = await getKuroshiro();
    return await kuroshiro.convert(text, { mode: "furigana", to: "hiragana" });
  } catch (e) {
    console.error("Furigana conversion error: ", e);
    return text;
  }
};
const convertFuriganaFragment = async (text) => {
  if (typeof text !== "string" || !text) {
    return text;
  }
  if (!util$1.hasJapanese(text)) {
    return text;
  }
  try {
    const kuroshiro = await getKuroshiro();
    return await kuroshiro.convert(text, { mode: "furigana", to: "hiragana" });
  } catch (e) {
    console.error("Furigana fragment conversion error: ", e);
    return text;
  }
};
const convertRomaji = async (text) => {
  if (typeof text !== "string" || !text) {
    return text;
  }
  const KuroshiroClass = Kuroshiro.default || Kuroshiro;
  if (!KuroshiroClass.Util.hasKana(text)) return "";
  try {
    const kuroshiro = await getKuroshiro();
    return await kuroshiro.convert(text, { mode: "spaced", to: "romaji" });
  } catch (e) {
    console.error("Romaji conversion error: ", e);
    return "";
  }
};
const parseLyricsTextTokens = async (text) => {
  if (typeof text !== "string" || !text || !util$1.hasJapanese(text)) {
    return [];
  }
  try {
    const kuroshiro = await getKuroshiro();
    const rawTokens = await kuroshiro._analyzer.parse(text);
    const tokens = util$1.patchTokens(rawTokens);
    let cursor = 0;
    return tokens.map((token) => {
      const surface = token.surface_form;
      const startChar = cursor;
      cursor += surface.length;
      return {
        endChar: cursor,
        startChar,
        text: surface
      };
    });
  } catch (e) {
    console.error("Lyrics token parse error: ", e);
    return [];
  }
};
const convertRomajiTokens = async (text) => {
  if (typeof text !== "string" || !text) {
    return [];
  }
  const KuroshiroClass = Kuroshiro.default || Kuroshiro;
  if (!KuroshiroClass.Util.hasKana(text)) {
    return [];
  }
  try {
    const kuroshiro = await getKuroshiro();
    const rawTokens = await kuroshiro._analyzer.parse(text);
    const tokens = util$1.patchTokens(rawTokens);
    let cursor = 0;
    return tokens.map(
      (token) => {
        const surface = token.surface_form;
        const startChar = cursor;
        cursor += surface.length;
        const romaji = util$1.hasJapanese(surface) ? util$1.kanaToRomaji(token.pronunciation || token.reading) : surface;
        return {
          endChar: cursor,
          romaji,
          startChar,
          text: surface
        };
      }
    );
  } catch (e) {
    console.error("Romaji token conversion error: ", e);
    return [];
  }
};
const orderSearchResults = (args) => {
  const { params, results } = args;
  const options = {
    fieldNormWeight: 1,
    includeScore: true,
    keys: [
      { getFn: (song2) => song2.name, name: "name", weight: 2 },
      { getFn: (song2) => song2.artist, name: "artist", weight: 2 }
    ],
    threshold: 0.6
  };
  const fuse = new Fuse(results, options);
  let searchResults;
  if (params.artist && params.name) {
    const artistFuse = new Fuse(results, {
      includeScore: true,
      keys: [{ getFn: (song2) => song2.artist, name: "artist" }],
      threshold: 0.6
    });
    const nameFuse = new Fuse(results, {
      includeScore: true,
      keys: [{ getFn: (song2) => song2.name, name: "name" }],
      threshold: 0.6
    });
    const artistResults = artistFuse.search(params.artist);
    const nameResults = nameFuse.search(params.name);
    const artistScores = new Map(artistResults.map((r) => [r.item.id, r.score ?? 1]));
    const nameScores = new Map(nameResults.map((r) => [r.item.id, r.score ?? 1]));
    const combinedResults = /* @__PURE__ */ new Map();
    artistResults.forEach((result) => {
      const nameScore = nameScores.get(result.item.id);
      if (nameScore !== void 0) {
        const combinedScore = Math.max(result.score ?? 1, nameScore);
        combinedResults.set(result.item.id, {
          ...result,
          score: combinedScore
        });
      }
    });
    nameResults.forEach((result) => {
      if (!combinedResults.has(result.item.id)) {
        const artistScore = artistScores.get(result.item.id);
        if (artistScore !== void 0) {
          const combinedScore = Math.max(result.score ?? 1, artistScore);
          combinedResults.set(result.item.id, {
            ...result,
            score: combinedScore
          });
        }
      }
    });
    searchResults = Array.from(combinedResults.values());
  } else {
    searchResults = fuse.search({
      ...params.artist && { artist: params.artist },
      ...params.name && { name: params.name }
    });
  }
  const sortedResults = searchResults.sort((a, b) => {
    const aIsSync = a.item.isSync === true ? 1 : 0;
    const bIsSync = b.item.isSync === true ? 1 : 0;
    if (aIsSync !== bIsSync) {
      return bIsSync - aIsSync;
    }
    return (a.score || 0) - (b.score || 0);
  });
  return sortedResults.map((result) => ({
    ...result.item,
    score: result.score
  }));
};
const SEARCH_URL$1 = "https://genius.com/api/search/song";
async function getLyricsBySongId$3(url) {
  let result;
  try {
    result = await axios.get(url, { responseType: "text" });
  } catch (e) {
    log.error("Genius lyrics request got an error!", e?.message);
    return null;
  }
  const $ = cheerio.load(result.data.split("<br/>").join("\n"));
  const lyricsDiv = $("div.lyrics");
  if (lyricsDiv.length > 0) return lyricsDiv.text().trim();
  const lyricSections = $('div[data-lyrics-container="true"]').map((_, e) => {
    $(e).find('[data-exclude-from-selection="true"]').remove();
    return $(e).text();
  }).toArray().join("\n");
  return lyricSections;
}
async function getSearchResults$3(params) {
  let result;
  const searchQuery = [params.artist, params.name].join(" ");
  if (!searchQuery) {
    return null;
  }
  try {
    result = await axios.get(SEARCH_URL$1, {
      params: {
        per_page: "5",
        q: searchQuery
      }
    });
  } catch (e) {
    log.error("Genius search request got an error!", e?.message);
    return null;
  }
  const rawSongsResult = result.data.response?.sections?.[0]?.hits?.map((hit) => hit.result);
  if (!rawSongsResult) return null;
  const songResults = rawSongsResult.map((song2) => {
    return {
      artist: song2.artist_names,
      id: song2.url,
      isSync: null,
      name: song2.full_title,
      source: LyricSource.GENIUS
    };
  });
  return orderSearchResults({ params, results: songResults });
}
const FETCH_URL = "https://lrclib.net/api/get";
const SEEARCH_URL = "https://lrclib.net/api/search";
async function getLyricsBySongId$2(songId) {
  let result;
  try {
    result = await axios.get(`${FETCH_URL}/${songId}`);
  } catch (e) {
    log.error("LrcLib lyrics request got an error!", e?.message);
    return null;
  }
  return result.data.syncedLyrics || result.data.plainLyrics || null;
}
async function getSearchResults$2(params) {
  let result;
  if (!params.name && !params.artist) {
    return null;
  }
  const searchQuery = [params.name, params.artist].join(" ");
  try {
    result = await axios.get(SEEARCH_URL, {
      params: {
        q: searchQuery
      }
    });
  } catch (e) {
    log.error("LrcLib search request got an error!", e?.message);
    return null;
  }
  if (!result.data) return null;
  const songResults = result.data.map((song2) => {
    return {
      artist: song2.artistName,
      id: String(song2.id),
      isSync: song2.syncedLyrics ? true : false,
      name: song2.name,
      source: LyricSource.LRCLIB
    };
  });
  return orderSearchResults({ params, results: songResults });
}
const SEARCH_URL = "https://music.163.com/api/search/get";
const LYRICS_URL = "https://music.163.com/api/song/lyric";
async function getLyricsBySongId$1(songId) {
  let result;
  try {
    result = await axios.get(LYRICS_URL, {
      params: {
        id: songId,
        kv: "-1",
        lv: "-1",
        tv: "-1"
      }
    });
  } catch (e) {
    log.error("NetEase lyrics request got an error!", e);
    return null;
  }
  const enableTranslation = store.get("enableNeteaseTranslation", false);
  const originalLrc = result.data.lrc?.lyric;
  if (!enableTranslation) {
    return originalLrc || null;
  }
  const translatedLrc = result.data.tlyric?.lyric;
  return mergeLyrics(originalLrc, translatedLrc);
}
async function getSearchResults$1(params) {
  let result;
  const searchQuery = [params.artist, params.name].join(" ");
  if (!searchQuery) {
    return null;
  }
  try {
    result = await axios.get(SEARCH_URL, {
      params: {
        limit: 5,
        offset: 0,
        s: searchQuery,
        type: "1"
      }
    });
  } catch (e) {
    log.error("NetEase search request got an error!", e);
    return null;
  }
  const rawSongsResult = result?.data.result?.songs;
  if (!rawSongsResult) return null;
  const songResults = rawSongsResult.map((song2) => {
    const artist = song2.artists ? song2.artists.map((artist2) => artist2.name).join(", ") : "";
    return {
      artist,
      id: String(song2.id),
      isSync: null,
      name: song2.name,
      source: LyricSource.NETEASE
    };
  });
  return orderSearchResults({ params, results: songResults });
}
function mergeLyrics(original, translated) {
  if (!original) {
    return null;
  }
  if (!translated) {
    return original;
  }
  const lrcLineRegex = /\[(\d{2}:\d{2}\.\d{2,3})\](.*)/;
  const translatedMap = /* @__PURE__ */ new Map();
  translated.split("\n").forEach((line) => {
    const match = line.match(lrcLineRegex);
    if (match) {
      const timestamp = match[1];
      const text = match[2].trim();
      if (text) {
        translatedMap.set(timestamp, text);
      }
    }
  });
  if (translatedMap.size === 0) {
    return original;
  }
  const finalLines = original.split("\n").map((line) => {
    const match = line.match(lrcLineRegex);
    if (match) {
      const timestamp = match[1];
      const originalText = match[2].trim();
      const translatedText = translatedMap.get(timestamp);
      if (translatedText && originalText) {
        return [`[${timestamp}]${originalText}`, translatedText].join("_BREAK_");
      }
    }
    return line;
  });
  return finalLines.join("\n");
}
const API_URL = "https://api-lyrics.simpmusic.org/v1";
const TIMEOUT_MS = 5e3;
async function getLyricsBySongId(songId) {
  let result;
  try {
    result = await axios.get(`${API_URL}/${songId}`, {
      timeout: TIMEOUT_MS
    });
  } catch (e) {
    log.error("SimpMusic lyrics request errored:", e?.message);
    return null;
  }
  const firstLyric = result.data.data?.[0] ?? null;
  if (!firstLyric) return null;
  return firstLyric.syncedLyrics || firstLyric.plainLyric || null;
}
async function getSearchResults(params) {
  let result;
  if (!params.name) return null;
  try {
    result = await axios.get(`${API_URL}/search`, {
      params: {
        q: params.name
      },
      timeout: TIMEOUT_MS
    });
  } catch (e) {
    log.error("SimpMusic search errored:", e?.message);
    return null;
  }
  if (!result.data?.data) return null;
  const songResults = result.data.data.map((song2) => ({
    artist: song2.artistName,
    id: song2.videoId,
    isSync: song2.syncedLyrics ? true : false,
    name: song2.songTitle,
    source: LyricSource.SIMPMUSIC
  }));
  return orderSearchResults({ params, results: songResults });
}
var LyricSource = /* @__PURE__ */ ((LyricSource2) => {
  LyricSource2["GENIUS"] = "Genius";
  LyricSource2["LRCLIB"] = "lrclib.net";
  LyricSource2["NETEASE"] = "NetEase";
  LyricSource2["SIMPMUSIC"] = "SimpMusic";
  return LyricSource2;
})(LyricSource || {});
const SEARCH_FETCHERS = {
  [
    "Genius"
    /* GENIUS */
  ]: getSearchResults$3,
  [
    "lrclib.net"
    /* LRCLIB */
  ]: getSearchResults$2,
  [
    "NetEase"
    /* NETEASE */
  ]: getSearchResults$1,
  [
    "SimpMusic"
    /* SIMPMUSIC */
  ]: getSearchResults
};
const GET_FETCHERS = {
  [
    "Genius"
    /* GENIUS */
  ]: getLyricsBySongId$3,
  [
    "lrclib.net"
    /* LRCLIB */
  ]: getLyricsBySongId$2,
  [
    "NetEase"
    /* NETEASE */
  ]: getLyricsBySongId$1,
  [
    "SimpMusic"
    /* SIMPMUSIC */
  ]: getLyricsBySongId
};
const MAX_CACHED_ITEMS = 10;
const lyricCache = /* @__PURE__ */ new Map();
const searchAllSources = async (params) => {
  const sources = store.get("lyrics", []);
  const searchPromises = sources.map(
    (source) => SEARCH_FETCHERS[source](params).then((searchResults) => ({ searchResults, source }))
  );
  const settled = await Promise.allSettled(searchPromises);
  const allSearchResults = [];
  for (const result of settled) {
    if (result.status === "fulfilled" && result.value.searchResults) {
      allSearchResults.push(...result.value.searchResults);
    } else if (result.status === "rejected") {
      const index2 = settled.indexOf(result);
      log.error(`Error searching ${sources[index2]} for lyrics:`, result.reason);
    }
  }
  return allSearchResults;
};
const getRemoteLyrics = async (song2) => {
  const sources = store.get("lyrics", []);
  const cached = lyricCache.get(song2.id.toString());
  if (cached) {
    for (const source of sources) {
      const data = cached[source];
      if (data) return data;
    }
  }
  const params = {
    album: song2.album || song2.name,
    duration: song2.duration / 1e3,
    name: song2.name
  };
  const artist = song2.artists?.[0]?.name || song2.artistName || song2.albumArtistName;
  if (artist) {
    params.artist = artist;
  }
  const allSearchResults = await searchAllSources(params);
  if (allSearchResults.length === 0) {
    return null;
  }
  const rankedResults = orderSearchResults({
    params,
    results: allSearchResults
  });
  const bestMatch = rankedResults[0];
  if (!bestMatch) {
    return null;
  }
  const matchThreshold = 0.55;
  const matchScore = bestMatch.score ?? 1;
  if (matchScore > matchThreshold) {
    return null;
  }
  let lyricsFromSource = null;
  try {
    const lyrics = await GET_FETCHERS[bestMatch.source](bestMatch.id);
    if (lyrics) {
      lyricsFromSource = {
        artist: bestMatch.artist,
        id: bestMatch.id,
        lyrics,
        name: bestMatch.name,
        source: bestMatch.source
      };
    }
  } catch (error) {
    log.error(`Error fetching lyrics from ${bestMatch.source}:`, error);
  }
  if (lyricsFromSource) {
    const newResult = cached ? {
      ...cached,
      [lyricsFromSource.source]: lyricsFromSource
    } : { [lyricsFromSource.source]: lyricsFromSource };
    if (lyricCache.size === MAX_CACHED_ITEMS && cached === void 0) {
      const toRemove = lyricCache.keys().next().value;
      if (toRemove) {
        lyricCache.delete(toRemove);
      }
    }
    lyricCache.set(song2.id.toString(), newResult);
  }
  return lyricsFromSource;
};
const searchRemoteLyrics = async (params) => {
  const allSearchResults = await searchAllSources(params);
  const results = {
    [
      "Genius"
      /* GENIUS */
    ]: [],
    [
      "lrclib.net"
      /* LRCLIB */
    ]: [],
    [
      "NetEase"
      /* NETEASE */
    ]: [],
    [
      "SimpMusic"
      /* SIMPMUSIC */
    ]: []
  };
  for (const item of allSearchResults) {
    results[item.source].push(item);
  }
  return results;
};
const getRemoteLyricsById = async (params) => {
  const { remoteSongId, remoteSource } = params;
  const response = await GET_FETCHERS[remoteSource](remoteSongId);
  if (!response) {
    return null;
  }
  return response;
};
require$$0.ipcMain.handle("lyric-by-song", async (_event, song2) => {
  const lyric = await getRemoteLyrics(song2);
  return lyric;
});
require$$0.ipcMain.handle("lyric-search", async (_event, params) => {
  const lyricResults = await searchRemoteLyrics(params);
  return lyricResults;
});
require$$0.ipcMain.handle("lyric-by-remote-id", async (_event, params) => {
  const lyricResults = await getRemoteLyricsById(params);
  return lyricResults;
});
require$$0.ipcMain.handle("lyric-convert-furigana", async (_event, text) => {
  return await convertFurigana(text);
});
require$$0.ipcMain.handle("lyric-convert-furigana-fragment", async (_event, text) => {
  return await convertFuriganaFragment(text);
});
require$$0.ipcMain.handle("lyric-parse-text-tokens", async (_event, text) => {
  return await parseLyricsTextTokens(text);
});
require$$0.ipcMain.handle("lyric-convert-romaji", async (_event, text) => {
  return await convertRomaji(text);
});
require$$0.ipcMain.handle("lyric-convert-romaji-tokens", async (_event, text) => {
  return await convertRomajiTokens(text);
});
let mpvInstance = null;
let mpvCreatePromise = null;
let currentPlayerData = null;
const socketPath = isWindows() ? `\\\\.\\pipe\\mpvserver-${node_process.pid}` : `/tmp/node-mpv-${node_process.pid}.sock`;
let suppressRendererPlaybackEvents = false;
let playbackEventGeneration = 0;
const sendRendererPlaybackEvent = (channel, ...args) => {
  if (suppressRendererPlaybackEvents) {
    return;
  }
  getMainWindow()?.webContents.send(channel, ...args);
};
const NodeMpvErrorCode = {
  0: "Unable to load file or stream",
  1: "Invalid argument",
  2: "Binary not found",
  3: "IPC command invalid",
  4: "Unable to bind IPC socket",
  5: "Connection timeout",
  6: "MPV is already running",
  7: "Could not send IPC message",
  8: "MPV is not running",
  9: "Unsupported protocol"
};
const mpvLog = (data, err) => {
  const { action, toast } = data;
  if (err) {
    const message = `${action} - mpv errorcode ${err.errcode} - ${NodeMpvErrorCode[err.errcode]}`;
    sendToastToRenderer({ message, type: "error" });
    log.error(message);
    return;
  }
  const level = data.level ?? "info";
  log[level](action);
  if (toast) {
    sendToastToRenderer({ message: action, type: toast });
  }
};
const MPV_BINARY_PATH = store.get("mpv_path");
const MACOS_MPV_BINARY_PATHS = ["/opt/homebrew/bin/mpv", "/usr/local/bin/mpv"];
const prefetchPlaylistParams = [
  "--prefetch-playlist=no",
  "--prefetch-playlist=yes",
  "--prefetch-playlist"
];
const DEFAULT_MPV_PARAMETERS = (extraParameters) => {
  const parameters = ["--idle=yes", "--no-config", "--load-scripts=no"];
  if (!extraParameters?.some((param) => prefetchPlaylistParams.includes(param))) {
    parameters.push("--prefetch-playlist=yes");
  }
  if (!extraParameters?.some((param) => param.startsWith("--network-timeout"))) {
    parameters.push("--network-timeout=10");
  }
  if (!extraParameters?.some((param) => param.startsWith("--stream-lavf-o"))) {
    parameters.push(
      "--stream-lavf-o=reconnect=1,reconnect_streamed=1,reconnect_at_eof=1,reconnect_delay_max=5"
    );
  }
  return parameters;
};
const resolveMpvBinaryPath = async (binaryPath) => {
  if (binaryPath) {
    return binaryPath;
  }
  if (MPV_BINARY_PATH) {
    return MPV_BINARY_PATH;
  }
  if (!isMacOS()) {
    return void 0;
  }
  for (const candidate of MACOS_MPV_BINARY_PATHS) {
    try {
      await promises.access(candidate);
      return candidate;
    } catch {
    }
  }
  return void 0;
};
const createMpv = async (data) => {
  const { binaryPath, extraParameters, properties } = data;
  const resolvedBinaryPath = await resolveMpvBinaryPath(binaryPath);
  const normalizedExtraParameters = (extraParameters ?? []).map((param) => param.trim()).filter((param) => param.length > 0);
  const params = uniq([
    ...DEFAULT_MPV_PARAMETERS(normalizedExtraParameters),
    ...normalizedExtraParameters
  ]);
  const mpv = new MpvAPI(
    {
      audio_only: true,
      auto_restart: false,
      binary: resolvedBinaryPath,
      socket: socketPath,
      time_update: 1
    },
    params
  );
  try {
    await mpv.start();
    log.info("mpv initialized", { binary: resolvedBinaryPath ?? "bundled/default" });
  } catch (error) {
    log.error("mpv failed to start", error);
  } finally {
    await mpv.setMultipleProperties(properties || {});
  }
  let previousPlaylistPos;
  const eventGeneration = playbackEventGeneration;
  suppressRendererPlaybackEvents = false;
  const sendIfCurrent = (channel, ...args) => {
    if (eventGeneration !== playbackEventGeneration) {
      return;
    }
    sendRendererPlaybackEvent(channel, ...args);
  };
  mpv.on("status", (status) => {
    if (status.property === "playlist-pos") {
      const currentPos = typeof status.value === "number" ? status.value : void 0;
      if (currentPos === -1) {
        if (previousPlaylistPos === 0) {
          sendIfCurrent("renderer-player-track-ended");
        }
        mpv?.pause();
        previousPlaylistPos = currentPos;
        return;
      }
      if (typeof currentPos === "number" && currentPos > 0) {
        sendIfCurrent("renderer-player-auto-next");
      }
      previousPlaylistPos = currentPos;
    }
  });
  mpv.on("resumed", () => {
    sendIfCurrent("renderer-player-play");
  });
  mpv.on("stopped", () => {
    sendIfCurrent("renderer-player-stop");
  });
  mpv.on("paused", () => {
    sendIfCurrent("renderer-player-pause");
  });
  mpv.on("timeposition", (time) => {
    if (eventGeneration !== playbackEventGeneration) {
      return;
    }
    getMainWindow()?.webContents.send("renderer-player-current-time", time);
  });
  return mpv;
};
const getMpvInstance = () => {
  return mpvInstance;
};
const QUIT_TIMEOUT_MS = 3e3;
const killMpvProcess = (mpv) => {
  const mpvProcess = mpv.process || mpv.mpvProcess;
  if (mpvProcess && typeof mpvProcess.kill === "function") {
    try {
      mpvProcess.kill("SIGTERM");
    } catch (killErr) {
      mpvLog({ action: "Failed to kill mpv process" }, killErr);
    }
  }
};
const quit$1 = async (instance) => {
  const mpv = instance || getMpvInstance();
  if (mpv) {
    suppressRendererPlaybackEvents = true;
    playbackEventGeneration += 1;
    try {
      let timedOut = false;
      await Promise.race([
        mpv.quit(),
        new Promise((resolve) => {
          setTimeout(() => {
            timedOut = true;
            resolve(void 0);
          }, QUIT_TIMEOUT_MS);
        })
      ]);
      if (timedOut) {
        killMpvProcess(mpv);
      }
    } catch {
      killMpvProcess(mpv);
    }
    if (!isWindows()) {
      try {
        await promises.rm(socketPath);
      } catch {
      }
    }
  }
};
const setAudioPlayerFallback = (isError) => {
  if (isError) {
    log.warn("Falling back to web player");
  }
  getMainWindow()?.webContents.send("renderer-player-fallback", isError);
};
require$$0.ipcMain.on("player-set-properties", async (_event, data) => {
  mpvLog({ action: `Setting properties: ${JSON.stringify(data)}`, level: "debug" });
  if (data.length === 0) {
    return;
  }
  try {
    if (data.length === 1) {
      getMpvInstance()?.setProperty(Object.keys(data)[0], Object.values(data)[0]);
    } else {
      getMpvInstance()?.setMultipleProperties(data);
    }
  } catch (err) {
    mpvLog({ action: `Failed to set properties: ${JSON.stringify(data)}` }, err);
  }
});
require$$0.ipcMain.handle(
  "player-restart",
  async (_event, data) => {
    try {
      mpvLog({
        action: `Attempting to initialize mpv with parameters: ${JSON.stringify(data)}`,
        level: "debug"
      });
      suppressRendererPlaybackEvents = true;
      playbackEventGeneration += 1;
      getMpvInstance()?.stop();
      getMpvInstance()?.quit().catch((error) => {
        mpvLog({ action: "Failed to quit existing MPV" }, error);
      });
      mpvInstance = null;
      mpvCreatePromise = createMpv(data);
      try {
        mpvInstance = await mpvCreatePromise;
      } finally {
        mpvCreatePromise = null;
      }
      mpvLog({ action: "Restarted mpv", toast: "success" });
      setAudioPlayerFallback(false);
    } catch (err) {
      mpvLog({ action: "Failed to restart mpv, falling back to web player" }, err);
      setAudioPlayerFallback(true);
    }
  }
);
require$$0.ipcMain.handle(
  "player-initialize",
  async (_event, data) => {
    try {
      mpvLog({
        action: `Attempting to initialize mpv with parameters: ${JSON.stringify(data)}`,
        level: "debug"
      });
      mpvCreatePromise = createMpv(data);
      try {
        mpvInstance = await mpvCreatePromise;
      } finally {
        mpvCreatePromise = null;
      }
      setAudioPlayerFallback(false);
    } catch (err) {
      mpvLog({ action: "Failed to initialize mpv, falling back to web player" }, err);
      setAudioPlayerFallback(true);
    }
  }
);
require$$0.ipcMain.on("player-quit", async () => {
  suppressRendererPlaybackEvents = true;
  playbackEventGeneration += 1;
  try {
    await getMpvInstance()?.stop();
    await quit$1();
  } catch (err) {
    mpvLog({ action: "Failed to quit mpv" }, err);
  } finally {
    mpvInstance = null;
  }
});
require$$0.ipcMain.handle("player-is-running", async () => {
  return getMpvInstance()?.isRunning();
});
require$$0.ipcMain.handle("player-clean-up", async () => {
  getMpvInstance()?.stop();
  getMpvInstance()?.clearPlaylist();
});
require$$0.ipcMain.on("player-start", async () => {
  try {
    await getMpvInstance()?.play();
  } catch (err) {
    mpvLog({ action: "Failed to start mpv playback" }, err);
  }
});
require$$0.ipcMain.on("player-play", async () => {
  try {
    await getMpvInstance()?.play();
  } catch (err) {
    mpvLog({ action: "Failed to start mpv playback" }, err);
  }
});
require$$0.ipcMain.on("player-pause", async () => {
  try {
    await getMpvInstance()?.pause();
  } catch (err) {
    mpvLog({ action: "Failed to pause mpv playback" }, err);
  }
});
require$$0.ipcMain.on("player-stop", async () => {
  try {
    await getMpvInstance()?.stop();
  } catch (err) {
    mpvLog({ action: "Failed to stop mpv playback" }, err);
  }
});
require$$0.ipcMain.on("player-next", async () => {
  try {
    await getMpvInstance()?.next();
  } catch (err) {
    mpvLog({ action: "Failed to go to next track" }, err);
  }
});
require$$0.ipcMain.on("player-previous", async () => {
  try {
    await getMpvInstance()?.prev();
  } catch (err) {
    mpvLog({ action: "Failed to go to previous track" }, err);
  }
});
require$$0.ipcMain.on("player-seek", async (_event, time) => {
  try {
    await getMpvInstance()?.seek(time);
  } catch (err) {
    mpvLog({ action: `Failed to seek by ${time} seconds` }, err);
  }
});
require$$0.ipcMain.on("player-seek-to", async (_event, time) => {
  try {
    await getMpvInstance()?.goToPosition(time);
  } catch (err) {
    mpvLog({ action: `Failed to seek to ${time} seconds` }, err);
  }
});
require$$0.ipcMain.on("player-set-queue", async (_event, current, next, pause2) => {
  if (!current && !next) {
    try {
      await getMpvInstance()?.clearPlaylist();
      await getMpvInstance()?.pause();
      return;
    } catch (err) {
      mpvLog({ action: `Failed to clear play queue` }, err);
    }
  }
  const shouldSuppressLoadEvents = pause2 === true;
  if (shouldSuppressLoadEvents) {
    suppressRendererPlaybackEvents = true;
  }
  try {
    if (current) {
      try {
        await getMpvInstance()?.load(current, "replace");
      } catch (error) {
        mpvLog({ action: `Failed to load current song` }, error);
        await getMpvInstance()?.play();
      }
      if (next) {
        await getMpvInstance()?.load(next, "append");
      }
    }
    if (pause2) {
      await getMpvInstance()?.pause();
    } else if (pause2 === false) {
      await getMpvInstance()?.play();
    }
  } catch (err) {
    mpvLog({ action: `Failed to set play queue` }, err);
  } finally {
    if (shouldSuppressLoadEvents) {
      suppressRendererPlaybackEvents = false;
    }
  }
});
require$$0.ipcMain.on("player-set-queue-next", async (_event, url) => {
  try {
    const size = await getMpvInstance()?.getPlaylistSize();
    if (size && size > 1) {
      await getMpvInstance()?.playlistRemove(1);
    }
    if (url) {
      getMpvInstance()?.load(url, "append");
    }
  } catch (err) {
    mpvLog({ action: `Failed to set play queue` }, err);
  }
});
require$$0.ipcMain.on("player-auto-next", async (_event, url) => {
  try {
    await getMpvInstance()?.playlistRemove(0).catch(() => {
      getMpvInstance()?.pause();
    });
    if (url) {
      await getMpvInstance()?.load(url, "append");
    }
  } catch (err) {
    mpvLog({ action: `Failed to load next song` }, err);
  }
});
require$$0.ipcMain.on("player-volume", async (_event, value) => {
  try {
    if (!value || value < 0 || value > 100) {
      return;
    }
    await getMpvInstance()?.volume(value);
  } catch (err) {
    mpvLog({ action: `Failed to set volume to ${value}` }, err);
  }
});
require$$0.ipcMain.on("player-mute", async (_event, mute) => {
  try {
    await getMpvInstance()?.mute(mute);
  } catch (err) {
    mpvLog({ action: `Failed to set mute status` }, err);
  }
});
require$$0.ipcMain.handle("player-get-time", async () => {
  try {
    const mpv = getMpvInstance();
    if (!mpv) {
      return void 0;
    }
    const isIdle = await mpv.getProperty("idle-active").catch(() => true);
    if (isIdle) {
      return void 0;
    }
    return await mpv.getTimePosition();
  } catch (err) {
    if (err?.errcode === 3) {
      return void 0;
    }
    mpvLog({ action: `Failed to get current time` }, err);
    return void 0;
  }
});
require$$0.ipcMain.on("player-update-metadata", (_event, data) => {
  currentPlayerData = data;
});
require$$0.ipcMain.handle("player-metadata", async () => {
  return currentPlayerData;
});
require$$0.ipcMain.handle(
  "player-stream-metadata",
  async () => {
    try {
      const metadata = await getMpvInstance()?.getProperty("metadata");
      if (metadata && typeof metadata === "object") {
        let artist = metadata["artist"] || metadata["ARTIST"] || metadata["icy-artist"] || null;
        let title = metadata["title"] || metadata["TITLE"] || null;
        if (!title && !artist) {
          const combinedTitle = metadata["icy-title"] || metadata["StreamTitle"] || metadata["stream-title"] || null;
          if (combinedTitle && typeof combinedTitle === "string") {
            const match = combinedTitle.match(/^(.*?)\s*[-–—]\s*(.+)$/);
            if (match) {
              artist = match[1].trim() || null;
              title = match[2].trim() || null;
            } else {
              title = combinedTitle;
            }
          }
        } else if (!title) {
          const combinedTitle = metadata["icy-title"] || metadata["StreamTitle"] || metadata["stream-title"] || null;
          if (combinedTitle && typeof combinedTitle === "string") {
            title = combinedTitle;
          }
        } else if (!artist) {
          const combinedTitle = metadata["icy-title"] || metadata["StreamTitle"] || metadata["stream-title"] || null;
          if (combinedTitle && typeof combinedTitle === "string" && combinedTitle !== title) {
            const match = combinedTitle.match(/^(.*?)\s*[-–—]\s*(.+)$/);
            if (match && match[2].trim() === title) {
              artist = match[1].trim() || null;
            }
          }
        }
        return { artist, title };
      }
      return null;
    } catch (err) {
      mpvLog({ action: `Failed to get stream metadata` }, err);
      return null;
    }
  }
);
require$$0.ipcMain.handle(
  "player-get-audio-devices",
  async () => {
    try {
      if (mpvCreatePromise) {
        try {
          await mpvCreatePromise;
        } catch {
        }
      }
      const instance = getMpvInstance();
      let tempInstance = null;
      let mpvToUse = null;
      if (instance && instance.isRunning()) {
        mpvToUse = instance;
      } else {
        try {
          tempInstance = await createMpv({});
          mpvToUse = tempInstance;
        } catch (err) {
          mpvLog(
            { action: "Failed to create temporary MPV instance for audio device list" },
            err
          );
          return [];
        }
      }
      try {
        const deviceList = await mpvToUse.getProperty("audio-device-list");
        if (!deviceList || !Array.isArray(deviceList)) {
          return [];
        }
        const devices = deviceList.map((device) => {
          const name2 = device.name || device.description || "Unknown Device";
          const description = device.description || "";
          const label = description ? `${name2} (${description})` : name2;
          return {
            label,
            value: name2
          };
        });
        return devices;
      } finally {
        if (tempInstance && tempInstance !== instance) {
          try {
            await quit$1(tempInstance);
          } catch {
          }
        }
      }
    } catch (err) {
      mpvLog({ action: "Failed to get audio devices" }, err);
      return [];
    }
  }
);
let mpvState = 0;
const cleanupMpv = async (force = false) => {
  if (mpvState === 2 && !force) {
    return;
  }
  const instance = getMpvInstance();
  if (instance) {
    try {
      if (!force) {
        await instance.stop();
      }
      await quit$1(instance);
    } catch (err) {
      mpvLog({ action: `Failed to cleanup mpv` }, err);
      const mpvProcess = instance.process || instance.mpvProcess;
      if (mpvProcess && typeof mpvProcess.kill === "function") {
        try {
          mpvProcess.kill("SIGKILL");
        } catch {
        }
      }
    } finally {
      mpvInstance = null;
    }
  }
};
require$$0.powerMonitor.on("resume", () => {
  mpvLog({ action: "System resumed from sleep, notifying renderer to reconnect mpv" });
  getMainWindow()?.webContents.send("renderer-mpv-reconnect");
});
require$$0.app.on("before-quit", async (event) => {
  switch (mpvState) {
    case 2:
      return;
    case 1:
      event.preventDefault();
      break;
    case 0: {
      try {
        mpvState = 1;
        event.preventDefault();
        await cleanupMpv();
      } catch (err) {
        mpvLog({ action: `Failed to cleanly before-quit` }, err);
      } finally {
        mpvState = 2;
        require$$0.app.quit();
      }
      break;
    }
  }
});
process$1.on("exit", () => {
  const instance = getMpvInstance();
  if (instance) {
    const mpvProcess = instance.process || instance.mpvProcess;
    if (mpvProcess && typeof mpvProcess.kill === "function") {
      try {
        mpvProcess.kill("SIGKILL");
      } catch {
      }
    }
  }
});
process$1.on("SIGINT", async () => {
  await cleanupMpv(true);
  process$1.exit(0);
});
process$1.on("SIGTERM", async () => {
  await cleanupMpv(true);
  process$1.exit(0);
});
process$1.on("uncaughtException", async (error) => {
  log.error("Uncaught exception:", error);
  await cleanupMpv(true).catch(() => {
  });
});
process$1.on("unhandledRejection", async (reason) => {
  log.error("Unhandled rejection:", reason);
  await cleanupMpv(true).catch(() => {
  });
});
const FEISHIN_DISCORD_APPLICATION_ID = "1165957668758900787";
let client = null;
const createClient = async (clientId) => {
  client = new discordRpc.Client({
    clientId: clientId || FEISHIN_DISCORD_APPLICATION_ID
  });
  await client.login();
  return client;
};
const isConnected = () => {
  return client?.isConnected;
};
const setActivity = (activity) => {
  if (client) {
    void client.user?.setActivity({ ...activity }).catch((error) => {
      log.warn("Discord RPC set activity failed", error);
    });
  }
};
const clearActivity = () => {
  if (client) {
    void client.user?.clearActivity().catch((error) => {
      log.warn("Discord RPC clear activity failed", error);
    });
  }
};
const quit = () => {
  if (client) {
    void client.destroy().catch((error) => {
      log.error("Discord RPC destroy failed", error);
    });
  }
};
require$$0.ipcMain.handle("discord-rpc-initialize", async (_event, clientId) => {
  try {
    await createClient(clientId);
    log.info("Discord RPC initialized");
  } catch (error) {
    log.error("Discord RPC initialize failed", error);
    throw error;
  }
});
require$$0.ipcMain.handle("discord-rpc-is-connected", () => {
  return isConnected();
});
require$$0.ipcMain.handle("discord-rpc-set-activity", (_event, activity) => {
  setActivity(activity);
});
require$$0.ipcMain.handle("discord-rpc-clear-activity", () => {
  clearActivity();
});
require$$0.ipcMain.handle("discord-rpc-quit", () => {
  quit();
  client = null;
  log.info("Discord RPC quit");
});
const getImageMimeTypeFromPath = (filePath) => {
  if (/\.png$/i.test(filePath)) return "image/png";
  if (/\.gif$/i.test(filePath)) return "image/gif";
  if (/\.webp$/i.test(filePath)) return "image/webp";
  return "image/jpeg";
};
let _taglib = null;
const getTagLib = async () => {
  if (!_taglib) _taglib = await taglibWasm.TagLib.initialize();
  return _taglib;
};
const BATCH_CONCURRENCY = 8;
const canonicalizePropertyKey = (key) => {
  if (key in taglibWasm.PROPERTIES) return key;
  return key.toUpperCase();
};
async function checkPathsWritable(paths) {
  const failed = [];
  await Promise.all(
    paths.map(async (filePath) => {
      try {
        await require$$1.promises.access(filePath, require$$1.constants.F_OK | require$$1.constants.W_OK);
      } catch (err) {
        failed.push({
          code: err.code,
          error: err instanceof Error ? err.message : String(err),
          path: filePath
        });
      }
    })
  );
  return failed;
}
async function readLocalImageFile(filePath) {
  const buf = await require$$1.promises.readFile(filePath);
  return {
    data: buf.toString("base64"),
    mimeType: getImageMimeTypeFromPath(filePath)
  };
}
function normalizeProperties(props) {
  const normalized = {};
  for (const [key, values] of Object.entries(props)) {
    if (values && values.length > 0 && values[0] !== "") {
      const canonicalKey = canonicalizePropertyKey(key);
      normalized[canonicalKey] = values.length === 1 ? values[0] : [...values];
    }
  }
  const coveredByUpperCase = new Set(
    Object.keys(normalized).filter((k) => k !== k.toUpperCase()).map((k) => k.toUpperCase())
  );
  for (const key of Object.keys(normalized)) {
    if (key === key.toUpperCase() && coveredByUpperCase.has(key)) {
      delete normalized[key];
    }
  }
  return normalized;
}
const tagValuesEqual = (a, b) => {
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, index2) => value === b[index2]);
  }
  return a === b;
};
const mapWithConcurrency = async (items, concurrency, fn, signal) => {
  let nextIndex = 0;
  const worker = async () => {
    while (nextIndex < items.length) {
      if (signal?.aborted) return;
      const index2 = nextIndex;
      nextIndex += 1;
      await fn(items[index2]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
};
async function readFilesMetadataBatch(filePaths, onProgress, signal) {
  const totalCount = filePaths.length;
  const failedFiles = [];
  const multiValueKeys = /* @__PURE__ */ new Set();
  const tagSummary = {};
  const fileTags = {};
  const fileArtwork = {};
  let artworkKind = "none";
  let artworkByteSize;
  let artworkData;
  let artworkMimeType;
  let readCount = 0;
  let processed = 0;
  const taglib = await getTagLib();
  await mapWithConcurrency(
    filePaths,
    BATCH_CONCURRENCY,
    async (filePath) => {
      try {
        await require$$1.promises.access(filePath, require$$1.constants.F_OK);
        const file = await taglib.open(filePath);
        try {
          const rawProperties = file.properties();
          const embeddedLyrics = file.getLyrics();
          if (embeddedLyrics.length > 0) {
            rawProperties.lyrics = [
              embeddedLyrics.map(({ text }) => text).join("\n\n")
            ];
          }
          const normalized = normalizeProperties(rawProperties);
          fileTags[filePath] = normalized;
          for (const [key, value] of Object.entries(normalized)) {
            if (Array.isArray(value)) multiValueKeys.add(key);
          }
          const pictures = file.getPictures();
          const frontCover = pictures.find((p) => p.type === "FrontCover") ?? pictures[0];
          const hasCoverArt = frontCover !== void 0;
          const picSize = hasCoverArt ? frontCover.data.length : void 0;
          if (frontCover) {
            fileArtwork[filePath] = {
              data: Buffer.from(frontCover.data).toString("base64"),
              mimeType: frontCover.mimeType
            };
          }
          if (readCount === 0) {
            Object.assign(tagSummary, normalized);
            artworkKind = hasCoverArt ? "common" : "none";
            artworkByteSize = picSize;
            if (frontCover) {
              artworkData = fileArtwork[filePath].data;
              artworkMimeType = frontCover.mimeType;
            }
          } else {
            for (const k of Object.keys(tagSummary)) {
              if (tagSummary[k] !== null && !tagValuesEqual(tagSummary[k], normalized[k]))
                tagSummary[k] = null;
            }
            for (const k of Object.keys(normalized)) {
              if (!(k in tagSummary)) tagSummary[k] = null;
            }
            if (artworkKind !== "mixed") {
              if (hasCoverArt !== (artworkKind === "common") || picSize !== artworkByteSize) {
                artworkKind = "mixed";
              }
            }
          }
          readCount += 1;
        } finally {
          file.dispose();
        }
      } catch (err) {
        failedFiles.push({
          code: err.code,
          error: err instanceof Error ? err.message : String(err),
          path: filePath
        });
      }
      processed += 1;
      onProgress?.(processed, totalCount);
    },
    signal
  );
  return {
    artworkKind,
    failedFiles,
    fileArtwork,
    fileTags,
    multiValueKeys: [...multiValueKeys],
    readCount,
    success: readCount > 0,
    tagSummary,
    totalCount,
    ...artworkData ? { artworkData, artworkMimeType } : {}
  };
}
async function writeFilesTags(filePaths, edits, removed, artworkOp, onProgress) {
  const notWritable = await checkPathsWritable(filePaths);
  const notWritableSet = new Set(notWritable.map((f) => f.path));
  const writablePaths = filePaths.filter((p) => !notWritableSet.has(p));
  const failedFiles = [...notWritable];
  if (writablePaths.length === 0) {
    return { failedFiles, success: false };
  }
  const hasEdits = Object.keys(edits).length > 0 || removed.length > 0;
  if (!hasEdits && !artworkOp) {
    return { failedFiles, success: failedFiles.length === 0 };
  }
  const taglib = await getTagLib();
  let processed = 0;
  const total = writablePaths.length;
  await mapWithConcurrency(writablePaths, BATCH_CONCURRENCY, async (path2) => {
    try {
      await taglib.edit(path2, (file) => {
        const propertyEdits = Object.entries(edits).filter(([key]) => key !== "lyrics");
        const propertyRemovals = removed.filter((key) => key !== "lyrics");
        if (propertyEdits.length > 0 || propertyRemovals.length > 0) {
          const properties = file.properties();
          for (const [key, value] of propertyEdits) {
            properties[canonicalizePropertyKey(key)] = Array.isArray(value) ? value : [value];
          }
          for (const key of propertyRemovals) {
            properties[canonicalizePropertyKey(key)] = [];
          }
          file.setProperties(properties);
        }
        if (removed.includes("lyrics")) {
          file.setLyrics([]);
        } else if (edits.lyrics !== void 0) {
          file.setLyrics([
            {
              text: Array.isArray(edits.lyrics) ? edits.lyrics.join("\n\n") : edits.lyrics
            }
          ]);
        }
        if (artworkOp?.type === "clear") {
          file.removePictures();
        } else if (artworkOp?.type === "set") {
          file.removePictures();
          file.addPicture({
            data: artworkOp.bytes,
            mimeType: artworkOp.mimeType,
            type: "FrontCover"
          });
        }
      });
    } catch (err) {
      failedFiles.push({ error: String(err), path: path2 });
    }
    processed += 1;
    onProgress?.(processed, total);
  });
  return { failedFiles, success: failedFiles.length === 0 };
}
const sendBatchProgress = (event, processed, total) => {
  event.sender.send("batch-progress", { processed, total });
};
let activeReadController = null;
require$$0.ipcMain.handle("cancel-read-song-metadata", () => {
  activeReadController?.abort();
  activeReadController = null;
});
require$$0.ipcMain.handle(
  "read-song-metadata-batch",
  async (event, filePaths) => {
    activeReadController?.abort();
    activeReadController = new AbortController();
    const { signal } = activeReadController;
    try {
      const result = await readFilesMetadataBatch(
        filePaths,
        (processed, total) => sendBatchProgress(event, processed, total),
        signal
      );
      if (signal.aborted) {
        return { artworkKind: "none", success: false };
      }
      if (!result.success) {
        return {
          artworkKind: "none",
          error: result.failedFiles[0]?.error ?? "No readable audio files in selection",
          failedFiles: result.failedFiles,
          readCount: result.readCount,
          success: false,
          totalCount: result.totalCount
        };
      }
      return {
        artworkKind: result.artworkKind,
        failedFiles: result.failedFiles.length > 0 ? result.failedFiles : void 0,
        fileArtwork: result.fileArtwork,
        fileTags: result.fileTags,
        multiValueKeys: result.multiValueKeys,
        readCount: result.readCount,
        success: true,
        tagSummary: result.tagSummary,
        totalCount: result.totalCount,
        ...result.artworkData ? {
          artworkData: result.artworkData,
          artworkMimeType: result.artworkMimeType
        } : {}
      };
    } catch (err) {
      return { artworkKind: "none", error: String(err), success: false };
    } finally {
      activeReadController = null;
    }
  }
);
require$$0.ipcMain.handle(
  "write-song-tags-batch",
  async (event, filePaths, edits, removed, artworkOp) => {
    try {
      const result = await writeFilesTags(
        filePaths,
        edits,
        removed,
        artworkOp,
        (processed, total) => sendBatchProgress(event, processed, total)
      );
      if (!result.success) {
        return {
          error: result.failedFiles[0]?.error,
          failedFiles: result.failedFiles,
          success: false
        };
      }
      return { success: true };
    } catch (err) {
      return { error: String(err), success: false };
    }
  }
);
require$$0.ipcMain.handle("read-local-image", async (_event, filePath) => {
  try {
    const { data, mimeType } = await readLocalImageFile(filePath);
    return { data, mimeType, success: true };
  } catch (err) {
    return { error: String(err), success: false };
  }
});
if (process.platform === "linux") {
  Promise.resolve().then(() => require("./linux-9D6lU-xu.js"));
} else if (process.platform === "darwin") {
  Promise.resolve().then(() => require("./darwin-BOkG5Zhx.js"));
} else if (process.platform === "win32") {
  Promise.resolve().then(() => require("./win32-B3hlHku7.js"));
}
if (process$1.env.NODE_ENV === "development") {
  process$1.env.PORT || 4343;
}
const hotkeyToElectronAccelerator = (hotkey) => {
  let accelerator = hotkey;
  const replacements = {
    arrowdown: "Down",
    arrowleft: "Left",
    arrowright: "Right",
    arrowup: "Up",
    mod: "CmdOrCtrl",
    numpad: "num",
    numpadadd: "numadd",
    numpaddecimal: "numdec",
    numpaddivide: "numdiv",
    numpadenter: "numenter",
    numpadmultiply: "nummult",
    numpadsubtract: "numsub"
  };
  Object.keys(replacements).forEach((key) => {
    accelerator = accelerator.replace(key, replacements[key]);
  });
  return accelerator;
};
const DEFAULT_WINDOW_BOUNDS = { height: 900, width: 1440 };
const isFiniteNumber = (value) => {
  return typeof value === "number" && Number.isFinite(value);
};
const isOffScreen = (bounds, workArea) => {
  return bounds.x > workArea.x + workArea.width || bounds.x < workArea.x || bounds.y < workArea.y || bounds.y > workArea.y + workArea.height;
};
const clampWindowBoundsToDisplay = (bounds, workArea) => {
  return {
    height: Math.min(Math.max(bounds.height, 1), workArea.height),
    width: Math.min(Math.max(bounds.width, 1), workArea.width),
    x: bounds.x,
    y: bounds.y
  };
};
const resolveWindowBounds = (saved, workArea) => {
  if (!saved || !isFiniteNumber(saved.width) || !isFiniteNumber(saved.height)) {
    return { ...DEFAULT_WINDOW_BOUNDS };
  }
  if (saved.width < 1 || saved.height < 1) {
    return { ...DEFAULT_WINDOW_BOUNDS };
  }
  const width = Math.min(saved.width, workArea.width);
  const height = Math.min(saved.height, workArea.height);
  if (!isFiniteNumber(saved.x) || !isFiniteNumber(saved.y) || isOffScreen({ x: saved.x, y: saved.y }, workArea)) {
    if (saved.width >= workArea.width || saved.height >= workArea.height) {
      return { ...DEFAULT_WINDOW_BOUNDS };
    }
    return { height, width };
  }
  return { height, width, x: saved.x, y: saved.y };
};
require$$0.protocol.registerSchemesAsPrivileged([
  {
    privileges: {
      bypassCSP: true,
      corsEnabled: true,
      // Downloads are streamed to the audio element over this scheme, which
      // needs the media privileges on top of the font one.
      stream: true,
      supportFetchAPI: true
    },
    scheme: "feishin"
  }
]);
process.on("uncaughtException", (error) => {
  log.error("Error in main process", error);
});
if (store.get("ignore_ssl")) {
  require$$0.app.commandLine.appendSwitch("ignore-certificate-errors");
}
if (isLinux() && !process.argv.some((a) => a.startsWith("--password-store="))) {
  const passwordStore = store.get("password_store", "gnome-libsecret");
  require$$0.app.commandLine.appendSwitch("password-store", passwordStore);
}
let mainWindow = null;
let tray = null;
let exitFromTray = false;
let forceQuit = false;
let powerSaveBlockerId = null;
let menuBuilder = null;
let currentPlaybackStatus = PlayerStatus.PAUSED;
let currentPrivateMode = false;
let currentRepeatMode = PlayerRepeat.NONE;
let currentSidebarCollapsed = false;
let currentShuffleEnabled = false;
require$$0.app.on("before-quit", () => {
  forceQuit = true;
  log.info("App quitting", { reason: exitFromTray ? "tray" : "before-quit" });
});
let playbackMenuAccelerators = {};
let inputFocused = false;
require$$0.ipcMain.on("input-focus-state", (_event, focused) => {
  const next = !!focused;
  if (inputFocused === next) return;
  inputFocused = next;
  if (isMacOS()) {
    updateMainMenu();
  }
});
if (process.env.NODE_ENV === "production") {
  import("source-map-support").then((sourceMapSupport) => {
    sourceMapSupport.install();
  });
}
const isDevelopment = process.env.NODE_ENV === "development" || process.env.DEBUG_PROD === "true";
if (isDevelopment) {
  import("electron-debug").then((electronDebug) => {
    electronDebug.default();
  });
}
const installExtensions = async () => {
  Promise.resolve().then(() => require("./index-CG-YsCyp.js")).then((n) => n.index).then((installer) => {
    const forceDownload = !!process.env.UPGRADE_EXTENSIONS;
    const extensions = ["REACT_DEVELOPER_TOOLS", "REDUX_DEVTOOLS"];
    installer.installExtension(
      extensions.map((name2) => installer[name2]),
      { forceDownload }
    ).then((installedExtensions) => {
      log.info(`Installed extension: ${installedExtensions}`);
    }).catch(() => {
    });
  });
};
const userDataPath = require$$0.app.getPath("userData");
if (isDevelopment) {
  const devUserDataPath = `${userDataPath}-dev`;
  require$$0.app.setPath("userData", devUserDataPath);
}
const RESOURCES_PATH = require$$0.app.isPackaged ? path$1.join(path$1.dirname(require$$0.app.getAppPath()), "assets") : path$1.join(__dirname, "../../assets");
const getAssetPath = (...paths) => {
  return path$1.join(RESOURCES_PATH, ...paths);
};
const getMainWindow = () => {
  return mainWindow;
};
const hideMainWindowToTray = () => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.setSkipTaskbar(true);
  mainWindow.hide();
};
const showMainWindow = () => {
  if (!mainWindow || mainWindow.isDestroyed()) {
    void createWindow(false);
    return;
  }
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.setSkipTaskbar(false);
  mainWindow.show();
  mainWindow.focus();
  createWinThumbarButtons();
};
const getMainMenuState = () => ({
  accelerators: playbackMenuAccelerators,
  inputFocused,
  playbackStatus: currentPlaybackStatus,
  privateMode: currentPrivateMode,
  repeatMode: currentRepeatMode,
  shuffleEnabled: currentShuffleEnabled,
  sidebarCollapsed: currentSidebarCollapsed
});
const rebuildMainMenu = () => {
  if (!menuBuilder || !mainWindow) return;
  menuBuilder.buildMenu(getMainMenuState());
  if (process.platform !== "darwin") {
    require$$0.Menu.setApplicationMenu(null);
  }
};
const updateMainMenu = () => {
  if (!menuBuilder || !mainWindow) return;
  menuBuilder.updateMenu(getMainMenuState());
};
const sendToastToRenderer = ({
  message,
  type
}) => {
  getMainWindow()?.webContents.send("toast-from-main", {
    message,
    type
  });
};
const createWinThumbarButtons = () => {
  if (isWindows()) {
    getMainWindow()?.setThumbarButtons([
      {
        click: () => getMainWindow()?.webContents.send("renderer-player-previous"),
        icon: require$$0.nativeImage.createFromPath(getAssetPath("skip-previous.png")),
        tooltip: "Previous Track"
      },
      {
        click: () => getMainWindow()?.webContents.send("renderer-player-play-pause"),
        icon: require$$0.nativeImage.createFromPath(getAssetPath("play-circle.png")),
        tooltip: "Play/Pause"
      },
      {
        click: () => getMainWindow()?.webContents.send("renderer-player-next"),
        icon: require$$0.nativeImage.createFromPath(getAssetPath("skip-next.png")),
        tooltip: "Next Track"
      }
    ]);
  }
};
const createTray = () => {
  let trayIcon;
  if (isMacOS()) {
    const iconPath = getAssetPath("icons/IconTemplate.png");
    const icon = require$$0.nativeImage.createFromPath(iconPath);
    icon.setTemplateImage(true);
    trayIcon = icon;
  } else if (isLinux()) {
    trayIcon = getAssetPath("icons/icon.png");
  } else {
    trayIcon = getAssetPath("icons/icon.ico");
  }
  tray = new require$$0.Tray(trayIcon);
  const contextMenu = require$$0.Menu.buildFromTemplate([
    {
      click: () => {
        getMainWindow()?.webContents.send("renderer-player-play-pause");
      },
      label: "Play/Pause"
    },
    {
      click: () => {
        getMainWindow()?.webContents.send("renderer-player-next");
      },
      label: "Next Track"
    },
    {
      click: () => {
        getMainWindow()?.webContents.send("renderer-player-previous");
      },
      label: "Previous Track"
    },
    {
      click: () => {
        getMainWindow()?.webContents.send("renderer-player-stop");
      },
      label: "Stop"
    },
    {
      type: "separator"
    },
    {
      click: () => {
        if (mainWindow === null) createWindow(false);
        else {
          showMainWindow();
        }
      },
      label: "Open main window"
    },
    {
      click: () => {
        exitFromTray = true;
        require$$0.app.quit();
      },
      label: "Quit"
    }
  ]);
  if (!isMacOS()) {
    tray.on("click", () => {
      if (store.get("window_minimize_to_tray") && mainWindow?.isVisible()) {
        hideMainWindowToTray();
      } else {
        showMainWindow();
      }
    });
  }
  tray.setToolTip("Sleeping Cat");
  tray.setContextMenu(contextMenu);
};
const validateUrl = (url) => {
  return url.startsWith("http://") || url.startsWith("https://");
};
async function createWindow(first = true) {
  if (isDevelopment) {
    await installExtensions().catch((error) => log.error(error));
  }
  const nativeFrame = store.get("window_window_bar_style", "linux") === "linux";
  store.set("window_has_frame", nativeFrame);
  const nativeFrameConfig = {
    linux: {
      autoHideMenuBar: true,
      frame: true
    },
    macOS: {
      autoHideMenuBar: true,
      frame: true,
      titleBarStyle: "default",
      trafficLightPosition: { x: 10, y: 10 }
    },
    windows: {
      autoHideMenuBar: true,
      frame: true
    }
  };
  const savedBounds = store.get("bounds");
  const workArea = (savedBounds && Number.isFinite(savedBounds.x) && Number.isFinite(savedBounds.y) ? require$$0.screen.getDisplayMatching(savedBounds) : require$$0.screen.getPrimaryDisplay()).workArea;
  const windowBounds = resolveWindowBounds(savedBounds, workArea);
  if (savedBounds && (windowBounds.width !== savedBounds.width || windowBounds.height !== savedBounds.height)) {
    log.warn("Clamped window bounds to display", {
      saved: savedBounds,
      windowBounds,
      workArea
    });
  }
  mainWindow = new require$$0.BrowserWindow({
    autoHideMenuBar: true,
    frame: false,
    icon: isWindows() ? getAssetPath("icons/icon.ico") : getAssetPath("icons/icon.png"),
    minHeight: 120,
    minWidth: 480,
    show: false,
    webPreferences: {
      allowRunningInsecureContent: !!store.get("ignore_ssl"),
      backgroundThrottling: false,
      contextIsolation: true,
      devTools: true,
      nodeIntegration: false,
      preload: path$1.join(__dirname, "../preload/index.js"),
      sandbox: true,
      webSecurity: !store.get("ignore_cors")
    },
    ...nativeFrame && isLinux() && nativeFrameConfig.linux,
    ...nativeFrame && isMacOS() && nativeFrameConfig.macOS,
    ...nativeFrame && isWindows() && nativeFrameConfig.windows,
    ...DEFAULT_WINDOW_BOUNDS,
    ...windowBounds
  });
  electronLocalShortcut.register(mainWindow, "Ctrl+Shift+I", () => {
    mainWindow?.webContents.openDevTools();
  });
  require$$0.ipcMain.on("window-dev-tools", () => {
    mainWindow?.webContents.openDevTools();
  });
  require$$0.ipcMain.on("window-maximize", () => {
    mainWindow?.maximize();
  });
  require$$0.ipcMain.on("window-unmaximize", () => {
    mainWindow?.unmaximize();
  });
  require$$0.ipcMain.on("window-minimize", () => {
    if (store.get("window_minimize_to_tray") === true) {
      log.info("Main window minimized to tray");
      hideMainWindowToTray();
    } else {
      mainWindow?.minimize();
    }
  });
  require$$0.ipcMain.on("window-close", () => {
    mainWindow?.close();
  });
  require$$0.ipcMain.on("window-quit", () => {
    log.info("App quitting", { reason: "window-quit" });
    shutdownServer();
    mainWindow?.close();
    require$$0.app.exit();
  });
  require$$0.ipcMain.handle("window-clear-cache", async () => {
    return mainWindow?.webContents.session.clearCache();
  });
  require$$0.ipcMain.on("app-restart", () => {
    if (process.env.APPIMAGE) {
      require$$0.app.exit();
      require$$0.app.relaunch({
        args: process.argv.slice(1).concat(["--appimage-extract-and-run"]),
        execPath: process.env.APPIMAGE
      });
      require$$0.app.exit(0);
    } else {
      require$$0.app.relaunch();
      require$$0.app.exit(0);
    }
  });
  require$$0.ipcMain.on("global-media-keys-enable", () => {
    enableMediaKeys(mainWindow);
  });
  require$$0.ipcMain.on("global-media-keys-disable", () => {
    disableMediaKeys();
  });
  const globalMediaKeysEnabled = store.get("global_media_hotkeys", true);
  if (globalMediaKeysEnabled) {
    enableMediaKeys(mainWindow);
  }
  const startWindowMinimized = store.get("window_start_minimized", false);
  mainWindow.on("ready-to-show", () => {
    if (!mainWindow) {
      throw new Error('"mainWindow" is not defined');
    }
    if (!first || !startWindowMinimized) {
      const maximized = store.get("maximized");
      const fullScreen = store.get("fullscreen");
      if (maximized) {
        mainWindow.maximize();
      }
      if (fullScreen) {
        mainWindow.setFullScreen(true);
      }
      mainWindow.show();
      createWinThumbarButtons();
    }
    log.info("Main window created", { startMinimized: startWindowMinimized && first });
  });
  mainWindow.webContents.on("render-process-gone", (_event, details) => {
    log.error("Renderer process gone", {
      exitCode: details.exitCode,
      reason: details.reason
    });
  });
  mainWindow.webContents.on("unresponsive", () => {
    log.error("Renderer process unresponsive");
  });
  mainWindow.on("swipe", (_event, direction) => {
    if (direction === "right" && mainWindow?.webContents.navigationHistory.canGoForward()) {
      mainWindow.webContents.navigationHistory.goForward();
    } else if (direction === "left" && mainWindow?.webContents.navigationHistory.canGoBack()) {
      mainWindow.webContents.navigationHistory.goBack();
    }
  });
  mainWindow.on("closed", () => {
    log.info("Main window closed");
    require$$0.ipcMain.removeHandler("window-clear-cache");
    mainWindow = null;
  });
  mainWindow.on("close", (event) => {
    if (mainWindow) {
      const bounds = mainWindow.getNormalBounds();
      store.set(
        "bounds",
        clampWindowBoundsToDisplay(bounds, require$$0.screen.getDisplayMatching(bounds).workArea)
      );
      store.set("maximized", mainWindow.isMaximized());
      store.set("fullscreen", mainWindow.isFullScreen());
    }
    if (!exitFromTray && store.get("window_exit_to_tray")) {
      event.preventDefault();
      log.info("Main window hidden to tray");
      hideMainWindowToTray();
    }
    if (forceQuit) {
      log.info("App quitting", { reason: "forceQuit" });
      require$$0.app.exit();
    }
  });
  mainWindow.on("minimize", () => {
    if (store.get("window_minimize_to_tray") === true) {
      log.info("Main window minimized to tray");
      setImmediate(() => {
        hideMainWindowToTray();
      });
    }
  });
  if (isWindows()) {
    require$$0.app.setAppUserModelId("org.kingofbansieon.sleepingcat");
  }
  menuBuilder = new MenuBuilder(mainWindow, showMainWindow);
  rebuildMainMenu();
  mainWindow.webContents.setWindowOpenHandler((edata) => {
    if (validateUrl(edata.url)) {
      require$$0.shell.openExternal(edata.url);
    }
    return { action: "deny" };
  });
  mainWindow.webContents.session.setDisplayMediaRequestHandler((_request, callback) => {
    if (!canHandleVisualizerDisplayMedia()) {
      callback({});
      return;
    }
    if (!isMacOS()) {
      callback({ audio: "loopback" });
      return;
    }
    require$$0.desktopCapturer.getSources({ thumbnailSize: { height: 0, width: 0 }, types: ["screen"] }).then((sources) => {
      const source = sources[0];
      if (!source) {
        callback({});
        return;
      }
      callback({ audio: "loopback", video: source });
    }).catch((err) => {
      log.warn("desktopCapturer.getSources failed", err);
      callback({});
    });
  });
  const theme = store.get("theme");
  require$$0.nativeTheme.themeSource = theme || "dark";
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (validateUrl(details.url)) {
      require$$0.shell.openExternal(details.url);
    }
    return { action: "deny" };
  });
  if (utils.is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(path$1.join(__dirname, "../renderer/index.html"));
  }
}
const enableMediaSession = store.get("mediaSession", false);
const playbackType = store.get("playbackType", PlayerType.WEB);
const shouldDisableMediaFeatures = isLinux() || !enableMediaSession || playbackType !== PlayerType.WEB;
const chromiumDisabledFeatures = [];
if (isLinux()) {
  chromiumDisabledFeatures.push("WaylandFractionalScaleV1");
}
if (shouldDisableMediaFeatures) {
  chromiumDisabledFeatures.push("HardwareMediaKeyHandling", "MediaSessionService");
}
if (chromiumDisabledFeatures.length > 0) {
  require$$0.app.commandLine.appendSwitch("disable-features", chromiumDisabledFeatures.join(","));
}
require$$0.app.commandLine.appendSwitch("gtk-version", "3");
require$$0.app.commandLine.appendSwitch("js-flags", "--expose-gc");
const getMenuAccelerator = (data, action) => {
  const hotkey = data[action]?.hotkey;
  if (!hotkey) return void 0;
  return hotkeyToElectronAccelerator(hotkey);
};
const HOTKEY_ACTIONS = {
  [
    "globalSearch"
    /* GLOBAL_SEARCH */
  ]: () => {
  },
  [
    "localSearch"
    /* LOCAL_SEARCH */
  ]: () => {
  },
  [
    "volumeMute"
    /* MUTE */
  ]: () => getMainWindow()?.webContents.send("renderer-player-volume-mute"),
  [
    "next"
    /* NEXT */
  ]: () => getMainWindow()?.webContents.send("renderer-player-next"),
  [
    "nextAlbum"
    /* NEXT_ALBUM */
  ]: () => getMainWindow()?.webContents.send("renderer-player-next-album"),
  [
    "pause"
    /* PAUSE */
  ]: () => getMainWindow()?.webContents.send("renderer-player-pause"),
  [
    "play"
    /* PLAY */
  ]: () => getMainWindow()?.webContents.send("renderer-player-play"),
  [
    "playPause"
    /* PLAY_PAUSE */
  ]: () => getMainWindow()?.webContents.send("renderer-player-play-pause"),
  [
    "previous"
    /* PREVIOUS */
  ]: () => getMainWindow()?.webContents.send("renderer-player-previous"),
  [
    "previousAlbum"
    /* PREVIOUS_ALBUM */
  ]: () => getMainWindow()?.webContents.send("renderer-player-previous-album"),
  [
    "toggleShuffle"
    /* SHUFFLE */
  ]: () => getMainWindow()?.webContents.send("renderer-player-toggle-shuffle"),
  [
    "skipBackward"
    /* SKIP_BACKWARD */
  ]: () => getMainWindow()?.webContents.send("renderer-player-skip-backward"),
  [
    "skipForward"
    /* SKIP_FORWARD */
  ]: () => getMainWindow()?.webContents.send("renderer-player-skip-forward"),
  [
    "stop"
    /* STOP */
  ]: () => getMainWindow()?.webContents.send("renderer-player-stop"),
  [
    "toggleFullscreenPlayer"
    /* TOGGLE_FULLSCREEN_PLAYER */
  ]: () => {
  },
  [
    "toggleQueue"
    /* TOGGLE_QUEUE */
  ]: () => {
  },
  [
    "toggleRepeat"
    /* TOGGLE_REPEAT */
  ]: () => getMainWindow()?.webContents.send("renderer-player-toggle-repeat"),
  [
    "volumeDown"
    /* VOLUME_DOWN */
  ]: () => getMainWindow()?.webContents.send("renderer-player-volume-down"),
  [
    "volumeUp"
    /* VOLUME_UP */
  ]: () => getMainWindow()?.webContents.send("renderer-player-volume-up")
};
require$$0.ipcMain.on(
  "set-global-shortcuts",
  (_event, data) => {
    require$$0.globalShortcut.unregisterAll();
    for (const shortcut of Object.keys(data)) {
      const isGlobalHotkey = data[shortcut].isGlobal;
      const isValidHotkey = data[shortcut].hotkey && data[shortcut].hotkey !== "";
      if (isGlobalHotkey && isValidHotkey) {
        const accelerator = hotkeyToElectronAccelerator(
          data[shortcut].hotkey
        );
        require$$0.globalShortcut.register(accelerator, () => {
          HOTKEY_ACTIONS[shortcut]();
        });
      }
    }
    playbackMenuAccelerators = {
      globalSearch: getMenuAccelerator(
        data,
        "globalSearch"
        /* GLOBAL_SEARCH */
      ),
      next: getMenuAccelerator(
        data,
        "next"
        /* NEXT */
      ),
      pause: getMenuAccelerator(
        data,
        "pause"
        /* PAUSE */
      ),
      play: getMenuAccelerator(
        data,
        "play"
        /* PLAY */
      ),
      playPause: getMenuAccelerator(
        data,
        "playPause"
        /* PLAY_PAUSE */
      ),
      previous: getMenuAccelerator(
        data,
        "previous"
        /* PREVIOUS */
      ),
      repeat: getMenuAccelerator(
        data,
        "toggleRepeat"
        /* TOGGLE_REPEAT */
      ),
      seekBackward: getMenuAccelerator(
        data,
        "skipBackward"
        /* SKIP_BACKWARD */
      ),
      seekForward: getMenuAccelerator(
        data,
        "skipForward"
        /* SKIP_FORWARD */
      ),
      shuffle: getMenuAccelerator(
        data,
        "toggleShuffle"
        /* SHUFFLE */
      ),
      stop: getMenuAccelerator(
        data,
        "stop"
        /* STOP */
      ),
      volumeDown: getMenuAccelerator(
        data,
        "volumeDown"
        /* VOLUME_DOWN */
      ),
      volumeUp: getMenuAccelerator(
        data,
        "volumeUp"
        /* VOLUME_UP */
      )
    };
    if (isMacOS()) {
      rebuildMainMenu();
    }
    const globalMediaKeysEnabled = store.get("global_media_hotkeys", true);
    if (globalMediaKeysEnabled) {
      enableMediaKeys(mainWindow);
    }
  }
);
require$$0.ipcMain.handle("power-save-blocker-start", (_event, { full }) => {
  if (powerSaveBlockerId !== null) {
    return powerSaveBlockerId;
  }
  powerSaveBlockerId = require$$0.powerSaveBlocker.start(
    full ? "prevent-display-sleep" : "prevent-app-suspension"
  );
  return powerSaveBlockerId;
});
require$$0.ipcMain.handle("power-save-blocker-stop", () => {
  if (powerSaveBlockerId !== null) {
    const stopped = require$$0.powerSaveBlocker.stop(powerSaveBlockerId);
    powerSaveBlockerId = null;
    return stopped;
  }
  return false;
});
require$$0.ipcMain.handle("power-save-blocker-is-started", () => {
  return powerSaveBlockerId !== null && require$$0.powerSaveBlocker.isStarted(powerSaveBlockerId);
});
require$$0.app.on("window-all-closed", () => {
  require$$0.globalShortcut.unregisterAll();
  if (isMacOS()) {
    mainWindow = null;
  } else {
    require$$0.app.quit();
  }
});
const FONT_HEADERS = /* @__PURE__ */ new Set([
  "font/collection",
  "font/otf",
  "font/sfnt",
  "font/ttf",
  "font/woff",
  "font/woff2"
]);
const bytesToInt = (array, length) => {
  let value = 0;
  for (let i = 0; i < length; i++) {
    value = (value << 8) + array[i];
  }
  return value;
};
const FONT_FOUR_BYTE_MAGIC_NUMBERS = /* @__PURE__ */ new Set([
  1330926671,
  // font/otf
  2001684018,
  // font/woff2
  2001684038
  // font/woff
]);
const FONT_FIVE_BYTE_MAGIC_NUMBERS = /* @__PURE__ */ new Set([
  16777216
  // ttf, collection, sfnt
]);
const singleInstance = isDevelopment ? true : require$$0.app.requestSingleInstanceLock();
if (!singleInstance) {
  require$$0.app.quit();
} else {
  require$$0.app.on("second-instance", () => {
    if (mainWindow) {
      showMainWindow();
    }
  });
  require$$0.app.whenReady().then(() => {
    log.info("App ready", {
      arch: process.arch,
      electron: process.versions.electron,
      ignoreCors: !!store.get("ignore_cors"),
      ignoreSsl: !!store.get("ignore_ssl"),
      platform: process.platform,
      version: packageJson.version
    });
    require$$0.protocol.handle("feishin", async (request) => {
      const requestedUrl = new URL(request.url);
      if (requestedUrl.hostname === "cover") {
        const key = decodeURIComponent(requestedUrl.pathname.replace(/^\//, ""));
        return serveOfflineCover(key);
      }
      if (requestedUrl.hostname === "offline") {
        const key = decodeURIComponent(requestedUrl.pathname.replace(/^\//, ""));
        return serveOfflineFile(key, request.headers.get("range"));
      }
      const filePath = store.get("local_font_path");
      if (typeof filePath !== "string") {
        getMainWindow()?.webContents.send("custom-font-error", filePath);
        return new Response(null, {
          status: 403,
          statusText: "Forbidden"
        });
      }
      const response = await require$$0.net.fetch("file:" + filePath);
      const contentType = response.headers.get("content-type");
      if (contentType && FONT_HEADERS.has(contentType)) {
        return response;
      }
      const payload = await response.arrayBuffer();
      const magicNumber = new Uint8Array(payload.slice(0, 5));
      const fiveHex = bytesToInt(magicNumber, 5);
      const fourHex = bytesToInt(magicNumber, 4);
      if (FONT_FIVE_BYTE_MAGIC_NUMBERS.has(fiveHex) || FONT_FOUR_BYTE_MAGIC_NUMBERS.has(fourHex)) {
        return new Response(payload, {
          headers: response.headers
        });
      }
      getMainWindow()?.webContents.send("custom-font-error", filePath);
      return new Response(null, {
        status: 403,
        statusText: "Forbidden"
      });
    });
    const ALLOWED_PERMISSIONS = /* @__PURE__ */ new Set([
      "local-fonts",
      "local-network",
      "local-network-access",
      "loopback-network"
    ]);
    require$$0.session.defaultSession.setPermissionCheckHandler(
      (_wc, permission) => ALLOWED_PERMISSIONS.has(permission)
    );
    require$$0.session.defaultSession.setPermissionRequestHandler(
      (_wc, permission, callback) => callback(ALLOWED_PERMISSIONS.has(permission))
    );
    require$$0.session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          "Content-Security-Policy": [
            "script-src 'self' 'wasm-unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; media-src 'self' feishin: http: https: data: blob:; img-src 'self' feishin: http: https: data: blob:; connect-src 'self' http: https: ws: wss:; default-src 'self';"
          ]
        }
      });
    });
    createWindow();
    if (store.get("window_enable_tray", true)) {
      createTray();
    }
    require$$0.app.on("activate", () => {
      if (mainWindow === null) createWindow(false);
      else if (!mainWindow.isVisible() || mainWindow.isMinimized()) {
        showMainWindow();
      }
    });
  }).catch((error) => log.error(error));
}
if (!require$$0.ipcMain.eventNames().includes("open-item")) {
  require$$0.ipcMain.handle("open-item", async (_event, path2) => {
    return new Promise((resolve, reject) => {
      require$$1.access(path2, require$$1.constants.F_OK, (error) => {
        if (error) {
          reject(error);
          return;
        }
        require$$0.shell.showItemInFolder(path2);
        resolve();
      });
    });
  });
}
if (!require$$0.ipcMain.eventNames().includes("open-application-directory")) {
  require$$0.ipcMain.handle("open-application-directory", async () => {
    const userDataPath2 = require$$0.app.getPath("userData");
    require$$0.shell.openPath(userDataPath2);
  });
}
require$$0.ipcMain.on("update-playback", (_event, status) => {
  currentPlaybackStatus = status;
  if (!isMacOS()) return;
  updateMainMenu();
});
require$$0.ipcMain.on("update-repeat", (_event, repeat) => {
  currentRepeatMode = repeat;
  if (!isMacOS()) return;
  updateMainMenu();
});
require$$0.ipcMain.on("update-shuffle", (_event, shuffle) => {
  currentShuffleEnabled = shuffle;
  if (!isMacOS()) return;
  updateMainMenu();
});
require$$0.ipcMain.on("update-private-mode", (_event, privateMode) => {
  currentPrivateMode = privateMode;
  if (!isMacOS()) return;
  updateMainMenu();
});
require$$0.ipcMain.on("update-sidebar-collapsed", (_event, collapsedSidebar) => {
  currentSidebarCollapsed = collapsedSidebar;
  if (!isMacOS()) return;
  updateMainMenu();
});
exports.PlayerRepeat = PlayerRepeat;
exports.PlayerStatus = PlayerStatus;
exports.getMainWindow = getMainWindow;
exports.sendToastToRenderer = sendToastToRenderer;
exports.showMainWindow = showMainWindow;
//# sourceMappingURL=index.js.map

"use strict";
const require$$0 = require("electron");
const index = require("./index.js");
let currentStatus = index.PlayerStatus.PAUSED;
const updateDockMenu = () => {
  if (!require$$0.app.dock) return;
  const isPlaying = currentStatus === index.PlayerStatus.PLAYING;
  const dockMenu = require$$0.Menu.buildFromTemplate([
    {
      click: () => {
        index.getMainWindow()?.webContents.send("renderer-player-play-pause");
      },
      label: isPlaying ? "Pause" : "Play"
    },
    {
      type: "separator"
    },
    {
      click: () => {
        index.getMainWindow()?.webContents.send("renderer-player-next");
      },
      label: "Next"
    },
    {
      click: () => {
        index.getMainWindow()?.webContents.send("renderer-player-previous");
      },
      label: "Previous"
    },
    {
      type: "separator"
    },
    {
      click: () => {
        index.getMainWindow()?.webContents.send("renderer-player-stop");
      },
      label: "Stop"
    }
  ]);
  require$$0.app.dock.setMenu(dockMenu);
};
require$$0.ipcMain.on("update-playback", (_event, status) => {
  currentStatus = status;
  updateDockMenu();
});
require$$0.app.whenReady().then(() => {
  updateDockMenu();
});
//# sourceMappingURL=darwin-BOkG5Zhx.js.map

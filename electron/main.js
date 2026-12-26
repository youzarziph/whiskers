const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const { createTabManager, HOME_URL } = require("./tabs");

let win;
let tabManager;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: "#0b0b0f",
    title: "Whiskers",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js"),
    },
  });
  win.loadFile(path.join(__dirname, "..", "renderer", "index.html"));

  tabManager = createTabManager(win);
  win.on("resize", () => tabManager.layout());

  // Create the first tab only once the interface has loaded,
  // so the sidebar can receive the tab list.
  win.webContents.on("did-finish-load", () => {
    if (!tabManager.hasTabs()) {
      tabManager.createTab(HOME_URL);
    } else {
      tabManager.sendTabs();
      tabManager.sendNavState();
    }
  });
}

// Commands coming from the interface.
ipcMain.on("navigate", (_event, input) => tabManager?.navigate(input));
ipcMain.on("go-back", () => tabManager?.goBack());
ipcMain.on("go-forward", () => tabManager?.goForward());
ipcMain.on("reload", () => tabManager?.reload());
ipcMain.on("new-tab", () => tabManager?.createTab());
ipcMain.on("switch-tab", (_event, id) => tabManager?.switchTab(id));
ipcMain.on("close-tab", (_event, id) => tabManager?.closeTab(id));

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
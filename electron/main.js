const { app, BrowserWindow, ipcMain } = require("electron");
const { createTabManager, HOME_URL } = require("./tabs");
const { createLayout } = require("./layout");
const { createSettings } = require("./settings");
const { installMenu } = require("./menu");

let win;
let ui;
let tabManager;
let settings;

function togglePin() {
  settings.set({ pinned: !settings.get().pinned });
  ui.applySettings();
  tabManager.layout();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: "#0a0a0b",
    title: "Whiskers",
    autoHideMenuBar: true,
  });

  settings = createSettings();
  ui = createLayout(win, settings);
  tabManager = createTabManager(win, ui);

  win.on("resize", () => {
    ui.relayout();
    tabManager.layout();
  });

  // The sidebar and toolbar load first; the first tab opens once one is ready.
  // This also runs when the second one finishes, which resends the current state.
  ui.onReady(() => {
    if (!tabManager.hasTabs()) {
      tabManager.createTab(HOME_URL);
    } else {
      tabManager.sendTabs();
      tabManager.sendNavState();
    }
  });
  ui.start();

  installMenu({
    newTab: () => tabManager.createTab(),
    closeTab: () => tabManager.closeActiveTab(),
    cycleTab: (direction) => tabManager.cycleTab(direction),
    focusAddress: () => ui.focusAddress(),
    goBack: () => tabManager.goBack(),
    goForward: () => tabManager.goForward(),
    reload: () => tabManager.reload(),
    togglePin,
  });
}

// Commands from the sidebar and toolbar. Web pages have no bridge, so
// websites can never send these.
ipcMain.on("navigate", (_event, input) => tabManager?.navigate(input));
ipcMain.on("go-back", () => tabManager?.goBack());
ipcMain.on("go-forward", () => tabManager?.goForward());
ipcMain.on("reload", () => tabManager?.reload());
ipcMain.on("new-tab", () => tabManager?.createTab());
ipcMain.on("switch-tab", (_event, id) => tabManager?.switchTab(id));
ipcMain.on("close-tab", (_event, id) => tabManager?.closeTab(id));

ipcMain.on("set-settings", (_event, patch) => {
  if (!settings || typeof patch !== "object" || patch === null) return;
  settings.set(patch);
  ui.applySettings();
  tabManager.layout();
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
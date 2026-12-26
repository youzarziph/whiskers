const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("whiskers", {
  navigate: (input) => ipcRenderer.send("navigate", input),
  goBack: () => ipcRenderer.send("go-back"),
  goForward: () => ipcRenderer.send("go-forward"),
  reload: () => ipcRenderer.send("reload"),
    onUrlChanged: (callback) =>
    ipcRenderer.on("url-changed", (_event, url) => callback(url)),
  onNavState: (callback) =>
    ipcRenderer.on("nav-state", (_event, state) => callback(state)),
    newTab: () => ipcRenderer.send("new-tab"),
  switchTab: (id) => ipcRenderer.send("switch-tab", id),
  closeTab: (id) => ipcRenderer.send("close-tab", id),
  onTabsUpdated: (callback) =>
    ipcRenderer.on("tabs-updated", (_event, state) => callback(state)),
    setSettings: (patch) => ipcRenderer.send("set-settings", patch),
  onSettings: (callback) =>
    ipcRenderer.on("settings-changed", (_event, settings) => callback(settings)),
  onFocusAddress: (callback) =>
    ipcRenderer.on("focus-address", () => callback()),
});

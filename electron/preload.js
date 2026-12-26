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
});
const { app, BrowserWindow, WebContentsView, ipcMain } = require("electron");
const path = require("path");

const TOOLBAR_HEIGHT = 52; // must match --toolbar-height in styles.css
const HOME_URL = "https://duckduckgo.com";

let win;
let view;

// Turn what the user typed into a loadable URL.
function normalizeInput(input) {
  const text = String(input).trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) return text;
  if (!text.includes(" ") && text.includes(".")) return "https://" + text;
  return "https://duckduckgo.com/?q=" + encodeURIComponent(text);
}

// Keep the page view filling everything below the toolbar.
function layoutView() {
  const [width, height] = win.getContentSize();
  view.setBounds({
    x: 0,
    y: TOOLBAR_HEIGHT,
    width,
    height: Math.max(height - TOOLBAR_HEIGHT, 0),
  });
}

function sendUrl(url) {
  win.webContents.send("url-changed", url);
}

function sendNavState() {
  const history = view.webContents.navigationHistory;
  win.webContents.send("nav-state", {
    canGoBack: history.canGoBack(),
    canGoForward: history.canGoForward(),
  });
}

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

  // The page view: a real Chromium view, not an iframe.
  view = new WebContentsView({
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  win.contentView.addChildView(view);
  layoutView();
  win.on("resize", layoutView);

  // Open links that want a new window in this same view (for now).
  view.webContents.setWindowOpenHandler(({ url }) => {
    view.webContents.loadURL(url).catch(() => {});
    return { action: "deny" };
  });

  // Keep the address bar in sync with the page.
    const onNavigated = (_event, url) => {
    sendUrl(url);
    sendNavState();
  };
  view.webContents.on("did-navigate", onNavigated);
  view.webContents.on("did-navigate-in-page", onNavigated);
    view.webContents.on("did-fail-load", (_event, code, description, url, isMainFrame) => {
    if (isMainFrame) console.log("Page failed to load:", url, code, description);
  });

  // Once the toolbar has loaded, give it the current address and button state.
  win.webContents.on("did-finish-load", () => {
    sendUrl(view.webContents.getURL());
    sendNavState();
  });
  view.webContents.loadURL(HOME_URL).catch(() => {});
}

// Commands coming from the toolbar.
ipcMain.on("navigate", (_event, input) => {
  const url = normalizeInput(input);
  if (url) view.webContents.loadURL(url).catch(() => {});
});

ipcMain.on("go-back", () => {
  const history = view.webContents.navigationHistory;
  if (history.canGoBack()) history.goBack();
});

ipcMain.on("go-forward", () => {
  const history = view.webContents.navigationHistory;
  if (history.canGoForward()) history.goForward();
});

ipcMain.on("reload", () => view.webContents.reload());

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
const { WebContentsView, screen } = require("electron");
const path = require("path");

const SIDEBAR_WIDTH = 240; // must match --sidebar-width in renderer/shared/tokens.css
const TOOLBAR_HEIGHT = 52; // must match --toolbar-height in renderer/shared/tokens.css
const EDGE = 6; // px at the window edge that reveals a hidden bar
const HIDE_DELAY = 350; // ms the mouse must stay away before a bar hides
const POLL_MS = 50; // how often we check where the mouse is

function createLayout(win, settings) {
  const preload = path.join(__dirname, "preload.js");
  let readyCallback = () => {};

  function makeView(page) {
    const view = new WebContentsView({
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        preload,
      },
    });
    view.setBackgroundColor("#121214");
    view.webContents.loadFile(
      path.join(__dirname, "..", "renderer", page, "index.html")
    );
    view.webContents.on("did-finish-load", () => {
      sendSettings();
      readyCallback();
    });
    return view;
  }

  const sidebarView = makeView("sidebar");
  const toolbarView = makeView("toolbar");

  let sidebarOpen = false; // floating sidebar is showing (when not pinned)
  let toolbarOpen = false;
  let sidebarAwaySince = null;
  let toolbarAwaySince = null;

  const isPinned = () => settings.get().pinned;
  const sidebarShown = () => isPinned() || sidebarOpen;
  const toolbarShown = () => isPinned() || toolbarOpen;

  // Where the web page should go. Pinned: beside the sidebar, under the
  // toolbar. Not pinned: the whole window, with the bars floating on top.
  function getPageBounds() {
    const [width, height] = win.getContentSize();
    if (!isPinned()) return { x: 0, y: 0, width, height };
    return {
      x: SIDEBAR_WIDTH,
      y: TOOLBAR_HEIGHT,
      width: Math.max(width - SIDEBAR_WIDTH, 0),
      height: Math.max(height - TOOLBAR_HEIGHT, 0),
    };
  }

  function relayout() {
    const [width, height] = win.getContentSize();
    const showSidebar = sidebarShown();
    const showToolbar = toolbarShown();
    sidebarView.setVisible(showSidebar);
    toolbarView.setVisible(showToolbar);
    sidebarView.setBounds({ x: 0, y: 0, width: SIDEBAR_WIDTH, height });
    const toolbarX = showSidebar ? SIDEBAR_WIDTH : 0;
    toolbarView.setBounds({
      x: toolbarX,
      y: 0,
      width: Math.max(width - toolbarX, 0),
      height: TOOLBAR_HEIGHT,
    });
  }

  // Re-adding a view that is already a child moves it to the top.
  function raise() {
    win.contentView.addChildView(sidebarView);
    win.contentView.addChildView(toolbarView);
  }

  function sendToSidebar(channel, data) {
    if (!sidebarView.webContents.isDestroyed()) {
      sidebarView.webContents.send(channel, data);
    }
  }

  function sendToToolbar(channel, data) {
    if (!toolbarView.webContents.isDestroyed()) {
      toolbarView.webContents.send(channel, data);
    }
  }

  function sendSettings() {
    sendToSidebar("settings-changed", settings.get());
    sendToToolbar("settings-changed", settings.get());
  }

  // Called after a setting changed (for example, pin on or off).
  function applySettings() {
    sidebarOpen = false;
    toolbarOpen = false;
    sidebarAwaySince = null;
    toolbarAwaySince = null;
    relayout();
    sendSettings();
  }

  // Ctrl+L: reveal the toolbar if hidden, then focus the address bar.
  function focusAddress() {
    if (!isPinned()) {
      toolbarOpen = true;
      toolbarAwaySince = null;
      relayout();
    }
    toolbarView.webContents.focus();
    sendToToolbar("focus-address");
  }

  // Runs every POLL_MS when not pinned: reveal a bar when the mouse touches
  // its edge, hide it once the mouse has been away for HIDE_DELAY.
  function tick() {
    if (win.isDestroyed() || !win.isVisible() || win.isMinimized()) return;
    if (isPinned()) return;

    const cursor = screen.getCursorScreenPoint();
    const area = win.getContentBounds();
    const x = cursor.x - area.x;
    const y = cursor.y - area.y;
    const inWindow = x >= 0 && y >= 0 && x < area.width && y < area.height;
    const now = Date.now();
    let changed = false;

    if (inWindow && x <= EDGE && !sidebarOpen) {
      sidebarOpen = true;
      sidebarAwaySince = null;
      changed = true;
    }
    if (inWindow && y <= EDGE && !toolbarOpen) {
      toolbarOpen = true;
      toolbarAwaySince = null;
      changed = true;
    }

    if (sidebarOpen) {
      if (inWindow && x <= SIDEBAR_WIDTH) {
        sidebarAwaySince = null;
      } else if (sidebarAwaySince === null) {
        sidebarAwaySince = now;
      } else if (now - sidebarAwaySince > HIDE_DELAY) {
        sidebarOpen = false;
        sidebarAwaySince = null;
        changed = true;
      }
    }

    if (toolbarOpen) {
      const typing = toolbarView.webContents.isFocused();
      if ((inWindow && y <= TOOLBAR_HEIGHT) || typing) {
        toolbarAwaySince = null;
      } else if (toolbarAwaySince === null) {
        toolbarAwaySince = now;
      } else if (now - toolbarAwaySince > HIDE_DELAY) {
        toolbarOpen = false;
        toolbarAwaySince = null;
        changed = true;
      }
    }

    if (changed) relayout();
  }

  function start() {
    win.contentView.addChildView(sidebarView);
    win.contentView.addChildView(toolbarView);
    relayout();
    const timer = setInterval(tick, POLL_MS);
    win.on("closed", () => clearInterval(timer));
  }

  return {
    start,
    relayout,
    raise,
    getPageBounds,
    applySettings,
    focusAddress,
    sendToSidebar,
    sendToToolbar,
    onReady: (callback) => {
      readyCallback = callback;
    },
  };
}

module.exports = { createLayout };
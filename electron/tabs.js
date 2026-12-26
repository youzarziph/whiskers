const { WebContentsView } = require("electron");
const { normalizeInput } = require("./url");

const SIDEBAR_WIDTH = 240; // must match --sidebar-width in styles.css
const TOOLBAR_HEIGHT = 52; // must match --toolbar-height in styles.css
const HOME_URL = "https://duckduckgo.com";

function createTabManager(win) {
  let tabs = []; // each tab: { id, view, title, url }
  let activeId = null;
  let nextId = 1;

  const getActiveTab = () => tabs.find((tab) => tab.id === activeId);

  // Place every page view right of the sidebar and below the toolbar,
  // and show only the active tab.
  function layout() {
    const [width, height] = win.getContentSize();
    for (const tab of tabs) {
      tab.view.setBounds({
        x: SIDEBAR_WIDTH,
        y: TOOLBAR_HEIGHT,
        width: Math.max(width - SIDEBAR_WIDTH, 0),
        height: Math.max(height - TOOLBAR_HEIGHT, 0),
      });
      tab.view.setVisible(tab.id === activeId);
    }
  }

  // Tell the sidebar which tabs exist.
  function sendTabs() {
    win.webContents.send("tabs-updated", {
      tabs: tabs.map(({ id, title, url }) => ({ id, title, url })),
      activeId,
    });
  }

  // Tell the toolbar the active tab's address and back/forward state.
  function sendNavState() {
    const tab = getActiveTab();
    if (!tab) return;
    const history = tab.view.webContents.navigationHistory;
    win.webContents.send("nav-state", {
      canGoBack: history.canGoBack(),
      canGoForward: history.canGoForward(),
    });
    win.webContents.send("url-changed", tab.url);
  }

  function switchTab(id) {
    activeId = id;
    layout();
    sendTabs();
    sendNavState();
    const tab = getActiveTab();
    if (tab) tab.view.webContents.focus();
  }

  function createTab(url = HOME_URL) {
    const view = new WebContentsView({
      webPreferences: { contextIsolation: true, sandbox: true },
    });
    const tab = { id: nextId++, view, title: "New Tab", url };
    tabs.push(tab);
    win.contentView.addChildView(view);

    const contents = view.webContents;

    // Links that want a new window open as a new tab instead.
    contents.setWindowOpenHandler(({ url: linkUrl }) => {
      createTab(linkUrl);
      return { action: "deny" };
    });

    contents.on("page-title-updated", (_event, title) => {
      tab.title = title;
      sendTabs();
    });

    const onNavigated = (_event, navUrl) => {
      tab.url = navUrl;
      sendTabs();
      if (tab.id === activeId) sendNavState();
    };
    contents.on("did-navigate", onNavigated);
    contents.on("did-navigate-in-page", onNavigated);

    contents.on("did-fail-load", (_event, code, description, failedUrl, isMainFrame) => {
      if (isMainFrame && code !== -3) {
        console.log("Page failed to load:", failedUrl, code, description);
      }
    });

    contents.loadURL(url).catch(() => {});
    switchTab(tab.id);
    return tab;
  }

  function closeTab(id) {
    const index = tabs.findIndex((tab) => tab.id === id);
    if (index === -1) return;
    const [tab] = tabs.splice(index, 1);
    win.contentView.removeChildView(tab.view);
    tab.view.webContents.close();

    if (tabs.length === 0) {
      createTab(HOME_URL);
    } else if (id === activeId) {
      switchTab(tabs[Math.min(index, tabs.length - 1)].id);
    } else {
      sendTabs();
    }
  }

  function navigate(input) {
    const tab = getActiveTab();
    const url = normalizeInput(input);
    if (tab && url) tab.view.webContents.loadURL(url).catch(() => {});
  }

  function goBack() {
    const tab = getActiveTab();
    if (!tab) return;
    const history = tab.view.webContents.navigationHistory;
    if (history.canGoBack()) history.goBack();
  }

  function goForward() {
    const tab = getActiveTab();
    if (!tab) return;
    const history = tab.view.webContents.navigationHistory;
    if (history.canGoForward()) history.goForward();
  }

  function reload() {
    const tab = getActiveTab();
    if (tab) tab.view.webContents.reload();
  }

  return {
    createTab,
    switchTab,
    closeTab,
    navigate,
    goBack,
    goForward,
    reload,
    layout,
    sendTabs,
    sendNavState,
    hasTabs: () => tabs.length > 0,
  };
}

module.exports = { createTabManager, HOME_URL };
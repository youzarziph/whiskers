const { WebContentsView } = require("electron");
const { normalizeInput } = require("./url");


const HOME_URL = "https://duckduckgo.com";

function createTabManager(win, ui) {
  let tabs = []; // each tab: { id, view, title, url }
  let activeId = null;
  let nextId = 1;

  const getActiveTab = () => tabs.find((tab) => tab.id === activeId);


  // Place every page view where the layout says, and show only the active tab.
function layout() {
    const bounds = ui.getPageBounds();
    for (const tab of tabs) {
      tab.view.setBounds(bounds);
      tab.view.setVisible(tab.id === activeId);
    }
  }

  // Tell the sidebar which tabs exist.
  function sendTabs() {
        ui.sendToSidebar("tabs-updated", {
      tabs: tabs.map(({ id, title, url }) => ({ id, title, url })),
      activeId,
    });
  }

  // Tell the toolbar the active tab's address and back/forward state.
  function sendNavState() {
    const tab = getActiveTab();
    if (!tab) return;
    const history = tab.view.webContents.navigationHistory;
        ui.sendToToolbar("nav-state", {
      canGoBack: history.canGoBack(),
      canGoForward: history.canGoForward(),
    });
        ui.sendToToolbar("url-changed", tab.url);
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
        ui.raise();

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

    function closeActiveTab() {
    if (activeId !== null) closeTab(activeId);
  }

  function cycleTab(direction) {
    if (tabs.length < 2) return;
    const index = tabs.findIndex((tab) => tab.id === activeId);
    const next = (index + direction + tabs.length) % tabs.length;
    switchTab(tabs[next].id);
  }

  return {
    createTab,
    switchTab,
    closeTab,
    navigate,
    goBack,
    goForward,
    reload,
    closeActiveTab,
    cycleTab,
    layout,
    sendTabs,
    sendNavState,
    hasTabs: () => tabs.length > 0,
  };
}

module.exports = { createTabManager, HOME_URL };
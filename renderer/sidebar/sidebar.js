const tabList = document.getElementById("tab-list");
const pinButton = document.getElementById("pin");
const themeButton = document.getElementById("theme");

let settings = { pinned: false, theme: "ink" };

function applySettings(next) {
  settings = next;
  if (settings.theme === "glacier") {
    document.documentElement.setAttribute("data-theme", "glacier");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  pinButton.setAttribute("aria-pressed", String(settings.pinned));
}

// Redraw the whole tab list whenever the main process says it changed.
function renderTabs({ tabs, activeId }) {
  tabList.replaceChildren();

  for (const tab of tabs) {
    const item = document.createElement("li");
    item.className = "tab" + (tab.id === activeId ? " active" : "");
    item.addEventListener("click", () => window.whiskers.switchTab(tab.id));

    const title = document.createElement("span");
    title.className = "tab-title";
    title.textContent = tab.title || tab.url;

    const close = document.createElement("button");
    close.className = "tab-close";
    close.title = "Close tab";
    close.textContent = "×";
    close.addEventListener("click", (event) => {
      event.stopPropagation(); // don't also switch to this tab
      window.whiskers.closeTab(tab.id);
    });

    item.append(title, close);
    tabList.append(item);
  }
}

document.getElementById("new-tab").addEventListener("click", () => {
  window.whiskers.newTab();
});

pinButton.addEventListener("click", () => {
  window.whiskers.setSettings({ pinned: !settings.pinned });
});

themeButton.addEventListener("click", () => {
  window.whiskers.setSettings({
    theme: settings.theme === "ink" ? "glacier" : "ink",
  });
});



window.whiskers.onTabsUpdated(renderTabs);
window.whiskers.onSettings(applySettings);
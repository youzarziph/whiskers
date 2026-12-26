const tabList = document.getElementById("tab-list");

document.getElementById("new-tab").addEventListener("click", () => {
  window.whiskers.newTab();
});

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

window.whiskers.onTabsUpdated(renderTabs);
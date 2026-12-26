const { Menu } = require("electron");

// The menu bar itself stays hidden. We define a menu so the keyboard
// shortcuts work no matter which part of the window has focus.
function installMenu(actions) {
  const template = [
    {
      label: "Tabs",
      submenu: [
        { label: "New Tab", accelerator: "CmdOrCtrl+T", click: () => actions.newTab() },
        { label: "Close Tab", accelerator: "CmdOrCtrl+W", click: () => actions.closeTab() },
        { label: "Next Tab", accelerator: "Ctrl+Tab", click: () => actions.cycleTab(1) },
        { label: "Previous Tab", accelerator: "Ctrl+Shift+Tab", click: () => actions.cycleTab(-1) },
      ],
    },
    {
      label: "Navigate",
      submenu: [
        { label: "Focus Address Bar", accelerator: "CmdOrCtrl+L", click: () => actions.focusAddress() },
        { label: "Back", accelerator: "Alt+Left", click: () => actions.goBack() },
        { label: "Forward", accelerator: "Alt+Right", click: () => actions.goForward() },
        { label: "Reload", accelerator: "CmdOrCtrl+R", click: () => actions.reload() },
      ],
    },
    {
      label: "View",
      submenu: [
        { label: "Pin or Unpin Sidebar", accelerator: "CmdOrCtrl+B", click: () => actions.togglePin() },
        { role: "toggleDevTools" },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

module.exports = { installMenu };
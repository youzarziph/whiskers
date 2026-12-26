const { app } = require("electron");
const fs = require("fs");
const path = require("path");

const DEFAULTS = { pinned: true, theme: "ink" };
const THEMES = ["ink", "glacier"];

function createSettings() {
  const file = path.join(app.getPath("userData"), "settings.json");
  let current = { ...DEFAULTS };

  // Only accept known keys with valid values.
  function sanitize(values) {
    return {
      pinned: typeof values.pinned === "boolean" ? values.pinned : DEFAULTS.pinned,
      theme: THEMES.includes(values.theme) ? values.theme : DEFAULTS.theme,
    };
  }

  try {
    current = sanitize({ ...DEFAULTS, ...JSON.parse(fs.readFileSync(file, "utf8")) });
  } catch {
    // First run or unreadable file: use the defaults.
  }

  function get() {
    return { ...current };
  }

  function set(patch) {
    current = sanitize({ ...current, ...patch });
    try {
      fs.writeFileSync(file, JSON.stringify(current, null, 2));
    } catch (error) {
      console.log("Could not save settings:", error.message);
    }
    return get();
  }

  return { get, set };
}

module.exports = { createSettings };
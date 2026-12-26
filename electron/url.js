// Turns what the user typed into a loadable URL.
function normalizeInput(input) {
  const text = String(input).trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) return text;
  if (!text.includes(" ") && text.includes(".")) return "https://" + text;
  return "https://duckduckgo.com/?q=" + encodeURIComponent(text);
}

module.exports = { normalizeInput };
const addressInput = document.getElementById("address");
const addressForm = document.getElementById("address-form");
const backButton = document.getElementById("back");
const forwardButton = document.getElementById("forward");

backButton.addEventListener("click", () => window.whiskers.goBack());
forwardButton.addEventListener("click", () => window.whiskers.goForward());
document.getElementById("reload").addEventListener("click", () => {
  window.whiskers.reload();
});

addressForm.addEventListener("submit", (event) => {
  event.preventDefault();
  window.whiskers.navigate(addressInput.value);
  addressInput.blur();
});

// Show the active tab's address, unless you're typing in the bar.
window.whiskers.onUrlChanged((url) => {
  if (document.activeElement !== addressInput) {
    addressInput.value = url;
  }
});

// Light up back/forward only when they can be used.
window.whiskers.onNavState(({ canGoBack, canGoForward }) => {
  backButton.disabled = !canGoBack;
  forwardButton.disabled = !canGoForward;
});

// Ctrl+L: the main process reveals the toolbar and asks us to focus the bar.
window.whiskers.onFocusAddress(() => {
  addressInput.focus();
  addressInput.select();
});

// Same theme as the sidebar, driven by the saved settings.
window.whiskers.onSettings((settings) => {
  if (settings.theme === "glacier") {
    document.documentElement.setAttribute("data-theme", "glacier");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
});

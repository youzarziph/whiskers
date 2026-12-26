const addressInput = document.getElementById("address");
const addressForm = document.getElementById("address-form");

document.getElementById("back").addEventListener("click", () => {
  window.whiskers.goBack();
});

document.getElementById("forward").addEventListener("click", () => {
  window.whiskers.goForward();
});

document.getElementById("reload").addEventListener("click", () => {
  window.whiskers.reload();
});

addressForm.addEventListener("submit", (event) => {
  event.preventDefault();
  window.whiskers.navigate(addressInput.value);
  addressInput.blur();
});

// When the page changes address, show the new address in the bar.
window.whiskers.onUrlChanged((url) => {
  if (document.activeElement !== addressInput) {
    addressInput.value = url;
  }
});

// Light up back/forward only when they can be used.
const backButton = document.getElementById("back");
const forwardButton = document.getElementById("forward");

window.whiskers.onNavState(({ canGoBack, canGoForward }) => {
  backButton.disabled = !canGoBack;
  forwardButton.disabled = !canGoForward;
});